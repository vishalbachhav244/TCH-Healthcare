import '@angular/compiler';
import 'fake-indexeddb/auto';
import { HttpHeaders, HttpRequest } from '@angular/common/http';
import { beforeAll, expect, it, vi } from 'vitest';
import { dayInIndia, invoiceStatus, shiftDay, type Session } from '../domain/operations';
import type { PatientPortal } from '../domain/portal';
import type { TimelineEvent } from '../domain/timeline';
import type { Wellness } from '../domain/wellness';
import { demoAccountPassword } from './credentials';
import { db, initialize } from './database';
import { handle } from './rest';

const facility = 'mer-central';

beforeAll(async () => {
  vi.stubGlobal('location', { origin: 'http://127.0.0.1:4317' });
  await initialize();
}, 60_000);

function send(
  method: 'GET' | 'POST' | 'PATCH',
  path: string,
  body?: unknown,
  session?: Session,
  site = facility,
) {
  const headers = new HttpHeaders({
    Authorization: session ? 'Bearer ' + session.token : '',
    'X-Facility-Id': site,
  });
  const url = '/api/v1/' + path;
  return handle(
    method === 'GET'
      ? new HttpRequest(method, url, { headers })
      : new HttpRequest(method, url, body, { headers }),
  );
}

const login = (account: string) =>
  send('POST', 'session', { account, password: demoAccountPassword }) as Promise<Session>;

it('scopes wellness, validates readings, and rejects competing preference edits', async () => {
  const [patient, family, staff] = await Promise.all([
    login('patient'),
    login('family'),
    login('reception'),
  ]);
  const path = 'portal/wellness';
  const initial = (await send('GET', path, undefined, patient)) as Wellness;
  expect(initial.entries.length).toBeGreaterThan(0);
  await expect(send('GET', path, undefined, family)).resolves.toMatchObject({ entries: [] });
  await expect(send('GET', path, undefined, staff)).rejects.toMatchObject({ status: 403 });
  await expect(send('GET', path, undefined, patient, 'sunrise')).rejects.toMatchObject({
    status: 403,
  });
  const entry = { metric: 'pressure', day: dayInIndia(), value: 118, secondary: 74 };
  await expect(
    send(
      'PATCH',
      path,
      { kind: 'entry', entry: { ...entry, secondary: 120 }, version: initial.version },
      patient,
    ),
  ).rejects.toMatchObject({ status: 422 });
  await expect(
    send('PATCH', path, { kind: 'entry', entry, version: initial.version }, patient),
  ).resolves.toHaveProperty('id');
  await expect(
    send(
      'PATCH',
      path,
      { kind: 'pins', pins: ['pressure', 'steps'], version: initial.version },
      patient,
    ),
  ).rejects.toMatchObject({ status: 409 });
  const current = (await send('GET', path, undefined, patient)) as Wellness;
  expect(current.entries).toContainEqual({ ...entry, source: 'Entered by you' });
  await expect(
    send(
      'PATCH',
      path,
      { kind: 'pins', pins: ['pressure', 'steps'], version: current.version },
      patient,
    ),
  ).resolves.toHaveProperty('id');
  expect(((await send('GET', path, undefined, patient)) as Wellness).pins).toEqual([
    'pressure',
    'steps',
  ]);
}, 30_000);

it('enforces appointment ownership, date, duplicate check-in and versioned changes', async () => {
  const [patient, family, reception] = await Promise.all([
    login('patient'),
    login('family'),
    login('reception'),
  ]);
  const patientData = (await send('GET', 'portal', undefined, patient)) as PatientPortal;
  const practitionerId = patientData.clinicians[1].id;
  const book = async (day: string) => {
    const times = (await send(
      'GET',
      `portal/availability?day=${day}&practitionerId=${practitionerId}`,
      undefined,
      patient,
    )) as string[];
    return send(
      'POST',
      'portal/appointments',
      { practitionerId, day, time: times.at(-1) },
      patient,
    ) as Promise<{ id: string; pass: string }>;
  };
  const today = await book(dayInIndia());
  const future = await book(shiftDay(dayInIndia(), 1));
  const checkIn = (pass: string, session = patient, appointmentId?: string) =>
    send('POST', 'portal/check-in', { pass, appointmentId }, session);
  await expect(checkIn(today.pass, family)).rejects.toMatchObject({ status: 404 });
  await expect(checkIn(today.pass, reception)).rejects.toMatchObject({ status: 403 });
  await expect(checkIn(future.pass)).rejects.toMatchObject({ status: 422 });
  await expect(checkIn('truecare-facility:sunrise', patient, today.id)).rejects.toMatchObject({
    status: 422,
  });
  const repeated = await Promise.allSettled([checkIn(today.pass), checkIn(today.pass)]);
  expect(repeated.filter((row) => row.status === 'fulfilled')).toHaveLength(1);
  expect(repeated).toContainEqual(
    expect.objectContaining({
      status: 'rejected',
      reason: expect.objectContaining({ status: 409 }),
    }),
  );
  expect(await db.tickets.where('appointmentId').equals(today.id).count()).toBe(1);

  const movedDay = shiftDay(dayInIndia(), 2);
  const time = (
    (await send(
      'GET',
      `portal/availability?day=${movedDay}&practitionerId=${practitionerId}`,
      undefined,
      patient,
    )) as string[]
  )[0];
  const change = { appointmentId: future.id, version: '0', day: movedDay, time, practitionerId };
  await expect(
    send('POST', 'portal/appointments/reschedule', change, family),
  ).rejects.toMatchObject({ status: 404 });
  await expect(
    send('POST', 'portal/appointments/reschedule', change, patient),
  ).resolves.toMatchObject({ id: future.id, pass: expect.any(String) });
  await expect(
    send('POST', 'portal/appointments/cancel', { ...change }, patient),
  ).rejects.toMatchObject({ status: 409 });
  await expect(
    send('POST', 'portal/appointments/cancel', { ...change, version: '1' }, patient),
  ).resolves.toMatchObject({ id: future.id });
  expect(await db.appointments.get(future.id)).toMatchObject({ status: 'Cancelled' });
}, 30_000);

it('restricts timeline access and keeps a failed payment out of the financial ledger', async () => {
  const [patient, family, reception] = await Promise.all([
    login('patient'),
    login('family'),
    login('reception'),
  ]);
  const history = (await send('GET', 'portal/timeline', undefined, patient)) as TimelineEvent[];
  expect(history).toContainEqual(
    expect.objectContaining({ category: 'Consultations', source: 'Signed clinical record' }),
  );
  expect(
    history
      .filter((row) => row.category === 'Consultations')
      .every((row) => row.detail === undefined),
  ).toBe(true);
  await expect(send('GET', 'portal/timeline', undefined, reception)).rejects.toMatchObject({
    status: 403,
  });
  await expect(send('GET', 'portal/timeline', undefined, patient, 'sunrise')).rejects.toMatchObject(
    { status: 403 },
  );
  const portal = (await send('GET', 'portal', undefined, patient)) as PatientPortal;
  const invoice = portal.invoices.find((row) => row.balanceMinor > 0)!;
  expect(invoice.lines.length).toBeGreaterThan(0);
  const attempt = {
    invoiceId: invoice.id,
    expectedBalanceMinor: invoice.balanceMinor,
    outcome: 'Failed',
  };
  await expect(send('POST', 'portal/payment-attempts', attempt, family)).rejects.toMatchObject({
    status: 404,
  });
  await expect(send('POST', 'portal/payment-attempts', attempt, patient)).resolves.toMatchObject({
    outcome: 'Failed',
  });
  const updated = (await send('GET', 'portal', undefined, patient)) as PatientPortal;
  expect(updated.invoices.find((row) => row.id === invoice.id)).toMatchObject({
    balanceMinor: invoice.balanceMinor,
    paymentAttempt: { outcome: 'Failed' },
  });
  expect(await db.payments.where('invoiceId').equals(invoice.id).count()).toBe(0);
}, 30_000);

it('publishes a laboratory result with exactly one charge and settles it in parts', async () => {
  const [patient, reviewer, technician, cashier] = await Promise.all([
    login('patient'),
    login('labreview'),
    login('lab'),
    login('cashier'),
  ]);
  const encounter = await db.encounters
    .where('[facilityId+patientId]')
    .equals([facility, patient.patientId!])
    .filter((row) => row.signedAt !== undefined)
    .first();
  const orderId = 'core-care-lab-result';
  await db.labOrders.add({
    id: orderId,
    facilityId: facility,
    patientId: patient.patientId!,
    encounterId: encounter!.id,
    version: 5,
    status: 'Authorised',
    test: 'Complete blood count',
    orderedAt: Date.now(),
    changedAt: Date.now(),
    finding: 'Result within reference range',
    authorisedBy: reviewer.account,
  });
  const publish = (session: Session) =>
    send('POST', 'laboratory/advance', { orderId, version: '5' }, session);
  await expect(publish(technician)).rejects.toMatchObject({ status: 403 });
  await expect(publish(reviewer)).resolves.toMatchObject({ id: orderId });
  await expect(publish(reviewer)).rejects.toMatchObject({ status: 409 });
  const portal = (await send('GET', 'portal', undefined, patient)) as PatientPortal;
  expect(portal.records.some((row) => row.id === orderId)).toBe(true);
  const charge = portal.invoices.find((row) => row.id === 'LAB-INVOICE-' + orderId)!;
  expect(charge.lines).toEqual([
    { description: 'Complete blood count', unitMinor: 45000, quantity: 1 },
  ]);
  const settle = (amountMinor: string, session = cashier) =>
    send('POST', 'billing/payments', { invoiceId: charge.id, amountMinor }, session);
  await expect(settle('20000', patient)).rejects.toMatchObject({ status: 403 });
  await expect(settle('20000')).resolves.toHaveProperty('id');
  const updated = (await send('GET', 'portal', undefined, patient)) as PatientPortal;
  const remaining = updated.invoices.find((row) => row.id === charge.id)!;
  expect(remaining.balanceMinor).toBe(25000);
  expect(invoiceStatus(remaining)).toBe('Partially paid');
  await expect(settle('45000')).rejects.toMatchObject({ status: 409 });
  await expect(settle('25000')).resolves.toHaveProperty('id');
}, 30_000);
