import '@angular/compiler';
import 'fake-indexeddb/auto';
import { HttpHeaders, HttpRequest } from '@angular/common/http';
import { beforeAll, expect, it, vi } from 'vitest';
import type { AccountRecoveryCode } from '../domain/account-settings';
import type { Session } from '../domain/operations';
import { demoAccountPassword } from './credentials';
import { db, initialize } from './database';
import { handle } from './rest';

beforeAll(async () => {
  vi.stubGlobal('location', { origin: 'http://127.0.0.1:4317' });
  await initialize();
}, 60_000);

function send(method: 'POST' | 'PATCH', path: string, body: object, session?: Session) {
  const headers = new HttpHeaders(session ? { Authorization: `Bearer ${session.token}` } : {});
  return handle(new HttpRequest(method, '/api/v1/' + path, body, { headers }));
}

function sessionAt(session: Session) {
  return handle(
    new HttpRequest('GET', '/api/v1/session', {
      headers: new HttpHeaders({ Authorization: `Bearer ${session.token}` }),
    }),
  );
}

const login = (account: string, password: string) =>
  send('POST', 'session', { account, password }) as Promise<Session>;
const codeFor = (session: Session, currentPassword: string) =>
  send(
    'POST',
    'account/recovery-code',
    { currentPassword },
    session,
  ) as Promise<AccountRecoveryCode>;

it('changes an enrolled password, replaces recovery codes and revokes only the matching account sessions', async () => {
  const account = 'recoverdemo';
  const initial = 'Synthetic-Initial-34';
  const alternate = 'Synthetic-Rotated-34';
  const final = 'Synthetic-Recovered-34';
  const enrolled = (await send('POST', 'public/registrations', {
    account,
    password: initial,
    facilityId: 'mer-central',
    invitation: 'H4K9-M7Q2-V6N3',
  })) as Session;
  const [other, secondSession] = await Promise.all([
    login('patient', demoAccountPassword),
    login(account, initial),
  ]);
  expect(enrolled.managesPassword).toBe(true);
  expect(other.managesPassword).toBeUndefined();
  await expect(codeFor(other, demoAccountPassword)).rejects.toMatchObject({ status: 403 });
  await expect(codeFor(enrolled, 'Wrong password')).rejects.toMatchObject({ status: 403 });
  const initialCode = (await codeFor(enrolled, initial)).code;
  const change = (currentPassword: string, newPassword: string) =>
    send('PATCH', 'account/password', { currentPassword, newPassword }, enrolled);
  await expect(change(initial, initial)).rejects.toMatchObject({ status: 422 });
  await expect(change(initial, alternate)).resolves.toEqual({ updated: true });
  for (const session of [enrolled, secondSession])
    await expect(sessionAt(session)).rejects.toMatchObject({ status: 401 });
  await expect(sessionAt(other)).resolves.toMatchObject({ account: 'patient' });
  await expect(login(account, initial)).rejects.toMatchObject({ status: 401 });

  const reset = (recoveryCode: string, accountId = account) =>
    send('POST', 'public/password-reset', { account: accountId, recoveryCode, newPassword: final });
  await expect(reset(initialCode)).rejects.toMatchObject({ status: 404 });
  const updated = await login(account, alternate);
  const replaced = (await codeFor(updated, alternate)).code;
  const active = (await codeFor(updated, alternate)).code;
  const persisted = await db.patientAccounts.get(account);
  expect(persisted?.recoveryDigest).toMatch(/^[a-f\d]{64}$/);
  expect(JSON.stringify(persisted)).not.toContain(active);
  const denial = { status: 404, message: 'The account ID or recovery code did not match.' };
  await expect(reset(replaced)).rejects.toMatchObject(denial);
  await expect(reset(active, 'unknown')).rejects.toMatchObject(denial);
  await db.facilities.update('mer-central', { active: false });
  await expect(reset(active)).rejects.toMatchObject(denial);
  await db.facilities.update('mer-central', { active: true });
  const attempts = await Promise.allSettled([reset(active), reset(active.toUpperCase())]);
  expect(attempts.filter((attempt) => attempt.status === 'fulfilled')).toEqual([
    { status: 'fulfilled', value: { updated: true } },
  ]);
  expect(attempts.find((attempt) => attempt.status === 'rejected')).toMatchObject({
    reason: denial,
  });
  await expect(reset(active)).rejects.toMatchObject(denial);
  await expect(login(account, alternate)).rejects.toMatchObject({ status: 401 });
  await expect(sessionAt(updated)).rejects.toMatchObject({ status: 401 });
  await expect(login(account, final)).resolves.toMatchObject({
    account,
    patientId: enrolled.patientId,
  });
  expect(
    JSON.stringify(
      await db.events
        .where('facilityId')
        .equals('mer-central')
        .filter((event) => event.actor === account)
        .toArray(),
    ),
  ).not.toContain(active);
});
