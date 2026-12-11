import '@angular/compiler';
import 'fake-indexeddb/auto';
import { HttpHeaders, HttpRequest } from '@angular/common/http';
import { beforeAll, expect, it, vi } from 'vitest';
import { dayInIndia, invoiceStatus, shiftDay, type Session } from '../domain/operations';
import type { PatientPortal } from '../domain/portal';
import type { PharmacyData } from '../domain/pharmacy';
import type { PatientProfileView } from '../domain/patient-profile';
import type { TimelineEvent } from '../domain/timeline';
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

it('retires wellness tracking while preserving values already stored in evaluation profiles', async () => {
  const patient = await login('patient');
  const legacyTable = db.table<{ id: string; version: number }>('wellness');
  const record = { id: 'prior-evaluation-reading', version: 1 };
  await legacyTable.add(record);
  await expect(send('GET', 'portal/wellness', undefined, patient)).rejects.toMatchObject({
    status: 404,
  });
  await expect(send('PATCH', 'portal/wellness', { version: 1 }, patient)).rejects.toMatchObject({
    status: 405,
  });
  await expect(legacyTable.get(record.id)).resolves.toEqual(record);
}, 30_000);

it('enforces appointment ownership, date, duplicate check-in and versioned changes', async ({
  onTestFinished,
}) => {
  const clock = vi.spyOn(Date, 'now').mockReturnValue(Date.parse(dayInIndia() + 'T08:30:00+05:30'));
  onTestFinished(() => {
    clock.mockRestore();
  });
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
  const repeated = await Promise.allSettled([
    checkIn(today.pass, patient, future.id),
    checkIn(today.pass, patient, future.id),
  ]);
  expect(repeated.filter((row) => row.status === 'fulfilled')).toHaveLength(1);
  expect(repeated).toContainEqual(
    expect.objectContaining({
      status: 'fulfilled',
      value: expect.objectContaining({ id: today.id }),
    }),
  );
  expect(repeated).toContainEqual(
    expect.objectContaining({
      status: 'rejected',
      reason: expect.objectContaining({ status: 409 }),
    }),
  );
  expect(await db.tickets.where('appointmentId').equals(today.id).count()).toBe(1);
  const familyPortal = (await send('GET', 'portal', undefined, family)) as PatientPortal;
  expect(familyPortal.appointments.some(({ appointment }) => appointment.id === today.id)).toBe(
    false,
  );
  const viewToday = async () =>
    ((await send('GET', 'portal', undefined, patient)) as PatientPortal).appointments.find(
      (visit) => visit.appointment.id === today.id,
    )!;
  expect((await viewToday()).estimatedWaitMinutes).toBeUndefined();
  const now = Date.now();
  const visited = dayInIndia(now);
  for (const [index, minutes] of [15, 18, 24].entries()) {
    const id = 'core-care-prior-call-' + index;
    const arrival = now - 60 * 60_000;
    await db.appointments.add({
      id,
      facilityId: facility,
      patientId: family.patientId!,
      practitionerId,
      day: visited,
      time: '08:0' + index,
      status: 'Completed',
      channel: 'Walk-in',
    });
    await db.tickets.add({
      id: 'ticket-' + id,
      facilityId: facility,
      appointmentId: id,
      number: 100 + index,
      arrivedAt: arrival,
      calledAt: arrival + minutes * 60_000,
      status: 'Completed',
    });
  }
  expect(await viewToday()).toMatchObject({ estimatedWaitMinutes: 20 });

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
}, 75_000);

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
  expect(remaining.payments).toMatchObject([
    { day: dayInIndia(), amountMinor: 20000, source: 'Cashier' },
  ]);
  expect(invoiceStatus(remaining)).toBe('Partially paid');
  await expect(settle('45000')).rejects.toMatchObject({ status: 409 });
  await expect(settle('25000')).resolves.toHaveProperty('id');
  const family = await login('family');
  const otherPortal = (await send('GET', 'portal', undefined, family)) as PatientPortal;
  expect(otherPortal.invoices.some((row) => row.id === charge.id)).toBe(false);
}, 60_000);

it('dispenses across lots with versioned quantities and credits the original fill on return', async () => {
  const [patient, pharmacist] = await Promise.all([login('patient'), login('pharmacy')]);
  const encounter = (await db.encounters
    .where('[facilityId+patientId]')
    .equals([facility, patient.patientId!])
    .filter((row) => row.signedAt !== undefined)
    .first())!;
  const prescriptionId = 'core-care-split-fill';
  await db.prescriptions.add({
    id: prescriptionId,
    facilityId: facility,
    patientId: encounter.patientId,
    encounterId: encounter.id,
    practitionerId: encounter.practitionerId,
    productId: 'saline',
    quantity: 3,
    status: 'Signed',
    createdAt: encounter.startedAt,
    signedAt: encounter.signedAt,
  });
  const dispense = (
    lotId: string,
    quantity: number,
    expectedDispensedQuantity: number,
    actor = pharmacist,
  ) =>
    send(
      'POST',
      'pharmacy/dispense',
      { prescriptionId, lotId, quantity, expectedDispensedQuantity },
      actor,
    );
  const firstLot = facility + '-saline-1';
  const secondLot = facility + '-saline-2';
  const balancesBefore = await db.stockLots.bulkGet([firstLot, secondLot]);
  await expect(dispense(firstLot, 1, 0, patient)).rejects.toMatchObject({ status: 403 });
  const attempts = await Promise.allSettled([dispense(firstLot, 1, 0), dispense(firstLot, 1, 0)]);
  expect(attempts.filter((attempt) => attempt.status === 'fulfilled')).toHaveLength(1);
  expect(attempts).toContainEqual(
    expect.objectContaining({
      status: 'rejected',
      reason: expect.objectContaining({ status: 409 }),
    }),
  );
  const patientPortal = async () =>
    (await send('GET', 'portal', undefined, patient)) as PatientPortal;
  expect(
    (await patientPortal()).medications.find((row) => row.id === prescriptionId),
  ).toMatchObject({
    quantity: 3,
    dispensedQuantity: 1,
  });
  await expect(dispense(secondLot, 3, 1)).rejects.toMatchObject({ status: 422 });
  await expect(dispense('sunrise-saline-1', 1, 1)).rejects.toMatchObject({ status: 404 });
  await expect(dispense(secondLot, 2, 1)).resolves.toHaveProperty('id');
  expect(await db.prescriptions.get(prescriptionId)).toMatchObject({
    status: 'Dispensed',
    dispensedQuantity: 3,
  });
  const worklist = (await send('GET', 'pharmacy', undefined, pharmacist)) as PharmacyData;
  const fills = worklist.prescriptions.find((row) => row.prescription.id === prescriptionId)!.fills;
  const first = fills.find((fill) => fill.quantity === 1)!;
  expect(fills.map((fill) => fill.quantity).sort()).toEqual([1, 2]);
  const issued = await db.stockMovements.get(first.id);
  const returnFill = (quantity: number, reference: string, dispensingId?: string) =>
    send(
      'POST',
      'pharmacy/medication-returns',
      {
        prescriptionId,
        dispensingId,
        quantity: String(quantity),
        reference,
        reason: 'Unused medication returned',
      },
      pharmacist,
    );
  await expect(returnFill(1, 'SPLIT-001')).rejects.toMatchObject({ status: 422 });
  await expect(returnFill(2, 'SPLIT-001', first.id)).rejects.toMatchObject({ status: 409 });
  await expect(returnFill(1, 'SPLIT-001', first.id)).resolves.toHaveProperty('id');
  await expect(returnFill(1, 'SPLIT-002', first.id)).rejects.toMatchObject({ status: 409 });
  const portal = await patientPortal();
  expect(portal.medications.find((row) => row.id === prescriptionId)).toMatchObject({
    dispensedQuantity: 3,
    returnedQuantity: 1,
  });
  expect(portal.invoices.find((invoice) => invoice.id === issued?.invoiceId)).toMatchObject({
    totalMinor: 9400,
    creditedMinor: 9400,
    balanceMinor: 0,
  });
  const second = await db.stockMovements.get(fills.find((fill) => fill.quantity === 2)!.id);
  expect(portal.invoices.find((invoice) => invoice.id === second?.invoiceId)).toMatchObject({
    totalMinor: 18800,
    creditedMinor: 0,
    balanceMinor: 18800,
  });
  const balancesAfter = await db.stockLots.bulkGet([firstLot, secondLot]);
  expect(balancesAfter.map((lot) => lot?.onHand)).toEqual([
    balancesBefore[0]!.onHand - 1,
    balancesBefore[1]!.onHand - 2,
  ]);
}, 60_000);

it('marks a booking as missed only after its grace period and at the current version', async ({
  onTestFinished,
}) => {
  const at = (time: string) => Date.parse(`${dayInIndia()}T${time}:00+05:30`);
  const clock = vi.spyOn(Date, 'now').mockReturnValue(at('00:00'));
  onTestFinished(() => {
    clock.mockRestore();
  });
  let reception = await login('reception');
  const booked = (
    await db.appointments.where('[facilityId+day]').equals([facility, dayInIndia()]).toArray()
  ).find((row) => row.status === 'Booked')!;
  const mark = (version: number) =>
    send(
      'PATCH',
      'appointments/no-show',
      { appointmentId: booked.id, version: String(version) },
      reception,
    );
  const version = booked.version ?? 0;
  await expect(mark(version)).rejects.toMatchObject({ status: 409 });
  clock.mockReturnValue(at('23:59'));
  reception = await login('reception');
  await expect(mark(version + 5)).rejects.toMatchObject({ status: 409 });
  await mark(version);
  await expect(db.appointments.get(booked.id)).resolves.toMatchObject({
    status: 'No show',
    version: version + 1,
  });
  await expect(mark(version + 1)).rejects.toMatchObject({ status: 409 });
}, 60_000);

it('shows visit history on the patient record only to staff who manage appointments', async () => {
  const reception = await login('reception');
  const patientId = (await db.appointments.where('facilityId').equals(facility).first())!.patientId;
  const record = (await send(
    'GET',
    'patients/profile?patientId=' + patientId,
    undefined,
    reception,
  )) as PatientProfileView;
  expect(record.visits?.length).toBeGreaterThan(0);
  expect(Object.keys(record.visits![0]).sort()).toEqual([
    'clinician',
    'day',
    'id',
    'status',
    'time',
  ]);
}, 60_000);
