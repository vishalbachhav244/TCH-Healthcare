import { recoveryCodePattern, validDemoPassword } from '../domain/account-settings';
import type { DomainEvent } from '../domain/operations';
import { accountPattern, type PatientEnrollmentAccount } from '../domain/registration';
import { ApiError, requireSession } from './access';
import { passwordVerifier } from './credentials';
import { db } from './database';

const credentialTables = [
  db.patientAccounts,
  db.patients,
  db.facilities,
  db.sessions,
  db.memberships,
  db.events,
];

function fields(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== 'object' || Array.isArray(body))
    throw new ApiError(422, 'Enter the required account details.');
  return body as Record<string, unknown>;
}

function newPassword(value: unknown) {
  if (!validDemoPassword(value))
    throw new ApiError(422, 'Choose a demo password with 10 to 128 characters.');
  return value;
}

async function codeDigest(code: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function managedAccount(token: string) {
  const session = await requireSession(token);
  const account = await db.patientAccounts.get(session.account);
  if (
    !account ||
    account.patientId !== session.patientId ||
    !session.facilityIds.includes(account.facilityId)
  )
    throw new ApiError(
      403,
      'Self-service password settings require an enrolled patient account at an active facility.',
    );
  return account;
}

async function verifyCurrentPassword(token: string, password: unknown) {
  const account = await managedAccount(token);
  if (
    typeof password !== 'string' ||
    !password ||
    password.length > 128 ||
    (await passwordVerifier(password, account.salt)) !== account.verifier
  )
    throw new ApiError(403, 'The current password did not match.');
  return account;
}

async function audit(account: PatientEnrollmentAccount, type: DomainEvent['type']) {
  await db.events.add({
    id: crypto.randomUUID(),
    type,
    facilityId: account.facilityId,
    entityId: account.patientId,
    actor: account.account,
    occurredAt: Date.now(),
  });
}

async function writePassword(
  account: PatientEnrollmentAccount,
  credentials: Pick<PatientEnrollmentAccount, 'salt' | 'verifier'>,
) {
  await db.patientAccounts.update(account.account, { ...credentials, recoveryDigest: undefined });
  await db.sessions.where('account').equals(account.account).delete();
  await audit(account, 'PatientPasswordChanged');
  return { updated: true as const };
}

async function hashedPassword(password: string) {
  const salt = [...crypto.getRandomValues(new Uint8Array(16))];
  return { salt, verifier: await passwordVerifier(password, salt) };
}

export async function issueAccountRecovery(token: string, body: unknown) {
  const snapshot = await verifyCurrentPassword(token, fields(body)['currentPassword']);
  const code = crypto.randomUUID();
  const recoveryDigest = await codeDigest(code);
  return db.transaction('rw', credentialTables, async () => {
    const account = await managedAccount(token);
    if (account.verifier !== snapshot.verifier)
      throw new ApiError(409, 'Your password changed. Sign in again.');
    await db.patientAccounts.update(account.account, { recoveryDigest });
    await audit(account, 'PatientRecoveryCodeIssued');
    return { code };
  });
}

export async function changeAccountPassword(token: string, body: unknown) {
  const { currentPassword, newPassword: requested } = fields(body);
  const password = newPassword(requested);
  const snapshot = await verifyCurrentPassword(token, currentPassword);
  if (password === currentPassword)
    throw new ApiError(422, 'Choose a password different from the current one.');
  const credentials = await hashedPassword(password);
  return db.transaction('rw', credentialTables, async () => {
    const account = await managedAccount(token);
    if (account.verifier !== snapshot.verifier)
      throw new ApiError(409, 'Your password changed. Sign in again.');
    return writePassword(account, credentials);
  });
}

export async function resetAccountPassword(body: unknown) {
  const { account: accountId, recoveryCode, newPassword: requested } = fields(body);
  const password = newPassword(requested);
  if (
    typeof accountId !== 'string' ||
    !accountPattern.test(accountId) ||
    typeof recoveryCode !== 'string' ||
    !recoveryCodePattern.test(recoveryCode.trim())
  )
    throw new ApiError(422, 'Enter an account ID and a valid recovery code.');
  const digest = await codeDigest(recoveryCode.trim().toLowerCase());
  const denied = () => new ApiError(404, 'The account ID or recovery code did not match.');
  const snapshot = await db.patientAccounts.get(accountId);
  if (snapshot?.recoveryDigest !== digest) throw denied();
  const credentials = await hashedPassword(password);
  return db.transaction('rw', credentialTables, async () => {
    const account = await db.patientAccounts.get(accountId);
    if (account?.recoveryDigest !== digest || account.verifier !== snapshot.verifier)
      throw denied();
    const [facility, patient] = await Promise.all([
      db.facilities.get(account.facilityId),
      db.patients.get(account.patientId),
    ]);
    if (
      facility?.tenantId !== account.tenantId ||
      facility.active === false ||
      patient?.tenantId !== account.tenantId
    )
      throw denied();
    return writePassword(account, credentials);
  });
}
