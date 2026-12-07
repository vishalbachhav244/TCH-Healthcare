import '@angular/compiler';
import 'fake-indexeddb/auto';
import { HttpHeaders, HttpRequest } from '@angular/common/http';
import { beforeAll, expect, it, vi } from 'vitest';
import type { HealthHistoryEntry } from '../domain/health-history';
import type { ClinicalHealthMeasurements } from '../domain/health-measurements';
import { dayInIndia, observations, type Session } from '../domain/operations';
import { demoAccountPassword } from './credentials';
import { db, initialize } from './database';
import { handle } from './rest';

const facility = 'mer-central';
beforeAll(async () => {
  vi.stubGlobal('location', { origin: 'http://127.0.0.1:4317' });
  await initialize();
}, 60_000);

function headers(session?: Session, facilityId = facility) {
  return new HttpHeaders({
    'X-Facility-Id': facilityId,
    ...(session ? { Authorization: 'Bearer ' + session.token } : {}),
  });
}

function send(method: 'POST' | 'PATCH', path: string, body: object, session?: Session) {
  return handle(new HttpRequest(method, '/api/v1/' + path, body, { headers: headers(session) }));
}

function get(path: string, session: Session, facilityId?: string) {
  return handle(
    new HttpRequest('GET', '/api/v1/' + path, { headers: headers(session, facilityId) }),
  );
}

const login = (account: string) =>
  send('POST', 'session', { account, password: demoAccountPassword }) as Promise<Session>;

it('returns facility-scoped worklist metrics independently of the current list filters', async () => {
  const [clinician, reception, patient] = await Promise.all([
    login('clinician'),
    login('reception'),
    login('patient'),
  ]);
  const day = dayInIndia();
  const staff = await get('appointments/summary?day=' + day, reception);
  expect(staff).toMatchObject({
    day,
    appointments: expect.any(Number),
    arrivals: expect.any(Number),
  });
  await expect(
    get('appointments/summary?day=' + day + '&q=nonexistent&offset=120', reception),
  ).resolves.toEqual(staff);
  const doctor = await get('clinical/summary?day=' + day, clinician);
  const completedByDoctor = await db.appointments
    .where('[facilityId+day]')
    .equals([facility, day])
    .filter(
      (row) =>
        row.practitionerId === clinician.facilityAccess[facility].practitionerId &&
        row.status === 'Completed',
    )
    .count();
  expect(doctor).toMatchObject({ day, completed: completedByDoctor });
  await expect(get('queue/summary', patient)).rejects.toMatchObject({ status: 403 });
  await expect(get('clinical/summary', reception)).rejects.toMatchObject({ status: 403 });
  await expect(get('appointments/summary', reception, 'sunrise')).rejects.toMatchObject({
    status: 403,
  });
  const active = (await db.facilities.get(facility))?.active;
  try {
    await db.facilities.update(facility, { active: false });
    await expect(get('queue/summary', reception)).rejects.toMatchObject({ status: 403 });
  } finally {
    await db.facilities.update(facility, { active });
  }
});

it('releases only verified history from signed visits and protects drafting, withdrawal and facility scope', async () => {
  const [patient, other, clinician, reception] = await Promise.all([
    login('patient'),
    login('family'),
    login('clinician'),
    login('reception'),
  ]);
  const appointmentId = 'mer-central-A-0-1';
  const { pass } = (await send('POST', 'portal/passes', { appointmentId }, patient)) as {
    pass: string;
  };
  await send('POST', 'queue/check-in', { pass }, reception);
  await send('POST', 'queue/call', { appointmentId }, reception);
  const { id: encounterId } = (await send(
    'POST',
    'clinical/start',
    { appointmentId },
    clinician,
  )) as { id: string };
  const workspace = 'clinical/health-history';
  const chart = 'clinical/chart';
  const chartUrl = chart + '?encounterId=' + encounterId;
  const trendsUrl = 'clinical/measurements?encounterId=' + encounterId;
  const notes = {
    chiefConcern: 'Synthetic recorded concern',
    assessment: 'Synthetic clinician assessment',
    plan: 'Review at the next visit',
  };
  const draft = {
    encounterId,
    notes,
    expectedVersion: 0,
    vitals: { pulse: 76, temperature: 36.5 },
  };
  await expect(get(chartUrl, clinician)).resolves.toEqual({ chart: null, editable: true });
  await expect(get(chartUrl, reception)).rejects.toMatchObject({ status: 403 });
  await expect(get(trendsUrl, reception)).rejects.toMatchObject({ status: 403 });
  await expect(get(trendsUrl, clinician, 'sunrise')).rejects.toMatchObject({ status: 403 });
  await expect(
    send('POST', chart, { ...draft, vitals: { systolic: 120 } }, clinician),
  ).rejects.toMatchObject({ status: 422 });
  await expect(send('POST', chart, draft, clinician)).resolves.toHaveProperty('id');
  await expect(send('POST', chart, draft, clinician)).rejects.toMatchObject({ status: 409 });
  await expect(get(chartUrl, clinician)).resolves.toMatchObject({
    editable: true,
    chart: { version: 1, notes, vitals: draft.vitals },
  });
  const draftTrends = (await get(trendsUrl, clinician)) as ClinicalHealthMeasurements;
  expect(draftTrends.readings.some(({ source }) => source === 'Signed visit chart')).toBe(false);
  expect(draftTrends.readings.some(({ metric }) => metric === 'glucose')).toBe(true);
  const orders = 'clinical/lab-orders';
  const orderUrl = orders + '?encounterId=' + encounterId;
  await expect(get(orderUrl, clinician)).resolves.toEqual([]);
  const { id: orderId } = (await send(
    'POST',
    orders,
    { encounterId, test: 'Complete blood count' },
    clinician,
  )) as { id: string };
  await expect(get(orderUrl, clinician)).resolves.toMatchObject([
    { id: orderId, status: 'Ordered' },
  ]);
  const patientHistory = 'portal/health-history';
  const read = () => get(workspace + '?encounterId=' + encounterId, clinician);
  const add = (code: string, session = clinician) =>
    send('POST', workspace, { encounterId, code }, session) as Promise<{ id: string }>;
  const withdraw = (entryId: string) =>
    send('PATCH', workspace, { encounterId, entryId }, clinician);
  await expect(get(patientHistory, patient, 'sunrise')).rejects.toMatchObject({ status: 403 });
  await expect(get(patientHistory, reception)).rejects.toMatchObject({ status: 403 });
  await expect(read()).resolves.toMatchObject({ editable: true });
  await expect(add('asthma', patient)).rejects.toMatchObject({ status: 403 });
  await expect(add('unlisted')).rejects.toMatchObject({ status: 422 });
  const { id: keep } = await add('asthma');
  const { id: remove } = await add('appendectomy');
  await expect(add('asthma')).rejects.toMatchObject({ status: 409 });
  await db.memberships.update('clinician:mer-central', { practitionerId: 'mer-central-DR-2' });
  await expect(read()).rejects.toMatchObject({ status: 403 });
  await expect(get(chartUrl, clinician)).rejects.toMatchObject({ status: 403 });
  await expect(get(trendsUrl, clinician)).rejects.toMatchObject({ status: 403 });
  await expect(get(orderUrl, clinician)).rejects.toMatchObject({ status: 403 });
  await db.memberships.update('clinician:mer-central', { practitionerId: 'mer-central-DR-1' });
  await withdraw(remove);
  await expect(withdraw(remove)).rejects.toMatchObject({ status: 409 });
  await expect(read()).resolves.toMatchObject({
    entries: expect.arrayContaining([
      expect.objectContaining({ id: keep, state: 'Draft' }),
      expect.objectContaining({ id: remove, state: 'Withdrawn' }),
    ]),
  });
  expect(
    ((await get(patientHistory, patient)) as HealthHistoryEntry[]).some(
      (entry) => entry.id === keep,
    ),
  ).toBe(false);
  await send(
    'POST',
    'clinical/complete',
    { appointmentId, observation: observations[0] },
    clinician,
  );
  await expect(get(patientHistory, patient)).resolves.toContainEqual(
    expect.objectContaining({
      id: keep,
      label: 'Asthma',
      category: 'Conditions',
      state: 'Released',
    }),
  );
  expect(
    ((await get(patientHistory, patient)) as HealthHistoryEntry[]).some(
      (entry) => entry.id === remove,
    ),
  ).toBe(false);
  expect(
    ((await get(patientHistory, other)) as HealthHistoryEntry[]).some((entry) => entry.id === keep),
  ).toBe(false);
  await expect(add('hypertension')).rejects.toMatchObject({ status: 409 });
  await expect(withdraw(keep)).rejects.toMatchObject({ status: 409 });
  await expect(get(chartUrl, clinician)).resolves.toMatchObject({ editable: false });
  const signedTrends = (await get(trendsUrl, clinician)) as ClinicalHealthMeasurements;
  expect(signedTrends.readings).toContainEqual(
    expect.objectContaining({ metric: 'pulse', value: 76, source: 'Signed visit chart' }),
  );
  await expect(get(chartUrl, patient)).rejects.toMatchObject({ status: 403 });
  await expect(
    send('POST', chart, { ...draft, expectedVersion: 1 }, clinician),
  ).rejects.toMatchObject({
    status: 409,
  });
  const [technician, reviewer] = await Promise.all([login('lab'), login('labreview')]);
  const advance = (version: number, actor: Session) =>
    send(
      'POST',
      'laboratory/advance',
      {
        orderId,
        version: String(version),
        finding: 'Result within reference range',
      },
      actor,
    );
  for (const version of [1, 2, 3]) await advance(version, technician);
  await expect(get(orderUrl, clinician)).resolves.toMatchObject([
    { id: orderId, status: 'Entered' },
  ]);
  const draftResults = (await get(orderUrl, clinician)) as Record<string, unknown>[];
  expect(draftResults[0]).not.toHaveProperty('finding');
  await expect(advance(4, technician)).rejects.toMatchObject({ status: 403 });
  await advance(4, reviewer);
  await advance(5, reviewer);
  await expect(get(orderUrl, clinician)).resolves.toMatchObject([
    { id: orderId, status: 'Published', finding: 'Result within reference range' },
  ]);
  await expect(get('portal', patient)).resolves.toMatchObject({
    records: expect.arrayContaining([
      expect.objectContaining({ id: orderId, status: 'Published' }),
    ]),
  });
  await expect(db.invoices.get('LAB-INVOICE-' + orderId)).resolves.toMatchObject({
    patientId: patient.patientId,
  });
});
