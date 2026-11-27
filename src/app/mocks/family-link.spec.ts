import '@angular/compiler';
import 'fake-indexeddb/auto';
import { HttpHeaders, HttpRequest } from '@angular/common/http';
import { beforeAll, expect, it, vi } from 'vitest';
import type { FamilyAccessEntry, FamilyCode } from '../domain/family-access';
import { dayInIndia, type Session } from '../domain/operations';
import { demoAccountPassword } from './credentials';
import { db, initialize } from './database';
import { handle } from './rest';

beforeAll(async () => {
  vi.stubGlobal('location', { origin: 'http://127.0.0.1:4317' });
  await initialize();
}, 60_000);

function send(
  method: 'POST' | 'PATCH',
  route: string,
  body: object,
  session?: Session,
  site = 'mer-central',
) {
  const headers = new HttpHeaders({
    Authorization: 'Bearer ' + (session?.token ?? ''),
    'X-Facility-Id': site,
  });
  return handle(new HttpRequest(method, '/api/v1/' + route, body, { headers }));
}

function get(route: string, session: Session, site = 'mer-central') {
  const headers = new HttpHeaders({
    Authorization: 'Bearer ' + session.token,
    'X-Facility-Id': site,
  });
  return handle(new HttpRequest('GET', '/api/v1/' + route, { headers }));
}

const login = (account: string) =>
  send('POST', 'session', { account, password: demoAccountPassword }) as Promise<Session>;
const code = (session: Session, site?: string) =>
  send('POST', 'portal/family-code', {}, session, site) as Promise<FamilyCode>;
const link = (
  session: Session,
  matchingCode: string,
  site?: string,
  relationshipType = 'Sibling',
) =>
  send(
    'POST',
    'portal/family-relationships',
    { code: matchingCode, relationshipType },
    session,
    site,
  ) as Promise<{ id: string }>;
const register = (account: string, facilityId: string, invitation: string) =>
  send('POST', 'public/registrations', {
    account,
    facilityId,
    invitation,
    password: 'Synthetic-Family-31',
  }) as Promise<Session>;

it('links a registered caregiver and grants care only after separate patient approval', async () => {
  const [patient, caregiver, staff] = await Promise.all([
    login('patient'),
    register('caregiver31', 'mer-central', 'H4K9-M7Q2-V6N3'),
    login('reception'),
  ]);
  await expect(code(staff)).rejects.toMatchObject({ status: 403 });
  const receipt = await code(caregiver);
  await expect(link(caregiver, receipt.code)).rejects.toMatchObject({ status: 409 });
  await expect(link(patient, receipt.code, 'mer-central', 'unlisted')).rejects.toMatchObject({
    status: 422,
  });
  const { id } = await link(patient, receipt.code.toUpperCase());
  await expect(link(patient, receipt.code)).rejects.toMatchObject({ status: 404 });
  const entries = (await get('portal/family-access', caregiver)) as FamilyAccessEntry[];
  expect(entries).toContainEqual(
    expect.objectContaining({
      id,
      relationshipType: 'Sibling',
      direction: 'received',
      status: 'Inactive',
      permissions: { appointments: false, documents: false },
    }),
  );
  const profile = 'portal/family?relationshipId=' + id;
  await expect(get(profile, caregiver)).rejects.toMatchObject({ status: 403 });
  const grant = {
    relationshipId: id,
    action: 'grant',
    version: 1,
    hours: 24,
    appointments: true,
    documents: false,
  };
  await expect(send('PATCH', 'portal/family-access', grant, caregiver)).rejects.toMatchObject({
    status: 403,
  });
  await send('PATCH', 'portal/family-access', grant, patient);
  await expect(get(profile, caregiver)).resolves.toMatchObject({
    access: { id, status: 'Active', permissions: { appointments: true, documents: false } },
  });
  const appointment = await db.appointments
    .where('facilityId')
    .equals('mer-central')
    .filter(
      (row) =>
        row.patientId === patient.patientId && row.day === dayInIndia() && row.status === 'Booked',
    )
    .first();
  expect(appointment).toBeDefined();
  const { pass } = (await send(
    'POST',
    'portal/family/passes',
    {
      relationshipId: id,
      appointmentId: appointment!.id,
    },
    caregiver,
  )) as { pass: string };
  await expect(send('POST', 'public/kiosk/check-in', { pass })).resolves.toMatchObject({
    number: expect.any(Number),
  });
  await expect(
    get(
      'portal/family/documents/detail?relationshipId=' + id + '&documentId=unavailable',
      caregiver,
    ),
  ).rejects.toMatchObject({ status: 403 });
  await expect(link(patient, (await code(caregiver)).code)).rejects.toMatchObject({ status: 409 });
  const audit = await db.events
    .filter((row) => row.entityId === id && row.type === 'FamilyRelationshipLinked')
    .first();
  expect(JSON.stringify(audit)).not.toContain(receipt.code);
});

it('rejects replaced, expired and other-facility family matching codes', async () => {
  const [owner, caregiver, otherSite] = await Promise.all([
    login('patient'),
    login('family'),
    register('sunfamily31', 'sunrise', 'B7Q4-N2H8-P5R3'),
  ]);
  const replaced = await code(caregiver);
  const current = await code(caregiver);
  await expect(link(owner, replaced.code)).rejects.toMatchObject({ status: 404 });
  await expect(link(otherSite, current.code, 'sunrise')).rejects.toMatchObject({ status: 404 });
  await db.familyCodes.update(current.code, { expiresAt: Date.now() - 1 });
  await expect(link(owner, current.code)).rejects.toMatchObject({ status: 404 });
});
