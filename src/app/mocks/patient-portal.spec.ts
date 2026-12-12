import '@angular/compiler';
import 'fake-indexeddb/auto';
import { HttpHeaders, HttpRequest } from '@angular/common/http';
import { beforeAll, expect, it, vi } from 'vitest';
import { dayInIndia, shiftDay, type Session } from '../domain/operations';
import { healthMetrics, type HealthMeasurements } from '../domain/health-measurements';
import type { PatientDocuments } from '../domain/patient-documents';
import type { PatientPortal, PortalPaymentReceipt } from '../domain/portal';
import type { PatientProfileView } from '../domain/patient-profile';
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

it('projects persisted measurements for the signed-in patient and denies disabled facility access', async () => {
  const [owner, family, staff] = await Promise.all([
    login('patient'),
    login('family'),
    login('reception'),
  ]);
  const path = 'portal/measurements';
  const stored = await db.healthMeasurements
    .where('[tenantId+facilityId+patientId]')
    .equals(['meridian', facility, owner.patientId!])
    .toArray();
  expect(stored).toHaveLength(87);
  const sample = stored.find((item) => item.metric === 'pressure')!;
  expect(sample).toMatchObject({
    patientId: owner.patientId,
    facilityId: facility,
    diastolic: expect.any(Number),
  });
  await db.healthMeasurements.bulkAdd([
    { ...sample, id: 'other-tenant', tenantId: 'other-tenant' },
    { ...sample, id: 'other-facility', facilityId: 'other-facility' },
    { ...sample, id: 'future-day', day: shiftDay(dayInIndia(), 1) },
  ]);
  try {
    const response = (await get(
      path + '?patientId=' + family.patientId,
      owner,
    )) as HealthMeasurements;
    expect(response.asOf).toBe(dayInIndia());
    expect(response.readings).toHaveLength(stored.length);
    expect(new Set(response.readings.map(({ metric }) => metric))).toEqual(
      new Set(healthMetrics.map(({ id }) => id)),
    );
    expect(response.readings.find(({ id }) => id === sample.id)).toEqual({
      id: sample.id,
      day: sample.day,
      metric: sample.metric,
      value: sample.value,
      diastolic: sample.diastolic,
    });
    await expect(get(path + '?patientId=' + owner.patientId, family)).resolves.toMatchObject({
      readings: [],
    });
    await expect(get(path, staff)).rejects.toMatchObject({ status: 403 });
    await expect(get(path, owner, 'other-facility')).rejects.toMatchObject({ status: 403 });
    await db.facilities.update(facility, { active: false });
    await expect(get(path, owner)).rejects.toMatchObject({ status: 403 });
  } finally {
    await db.facilities.update(facility, { active: true });
    await db.healthMeasurements.bulkDelete(['other-tenant', 'other-facility', 'future-day']);
  }
});

it('links complete synthetic profiles and released reports to the matching visit, facility and bill', async () => {
  const [owner, other, staff] = await Promise.all([
    login('patient'),
    login('family'),
    login('reception'),
  ]);
  const profiles = await db.patientProfiles.toArray();
  const patients = new Map((await db.patients.toArray()).map((patient) => [patient.id, patient]));
  expect(profiles).toHaveLength(patients.size);
  expect(new Set(profiles.map(({ email }) => email)).size).toBe(profiles.length);
  for (const profile of profiles) {
    const patient = patients.get(profile.patientId);
    expect(profile.tenantId).toBe(patient?.tenantId);
    expect(Date.parse(profile.birthDate)).toBeLessThan(Date.now());
    expect(profile.email).toMatch(/\.example$/);
    expect(profile.alternateContact.email).toMatch(/\.example$/);
    expect(
      [
        profile.city,
        profile.state,
        profile.preferredLanguage,
        profile.alternateContact.name,
        profile.alternateContact.relationship,
      ].every(Boolean),
    ).toBe(true);
  }

  const portal = (await get('portal', owner)) as PatientPortal;
  const profilePath = 'patients/profile?patientId=' + portal.patient.id;
  const registry = (await get(profilePath, staff)) as PatientProfileView;
  expect(registry.profile).toEqual(portal.profile);
  expect(registry.facility).toBe('Meridian Medical Centre');
  await expect(get(profilePath, other)).rejects.toMatchObject({ status: 403 });
  const outsideTenant = profiles.find((profile) => profile.tenantId !== registry.patient.tenantId)!;
  await expect(
    get('patients/profile?patientId=' + outsideTenant.patientId, staff),
  ).rejects.toMatchObject({ status: 404 });
  const familyPortal = (await get('portal', other)) as PatientPortal;
  expect(familyPortal.profile?.email).not.toBe(portal.profile?.email);
  expect(familyPortal.records.some((row) => row.id === 'MER-DEMO-LIPID-01')).toBe(false);
  expect(familyPortal.imagingReports.some((row) => row.id === 'MER-DEMO-ULTRASOUND-01')).toBe(
    false,
  );

  const lab = portal.records.find((row) => row.id === 'MER-DEMO-LIPID-01')!;
  const visit = await db.encounters.get(lab.encounterId);
  expect(visit).toMatchObject({ patientId: portal.patient.id, facilityId: facility });
  expect(lab.status).toBe('Published');
  expect(lab.panel?.specimen).toBe('Serum');
  expect(lab.panel?.collectedAt).toBeGreaterThan(lab.orderedAt);
  expect(lab.changedAt).toBeGreaterThan(lab.panel!.collectedAt);
  expect(lab.panel?.measurements).toHaveLength(4);
  expect(
    portal.imagingReports.find((row) => row.id === 'MER-DEMO-ULTRASOUND-01')?.detail?.impression,
  ).toBeTruthy();
  expect(portal.medications.find((row) => row.id === 'MER-DEMO-RX-01')?.instructions?.route).toBe(
    'Ophthalmic',
  );
  const invoice = portal.invoices.find((row) => row.id === 'LAB-INVOICE-' + lab.id);
  expect(invoice).toMatchObject({
    totalMinor: 65000,
    balanceMinor: 0,
    lines: [{ description: 'Lipid panel', quantity: 1, unitMinor: 65000 }],
    payments: [{ id: 'MER-DEMO-RECEIPT-01', amountMinor: 65000 }],
  });
  expect(
    portal.appointments.find(({ appointment }) => appointment.id === 'MER-DEMO-REVIEW-01')
      ?.appointment,
  ).toMatchObject({ patientId: portal.patient.id, facilityId: facility, status: 'Booked' });
});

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
  const documents = async () =>
    ((await get('portal/documents', owner)) as PatientDocuments).documents;
  expect(await documents()).toEqual([expect.objectContaining({ id: 'MER-DEMO-DOC-01' })]);
  const { ids } = (await batch(files, owner)) as { ids: string[] };
  expect(ids).toHaveLength(2);
  for (const [index, id] of ids.entries()) {
    const detail = 'portal/documents/detail?documentId=' + id + '&version=1';
    await expect(get(detail, owner)).resolves.toMatchObject({ file: files[index] });
    await expect(get(detail, other)).rejects.toMatchObject({ status: 404 });
  }
  const { format, data } = documentFixtures['synthetic-vaccination-record-v1'].sample;
  await expect(batch([{ format, data }, files[0]], owner)).rejects.toMatchObject({ status: 409 });
  expect((await documents()).map(({ id }) => id).sort()).toEqual(
    [...ids, 'MER-DEMO-DOC-01'].sort(),
  );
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
