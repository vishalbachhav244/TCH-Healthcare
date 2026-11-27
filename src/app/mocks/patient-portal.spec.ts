import '@angular/compiler';
import 'fake-indexeddb/auto';
import { HttpHeaders, HttpRequest } from '@angular/common/http';
import { beforeAll, expect, it, vi } from 'vitest';
import { dayInIndia, type Session } from '../domain/operations';
import type { PatientDocuments } from '../domain/patient-documents';
import type { PatientPortal, PortalPaymentReceipt } from '../domain/portal';
import { demoAccountPassword } from './credentials';
import { db, initialize } from './database';
import { documentFixtures } from './document-fixtures';
import { handle } from './rest';

const facility = 'mer-central';

beforeAll(async () => {
  vi.stubGlobal('location', { origin: 'http://127.0.0.1:4317' });
  await initialize();
}, 60_000);

function headers(session?: Session, facilityId = facility) {
  return new HttpHeaders({
    Authorization: session ? 'Bearer ' + session.token : '',
    'X-Facility-Id': facilityId,
  });
}

function get(path: string, session: Session, facilityId = facility) {
  return handle(
    new HttpRequest('GET', '/api/v1/' + path, { headers: headers(session, facilityId) }),
  );
}

function post(path: string, body: unknown, session?: Session, facilityId = facility) {
  return handle(
    new HttpRequest('POST', '/api/v1/' + path, body, { headers: headers(session, facilityId) }),
  );
}

const login = (account: string) =>
  post('session', { account, password: demoAccountPassword }) as Promise<Session>;

it('validates and commits document batches atomically without accepting other file bytes', async () => {
  const [owner, other, staff] = await Promise.all([
    login('patient'),
    login('family'),
    login('reception'),
  ]);
  const fixtures = ['synthetic-external-report-v1', 'synthetic-coverage-card-v1'] as const;
  const files = fixtures.map((fixture) => {
    const { data, format } = documentFixtures[fixture].sample;
    return { data, format };
  });
  const batch = (files: unknown[], session: Session, site?: string) =>
    post('portal/documents/batch', { files }, session, site);
  await expect(batch(files, staff)).rejects.toMatchObject({ status: 403 });
  await expect(batch(files, owner, 'sunrise')).rejects.toMatchObject({ status: 403 });
  await expect(batch([], owner)).rejects.toMatchObject({ status: 422 });
  await expect(batch(Array(6).fill(files[0]), owner)).rejects.toMatchObject({ status: 422 });
  await expect(batch([files[0], { format: 'PDF', data: 'invalid' }], owner)).rejects.toMatchObject({
    status: 422,
  });
  await expect(batch([files[0], files[0]], owner)).rejects.toMatchObject({ status: 409 });
  expect(((await get('portal/documents', owner)) as PatientDocuments).documents).toEqual([]);
  const { ids } = (await batch(files, owner)) as { ids: string[] };
  expect(ids).toHaveLength(2);
  for (const [index, id] of ids.entries()) {
    const detail = 'portal/documents/detail?documentId=' + id + '&version=1';
    await expect(get(detail, owner)).resolves.toMatchObject({ file: files[index] });
    await expect(get(detail, other)).rejects.toMatchObject({ status: 404 });
  }
  const { format, data } = documentFixtures['synthetic-vaccination-record-v1'].sample;
  await expect(batch([{ format, data }, files[0]], owner)).rejects.toMatchObject({ status: 409 });
  expect(((await get('portal/documents', owner)) as PatientDocuments).documents).toHaveLength(2);
  expect(
    await db.events
      .where('facilityId')
      .equals(facility)
      .filter((event) => event.type === 'PatientDocumentUploaded')
      .count(),
  ).toBe(2);
});

it('limits simulated settlement to an owned current balance and records one payment across retries', async () => {
  const [owner, other, cashier, finance] = await Promise.all([
    login('patient'),
    login('family'),
    login('cashier'),
    login('finance'),
  ]);
  const encounter = await db.encounters
    .where('[facilityId+patientId]')
    .equals([facility, owner.patientId!])
    .first();
  const day = dayInIndia();
  const amountMinor = 47_500;
  const invoiceId = crypto.randomUUID();
  await db.invoices.add({
    id: invoiceId,
    facilityId: facility,
    patientId: owner.patientId!,
    day,
    encounterId: encounter!.id,
    lines: [{ description: 'Consultation', unitMinor: amountMinor, quantity: 1 }],
  });
  const pay = (session: Session, expectedBalanceMinor: unknown = amountMinor, site?: string) =>
    post(
      'portal/payments',
      { invoiceId, expectedBalanceMinor },
      session,
      site,
    ) as Promise<PortalPaymentReceipt>;
  await expect(pay(other)).rejects.toMatchObject({ status: 404 });
  await expect(pay(cashier)).rejects.toMatchObject({ status: 403 });
  await expect(pay(owner, amountMinor, 'sunrise')).rejects.toMatchObject({ status: 403 });
  await expect(pay(owner, String(amountMinor))).rejects.toMatchObject({ status: 422 });
  await expect(pay(owner, amountMinor + 1)).rejects.toMatchObject({
    status: 409,
    message: expect.stringContaining('balance changed'),
  });
  const claimId = crypto.randomUUID();
  await db.insuranceClaims.add({
    id: claimId,
    facilityId: facility,
    invoiceId,
    coverageId: 'synthetic-coverage',
    patientId: owner.patientId!,
    payer: 'Civic Health Plan',
    status: 'Requested',
    requestedMinor: amountMinor,
    version: 1,
    changedAt: Date.now(),
  });
  await expect(pay(owner)).rejects.toMatchObject({
    status: 409,
    message: expect.stringContaining('insurance is pending'),
  });
  await db.insuranceClaims.update(claimId, { status: 'Denied', version: 2 });
  const initial = (await get('finance?day=' + day, finance)) as {
    summary: { patientMinor: number; paymentCount: number };
  };
  const [first, retry] = await Promise.allSettled([pay(owner), pay(owner)]);
  const outcomes = [first, retry];
  expect(outcomes.filter((row) => row.status === 'fulfilled')).toHaveLength(1);
  expect(outcomes.find((row) => row.status === 'rejected')).toMatchObject({
    reason: { status: 409 },
  });
  const receipt = outcomes.find((row) => row.status === 'fulfilled')!.value;
  expect(receipt).toEqual({ id: expect.any(String), day, amountMinor });
  expect(((await get('portal', owner)) as PatientPortal).invoices).toContainEqual(
    expect.objectContaining({ id: invoiceId, balanceMinor: 0, simulatedPayment: receipt }),
  );
  expect(
    ((await get('portal', other)) as PatientPortal).invoices.some(({ id }) => id === invoiceId),
  ).toBe(false);
  await expect(get('finance?day=' + day, finance)).resolves.toMatchObject({
    summary: {
      patientMinor: initial.summary.patientMinor + amountMinor,
      paymentCount: initial.summary.paymentCount + 1,
    },
  });
  const closing = (await get('finance?day=' + day, finance)) as { summary: { netMinor: number } };
  await post('finance/closes', { day, countedMinor: String(closing.summary.netMinor) }, finance);
  const secondInvoice = crypto.randomUUID();
  await db.invoices.add({
    id: secondInvoice,
    facilityId: facility,
    patientId: owner.patientId!,
    day,
    encounterId: encounter!.id,
    lines: [{ description: 'Second consultation', unitMinor: amountMinor, quantity: 1 }],
  });
  await expect(
    post('portal/payments', { invoiceId: secondInvoice, expectedBalanceMinor: amountMinor }, owner),
  ).rejects.toMatchObject({
    status: 409,
    message: expect.stringContaining('Collections are closed'),
  });
});
