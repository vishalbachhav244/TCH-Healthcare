import type { DomainEvent, Facility, Session } from '../domain/operations';
import {
  invitationDurations,
  invitationPageSize,
  type InvitationRegister,
  type InvitationStatus,
  type PatientInvitation,
} from '../domain/registration';
import { ApiError, requireSession, scope } from './access';
import { db } from './database';

const codeAlphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function invitationStatus(invitation: PatientInvitation, now: number): InvitationStatus {
  if (invitation.claimedAt !== undefined) return 'Claimed';
  if (invitation.revokedAt !== undefined) return 'Revoked';
  return invitation.expiresAt !== undefined && invitation.expiresAt <= now
    ? 'Expired'
    : 'Available';
}

function invitationCode() {
  const characters = Array.from(
    crypto.getRandomValues(new Uint8Array(12)),
    (byte) => codeAlphabet[byte & 31],
  ).join('');
  return characters.slice(0, 4) + '-' + characters.slice(4, 8) + '-' + characters.slice(8);
}

export async function listInvitations(
  facility: Facility,
  offset: number,
): Promise<InvitationRegister> {
  const records = await db.patientInvitations
    .where('[facilityId+tenantId]')
    .equals([facility.id, facility.tenantId])
    .toArray();
  const now = Date.now();
  return {
    enrollmentEnabled: facility.publicDiscovery === true,
    entries: records
      .sort((a, b) => (b.issuedAt ?? 0) - (a.issuedAt ?? 0) || b.patientIndex - a.patientIndex)
      .slice(offset, offset + invitationPageSize)
      .map((row) => ({
        id: row.id,
        status: invitationStatus(row, now),
        issuedAt: row.issuedAt,
        expiresAt: row.expiresAt,
      })),
    total: records.length,
  };
}

export function invitationCommand(
  token: string,
  facilityId: string,
  method: 'POST' | 'PATCH',
  body: unknown,
) {
  return db.transaction(
    'rw',
    [
      db.patientInvitations,
      db.facilities,
      db.events,
      db.sessions,
      db.memberships,
      db.patientAccounts,
      db.patients,
    ],
    async () => {
      const session = await requireSession(token);
      const facility = scope(session, await db.facilities.get(facilityId), 'D09', 'patients');
      if (!body || typeof body !== 'object' || Array.isArray(body))
        throw new ApiError(422, 'Enter the invitation details.');
      const input = body as Record<string, unknown>;
      const now = Date.now();
      if (method === 'PATCH') return revoke(facility, session, input['id'], now);
      if (!facility.publicDiscovery)
        throw new ApiError(409, 'This facility is not accepting online enrollment.');
      const hours = invitationDurations.find((duration) => duration === input['hours']);
      if (!hours) throw new ApiError(422, 'Choose an expiration period.');
      const latest = await db.patientInvitations
        .where('[tenantId+patientIndex]')
        .between([facility.tenantId, 0], [facility.tenantId, Number.MAX_SAFE_INTEGER], true, true)
        .last();
      const patientIndex = Math.max(latest?.patientIndex ?? 0, 20_002) + 1;
      let code = invitationCode();
      while (await db.patientInvitations.get(code)) code = invitationCode();
      const id = crypto.randomUUID();
      const expiresAt = now + hours * 3_600_000;
      await db.patientInvitations.add({
        id,
        code,
        expiresAt,
        issuedAt: now,
        patientIndex,
        facilityId: facility.id,
        tenantId: facility.tenantId,
      });
      const event = await audit('PatientInvitationIssued', facility, session, id, now);
      return { id, code, expiresAt, event };
    },
  );
}

async function revoke(facility: Facility, session: Session, id: unknown, now: number) {
  if (typeof id !== 'string' || !id) throw new ApiError(422, 'Select an invitation.');
  const invitation = await db.patientInvitations.where('id').equals(id).first();
  if (invitation?.facilityId !== facility.id || invitation.tenantId !== facility.tenantId)
    throw new ApiError(404, 'Invitation not found.');
  if (invitationStatus(invitation, now) !== 'Available')
    throw new ApiError(409, 'Only available invitations can be revoked.');
  await db.patientInvitations.update(invitation.code, { revokedAt: now });
  const event = await audit('PatientInvitationRevoked', facility, session, id, now);
  return { id, event };
}

async function audit(
  type: DomainEvent['type'],
  facility: Facility,
  session: Session,
  entityId: string,
  occurredAt: number,
) {
  const event: DomainEvent = {
    type,
    facilityId: facility.id,
    entityId,
    occurredAt,
    actor: session.account,
  };
  await db.events.add({ ...event, id: crypto.randomUUID() });
  return event;
}
