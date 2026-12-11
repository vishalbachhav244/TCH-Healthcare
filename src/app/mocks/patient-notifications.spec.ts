import '@angular/compiler';
import 'fake-indexeddb/auto';
import { HttpHeaders, HttpRequest } from '@angular/common/http';
import { beforeAll, expect, it, vi } from 'vitest';
import { dayInIndia, shiftDay, type Session } from '../domain/operations';
import type { PatientNotification } from '../domain/patient-notifications';
import { demoAccountPassword } from './credentials';
import { db, initialize } from './database';
import { handle } from './rest';
import { sampleReportNotificationId } from './patient-profile-seed';

beforeAll(async () => {
  vi.stubGlobal('location', { origin: 'http://127.0.0.1:4317' });
  await initialize();
}, 60_000);

const facility = 'mer-central';
function headers(session?: Session, facilityId = facility) {
  return new HttpHeaders({
    Authorization: session ? 'Bearer ' + session.token : '',
    'X-Facility-Id': facilityId,
  });
}

function get(path: string, session?: Session, facilityId?: string) {
  return handle(
    new HttpRequest('GET', '/api/v1/' + path, { headers: headers(session, facilityId) }),
  );
}

function send(method: 'POST' | 'PATCH', path: string, body: object, session?: Session) {
  return handle(new HttpRequest(method, '/api/v1/' + path, body, { headers: headers(session) }));
}

const login = (account: string) =>
  send('POST', 'session', { account, password: demoAccountPassword }) as Promise<Session>;
const inbox = (session: Session) =>
  get('portal/notifications', session) as Promise<PatientNotification[]>;
const mark = (session: Session, body: object) =>
  send('PATCH', 'portal/notifications', body, session) as Promise<PatientNotification[]>;
const prefsPath = 'portal/notification-preferences';

it('projects only owned events and persists idempotent read receipts across sessions', async () => {
  const [patient, other, staff] = await Promise.all([
    login('patient'),
    login('family'),
    login('reception'),
  ]);
  await expect(get('portal/notifications')).rejects.toMatchObject({ status: 401 });
  await expect(get('portal/notifications', staff)).rejects.toMatchObject({ status: 403 });
  await expect(get('portal/notifications', patient, 'sunrise')).rejects.toMatchObject({
    status: 403,
  });
  await expect(mark(staff, {})).rejects.toMatchObject({ status: 403 });
  await expect(mark(patient, { action: 'read', id: 'invalid' })).rejects.toMatchObject({
    status: 422,
  });
  const baseline = expect.objectContaining({
    id: sampleReportNotificationId,
    target: 'records',
    readAt: expect.any(Number),
  });
  await expect(inbox(patient)).resolves.toEqual([baseline]);
  const practitioner = await db.practitioners.where('facilityId').equals(facility).first();
  const day = shiftDay(dayInIndia(), 2);
  const practitionerId = practitioner!.id;
  const times = (await get(
    'portal/availability?day=' + day + '&practitionerId=' + practitionerId,
    patient,
  )) as string[];
  expect(times.length).toBeGreaterThanOrEqual(2);
  const booked = (await send(
    'POST',
    'portal/appointments',
    { day, practitionerId, time: times[0] },
    patient,
  )) as { id: string };
  await send('POST', 'portal/appointments', { day, practitionerId, time: times[1] }, other);
  const [notice] = await inbox(patient);
  expect(await inbox(patient)).toEqual([
    expect.objectContaining({ title: 'Appointment booked', target: 'visits' }),
    baseline,
  ]);
  expect(Object.keys(notice).sort()).toEqual(['id', 'occurredAt', 'readAt', 'target', 'title']);
  await expect(mark(other, { action: 'read', id: notice.id })).rejects.toMatchObject({
    status: 404,
  });
  const [read] = await mark(patient, { action: 'read', id: notice.id });
  expect(read.readAt).toEqual(expect.any(Number));
  expect(await mark(patient, { action: 'read-all' })).toEqual([read, baseline]);
  await send('PATCH', 'appointments/cancel', { appointmentId: booked.id, version: '0' }, staff);
  const after = await inbox(await login('patient'));
  expect(after.find((row) => row.title === 'Appointment cancelled')?.readAt).toBeUndefined();
  expect(after).toContainEqual(
    expect.objectContaining({ title: 'Appointment cancelled', target: 'visits' }),
  );
  expect(after).toContainEqual(read);
  expect(await mark(patient, { action: 'read-all' })).toEqual(
    after.map((row) => ({ ...row, readAt: expect.any(Number) })),
  );
});

it('shows bill and payment updates only to the patient who owns them and lets them switch the category off', async () => {
  const [patient, other] = await Promise.all([login('patient'), login('family')]);
  const patientId = patient.patientId!;
  const encounter = await db.encounters
    .where('facilityId')
    .equals(facility)
    .filter((row) => row.patientId === patientId)
    .first();
  const invoiceId = crypto.randomUUID();
  const paymentId = crypto.randomUUID();
  const day = dayInIndia();
  await db.invoices.add({
    id: invoiceId,
    patientId,
    encounterId: encounter!.id,
    facilityId: facility,
    day,
    lines: [{ code: 'TEST', description: 'Test charge', unitMinor: 5000, quantity: 1 }],
  } as never);
  await db.payments.add({ id: paymentId, invoiceId, day, amountMinor: 5000 });
  const base = { facilityId: facility, occurredAt: Date.now(), actor: 'cashier' };
  await db.events.bulkAdd([
    { ...base, id: crypto.randomUUID(), type: 'InvoiceCreated', entityId: invoiceId },
    { ...base, id: crypto.randomUUID(), type: 'PaymentRecorded', entityId: paymentId },
  ]);
  const titles = (rows: PatientNotification[]) =>
    rows.filter((row) => row.target === 'billing').map((row) => row.title);
  expect(titles(await inbox(patient)).sort()).toEqual(['New bill available', 'Payment received']);
  expect(titles(await inbox(other))).toEqual([]);
  const current = (await get(prefsPath, patient)) as {
    appointments: boolean;
    reports: boolean;
    version: number;
  };
  await send(
    'PATCH',
    prefsPath,
    {
      appointments: current.appointments,
      reports: current.reports,
      bills: false,
      version: current.version,
    },
    patient,
  );
  expect(titles(await inbox(patient))).toEqual([]);
  await send(
    'PATCH',
    prefsPath,
    {
      appointments: current.appointments,
      reports: current.reports,
      bills: true,
      version: current.version + 1,
    },
    patient,
  );
  expect(titles(await inbox(patient))).toHaveLength(2);
  // Leave the shared demo data as it was for the tests that follow.
  await db.events.filter((row) => [invoiceId, paymentId].includes(row.entityId)).delete();
  await db.payments.delete(paymentId);
  await db.invoices.delete(invoiceId);
  await db.patientNotificationPreferences.delete([facility, patientId]);
});

it('validates and versions notification preferences within the patient and facility scope', async () => {
  const [patient, other, staff] = await Promise.all([
    login('patient'),
    login('family'),
    login('reception'),
  ]);
  const practitioner = await db.practitioners.where('facilityId').equals(facility).first();
  const day = shiftDay(dayInIndia(), 4);
  const practitionerId = practitioner!.id;
  const times = (await get(
    'portal/availability?day=' + day + '&practitionerId=' + practitionerId,
    patient,
  )) as string[];
  await send('POST', 'portal/appointments', { day, practitionerId, time: times[0] }, patient);
  await send('POST', 'portal/appointments', { day, practitionerId, time: times[1] }, other);
  const [owned] = await inbox(patient);
  const [firstRead] = await mark(patient, { action: 'read', id: owned.id });
  expect(firstRead).toEqual(expect.objectContaining({ id: owned.id, readAt: expect.any(Number) }));
  const defaults = { appointments: true, reports: true, bills: true, version: 0 };
  const change = { ...defaults, appointments: false };
  await expect(get(prefsPath, patient)).resolves.toEqual(defaults);
  await expect(get(prefsPath)).rejects.toMatchObject({ status: 401 });
  await expect(get(prefsPath, patient, 'sunrise')).rejects.toMatchObject({ status: 403 });
  await expect(send('PATCH', prefsPath, change, staff)).rejects.toMatchObject({ status: 403 });
  await expect(
    send('PATCH', prefsPath, { ...change, reports: 'false' }, patient),
  ).rejects.toMatchObject({ status: 422 });
  const saved = { ...change, version: 1 };
  await expect(send('PATCH', prefsPath, change, patient)).resolves.toEqual(saved);
  await expect(send('PATCH', prefsPath, defaults, patient)).rejects.toMatchObject({ status: 409 });
  await expect(get(prefsPath, await login('patient'))).resolves.toEqual(saved);
  await expect(get(prefsPath, other)).resolves.toEqual(defaults);
  expect(await inbox(patient)).toEqual([
    expect.objectContaining({ id: sampleReportNotificationId }),
  ]);
  await expect(inbox(other)).resolves.toContainEqual(
    expect.objectContaining({ title: 'Appointment booked' }),
  );
  await expect(mark(patient, { action: 'read', id: owned.id })).rejects.toMatchObject({
    status: 404,
  });
  await send('PATCH', prefsPath, { ...defaults, version: 1 }, patient);
  expect(await inbox(patient)).toContainEqual(firstRead);
});

it('shows a published report notice only while the linked report is visible to its owner and enabled', async () => {
  const [patient, other, admin] = await Promise.all([
    login('patient'),
    login('family'),
    login('platform'),
  ]);
  const now = Date.now();
  const patientId = patient.patientId!;
  const encounter = await db.encounters
    .where('[facilityId+patientId]')
    .equals([facility, patientId])
    .first();
  const reportId = crypto.randomUUID();
  const noticeId = crypto.randomUUID();
  await db.labOrders.add({
    id: reportId,
    facilityId: facility,
    patientId,
    encounterId: encounter!.id,
    status: 'Authorised',
    test: 'Urinalysis',
    orderedAt: now,
    changedAt: now,
    version: 1,
  });
  await db.events.add({
    id: noticeId,
    type: 'LabResultPublished',
    facilityId: facility,
    entityId: reportId,
    occurredAt: now,
  });
  expect((await inbox(patient)).some((row) => row.id === noticeId)).toBe(false);
  await db.labOrders.update(reportId, { status: 'Published' });
  expect(await inbox(patient)).toContainEqual(
    expect.objectContaining({
      id: noticeId,
      title: 'Laboratory report available',
      target: 'records',
    }),
  );
  expect((await inbox(other)).some((row) => row.id === noticeId)).toBe(false);

  const imagingId = crypto.randomUUID();
  const imagingNoticeId = crypto.randomUUID();
  await db.imagingOrders.add({
    id: imagingId,
    facilityId: facility,
    patientId,
    encounterId: encounter!.id,
    study: 'Chest radiograph',
    status: 'Published',
    orderedAt: now,
    changedAt: now,
    version: 1,
  });
  await db.events.add({
    id: imagingNoticeId,
    type: 'ImagingReportPublished',
    facilityId: facility,
    entityId: imagingId,
    occurredAt: now,
  });
  expect((await inbox(patient)).some((row) => row.id === imagingNoticeId)).toBe(false);
  await db.imagingOrders.update(imagingId, {
    note: 'Image series documented',
    reviewer: 'radiologist',
    publishedAt: now,
  });
  expect(await inbox(patient)).toContainEqual(
    expect.objectContaining({
      id: imagingNoticeId,
      title: 'Imaging report available',
      target: 'records',
    }),
  );

  const before = await inbox(patient);
  const current = (await get(prefsPath, patient)) as { version: number };
  await send(
    'PATCH',
    prefsPath,
    { appointments: true, reports: false, version: current.version },
    patient,
  );
  const visible = await inbox(patient);
  expect(visible.some((row) => row.target === 'records')).toBe(false);
  await expect(mark(patient, { action: 'read', id: noticeId })).rejects.toMatchObject({
    status: 404,
  });
  expect(visible).toEqual(before.filter((row) => row.target === 'visits'));
  await send(
    'PATCH',
    'platform/activation',
    { facilityId: facility, active: 'false', version: '1' },
    admin,
  );
  await expect(inbox(patient)).rejects.toMatchObject({ status: 403 });
  await expect(mark(patient, { action: 'read-all' })).rejects.toMatchObject({ status: 403 });
  await expect(get(prefsPath, patient)).rejects.toMatchObject({ status: 403 });
});
