import { familyCodePattern, familyRelationshipTypes } from '../domain/family-access';
import type { DomainEvent } from '../domain/operations';
import { ApiError, patientSubject, requireSession, scope } from './access';
import { db } from './database';
import { familyAccountPatient } from './family-access';

export function familyLinkCommand(
  path: 'portal/family-code' | 'portal/family-relationships',
  token: string,
  facilityId: string,
  body: unknown,
) {
  return db.transaction(
    'rw',
    [
      db.facilities,
      db.sessions,
      db.memberships,
      db.patients,
      db.patientAccounts,
      db.familyCodes,
      db.familyRelationships,
      db.events,
    ],
    async () => {
      const session = await requireSession(token);
      const facility = scope(session, await db.facilities.get(facilityId), 'D12', 'portal');
      const patientId = patientSubject(session);
      const { tenantId } = facility;
      const now = Date.now();
      if (path === 'portal/family-code') {
        const code = crypto.randomUUID();
        const expiresAt = now + 86_400_000;
        await db.familyCodes
          .where('[facilityId+caregiverAccount]')
          .equals([facilityId, session.account])
          .delete();
        await db.familyCodes.add({
          code,
          expiresAt,
          facilityId,
          tenantId,
          caregiverAccount: session.account,
          caregiverPatientId: patientId,
        });
        return { code, expiresAt, event: undefined };
      }

      if (!body || typeof body !== 'object' || Array.isArray(body))
        throw new ApiError(422, 'Enter a matching code and select a relationship.');
      const fields = body as Record<string, unknown>;
      const rawCode = fields['code'];
      const relationshipType = familyRelationshipTypes.find(
        (type) => type === fields['relationshipType'],
      );
      if (
        typeof rawCode !== 'string' ||
        !familyCodePattern.test(rawCode.trim()) ||
        !relationshipType
      )
        throw new ApiError(422, 'Enter a matching code and select a relationship.');

      const invite = await db.familyCodes.get(rawCode.trim().toLowerCase());
      if (
        !invite ||
        invite.facilityId !== facilityId ||
        invite.tenantId !== tenantId ||
        invite.usedAt !== undefined ||
        invite.expiresAt <= now ||
        (await familyAccountPatient(facility, invite.caregiverAccount)) !==
          invite.caregiverPatientId ||
        (await db.patients.get(invite.caregiverPatientId))?.tenantId !== tenantId
      )
        throw new ApiError(404, 'This matching code is unavailable at this facility.');
      if (invite.caregiverPatientId === patientId)
        throw new ApiError(409, 'Use a code from the person you want to link.');
      const existing = await db.familyRelationships
        .where('[facilityId+patientId+caregiverPatientId]')
        .equals([facilityId, patientId, invite.caregiverPatientId])
        .first();
      if (existing) throw new ApiError(409, 'This person already has a family profile here.');

      const id = crypto.randomUUID();
      await db.familyRelationships.add({
        id,
        facilityId,
        tenantId,
        patientId,
        caregiverPatientId: invite.caregiverPatientId,
        caregiverAccount: invite.caregiverAccount,
        relationshipType,
        permissions: { appointments: false, documents: false },
        revoked: false,
        version: 1,
      });
      await db.familyCodes.update(invite.code, { usedAt: now });
      const event: DomainEvent = {
        type: 'FamilyRelationshipLinked',
        facilityId,
        entityId: id,
        actor: session.account,
        occurredAt: now,
      };
      await db.events.add({ ...event, id: crypto.randomUUID() });
      return { id, event };
    },
  );
}
