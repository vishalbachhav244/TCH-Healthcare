import '@angular/compiler';
import 'fake-indexeddb/auto';
import { HttpHeaders, HttpRequest } from '@angular/common/http';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Session } from '../domain/operations';
import {
  patientInvitationPattern,
  type InvitationRegister,
  type IssuedInvitation,
} from '../domain/registration';
import { db, initialize } from './database';
import { demoAccountPassword } from './credentials';
import { handle } from './rest';

beforeAll(async () => {
  vi.stubGlobal('location', { origin: 'http://127.0.0.1:4317' });
  await initialize();
}, 60_000);

const facility = 'mer-central';
const path = 'patients/invitations';

function send(
  method: 'POST' | 'PATCH',
  route: string,
  body: object,
  session?: Session,
  site = facility,
) {
  const headers = new HttpHeaders({
    'X-Facility-Id': site,
    Authorization: 'Bearer ' + (session?.token ?? ''),
  });
  return handle(new HttpRequest(method, '/api/v1/' + route, body, { headers }));
}

function list(session: Session, site = facility) {
  return handle(
    new HttpRequest('GET', '/api/v1/' + path, {
      headers: new HttpHeaders({ 'X-Facility-Id': site, Authorization: 'Bearer ' + session.token }),
    }),
  ) as Promise<InvitationRegister>;
}

const login = (account: string) =>
  send('POST', 'session', { account, password: demoAccountPassword }) as Promise<Session>;
const issue = (session: Session, hours = 24) =>
  send('POST', path, { hours }, session) as Promise<IssuedInvitation>;
const redeem = (invitation: string, account: string) =>
  send('POST', 'public/registrations', {
    invitation,
    account,
    facilityId: facility,
    password: 'Synthetic-Enrollment-29',
  }) as Promise<Session>;

describe('facility invitations', () => {
  it('limits invitation management to authorized staff and omits codes from history and audit', async () => {
    const [reception, patient] = await Promise.all([login('reception'), login('patient')]);
    await expect(list(patient)).rejects.toMatchObject({ status: 403 });
    await expect(list(reception, 'sunrise')).rejects.toMatchObject({ status: 403 });
    await expect(issue(patient)).rejects.toMatchObject({ status: 403 });
    await expect(issue(reception, 1)).rejects.toMatchObject({ status: 422 });
    const [first, second] = await Promise.all([issue(reception), issue(reception, 168)]);
    expect(first.code).toMatch(patientInvitationPattern);
    expect(second.code).not.toBe(first.code);
    const firstRow = (await db.patientInvitations.get(first.code))!;
    const secondRow = (await db.patientInvitations.get(second.code))!;
    expect(firstRow.patientIndex).not.toBe(secondRow.patientIndex);
    expect(first.expiresAt - firstRow.issuedAt!).toBe(86_400_000);
    expect(second.expiresAt - secondRow.issuedAt!).toBe(604_800_000);
    const register = await list(reception);
    expect(register.entries).toContainEqual(
      expect.objectContaining({ id: first.id, status: 'Available' }),
    );
    expect(JSON.stringify(register)).not.toContain(first.code);
    const audit = await db.events.filter((row) => row.entityId === first.id).first();
    expect(audit).toMatchObject({
      type: 'PatientInvitationIssued',
      actor: 'reception',
      facilityId: facility,
    });
    expect(JSON.stringify(audit)).not.toContain(first.code);
    const claimed = await redeem(first.code, 'issuedclaim1');
    expect(claimed.facilityIds).toEqual([facility]);
    await expect(redeem(first.code, 'duplicateclaim2')).rejects.toMatchObject({ status: 409 });
    await expect(send('PATCH', path, { id: first.id }, reception)).rejects.toMatchObject({
      status: 409,
    });
    await send('PATCH', path, { id: second.id }, reception);
    await expect(redeem(second.code, 'revokedclaim2')).rejects.toMatchObject({ status: 404 });
    expect((await list(reception)).entries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: first.id, status: 'Claimed' }),
        expect.objectContaining({ id: second.id, status: 'Revoked' }),
      ]),
    );
  });

  it('blocks expired invitations and new issuance when enrollment is suspended', async () => {
    const reception = await login('reception');
    const receipt = await issue(reception);
    await db.patientInvitations.update(receipt.code, { expiresAt: Date.now() - 1 });
    await expect(redeem(receipt.code, 'expiredclaim3')).rejects.toMatchObject({ status: 404 });
    await expect(send('PATCH', path, { id: receipt.id }, reception)).rejects.toMatchObject({
      status: 409,
    });
    await db.facilities.update(facility, { publicDiscovery: false });
    const register = await list(reception);
    expect(register.enrollmentEnabled).toBe(false);
    expect(register.entries).toContainEqual(
      expect.objectContaining({ id: receipt.id, status: 'Expired' }),
    );
    await expect(issue(reception)).rejects.toMatchObject({ status: 409 });
  });
});
