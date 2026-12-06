import {
  healthHistoryOptions,
  type HealthHistoryEntry,
  type HealthHistoryWorkspace,
} from '../domain/health-history';
import type { Facility } from '../domain/operations';
import { ApiError, patientSubject, requireSession, scope } from './access';
import { patientAt } from './admission-records';
import { assignedEncounter } from './continuity';
import { db } from './database';

const tables = [
  db.sessions,
  db.facilities,
  db.memberships,
  db.patientAccounts,
  db.patients,
  db.encounters,
  db.appointments,
  db.healthHistory,
  db.events,
];

export async function visibleHistory(
  facility: Facility,
  patientId: string,
  currentEncounter?: string,
) {
  const records = await db.healthHistory
    .where('[facilityId+patientId]')
    .equals([facility.id, patientId])
    .toArray();
  const sources = await db.encounters.bulkGet(records.map((record) => record.encounterId));
  const visits = await db.appointments.bulkGet(
    sources.map((source) => source?.appointmentId ?? ''),
  );
  const now = Date.now();
  return records
    .flatMap((record, index): HealthHistoryEntry[] => {
      const source = sources[index];
      const visit = visits[index];
      const option = healthHistoryOptions.find(({ code }) => code === record.code);
      if (
        !option ||
        source?.facilityId !== facility.id ||
        source.patientId !== patientId ||
        visit?.facilityId !== facility.id ||
        visit.patientId !== patientId ||
        visit.practitionerId !== source.practitionerId
      )
        return [];
      const released =
        source.signedAt !== undefined && source.signedAt <= now && visit.status === 'Completed';
      const state =
        record.withdrawnAt !== undefined ? 'Withdrawn' : released ? 'Released' : 'Draft';
      if (state !== 'Released' && source.id !== currentEncounter) return [];
      return [
        {
          id: record.id,
          label: option.label,
          category: option.category,
          state,
          recordedAt: record.recordedAt,
        },
      ];
    })
    .sort((left, right) => right.recordedAt - left.recordedAt || left.id.localeCompare(right.id));
}

export function patientHealthHistory(
  token: string,
  facilityId: string,
): Promise<HealthHistoryEntry[]> {
  return db.transaction('r', tables, async () => {
    const session = await requireSession(token);
    const facility = scope(session, await db.facilities.get(facilityId), 'D12', 'portal');
    const patientId = patientSubject(session);
    await patientAt(facility, patientId);
    return visibleHistory(facility, patientId);
  });
}

export function clinicianHealthHistory(
  token: string,
  facilityId: string,
  encounterId: string,
): Promise<HealthHistoryWorkspace> {
  return db.transaction('r', tables, async () => {
    const session = await requireSession(token);
    const facility = scope(session, await db.facilities.get(facilityId), 'D13');
    const { encounter, visit } = await assignedEncounter(facility, session, encounterId);
    const entries = await visibleHistory(facility, encounter.patientId, encounter.id);
    return {
      entries,
      editable:
        !encounter.signedAt &&
        visit.status === 'In consultation' &&
        session.facilityAccess[facility.id].writes.includes('clinical'),
    };
  });
}

export function updateHealthHistory(
  token: string,
  facilityId: string,
  body: unknown,
  action: 'POST' | 'PATCH',
) {
  return db.transaction('rw', tables, async () => {
    const session = await requireSession(token);
    const facility = scope(session, await db.facilities.get(facilityId), 'D13', 'clinical');
    if (
      !body ||
      typeof body !== 'object' ||
      !('encounterId' in body) ||
      typeof body.encounterId !== 'string'
    )
      throw new ApiError(422, 'Select an encounter to record health history.');
    const { encounter, visit } = await assignedEncounter(facility, session, body.encounterId);
    if (encounter.signedAt || visit.status !== 'In consultation')
      throw new ApiError(409, 'Health history is locked after the visit is signed.');
    const occurredAt = Date.now();
    let id: string;
    if (action === 'POST') {
      const option =
        'code' in body ? healthHistoryOptions.find(({ code }) => code === body.code) : undefined;
      if (!option) throw new ApiError(422, 'Choose a synthetic health history entry.');
      const entries = await visibleHistory(facility, encounter.patientId, encounter.id);
      if (entries.some((entry) => entry.label === option.label && entry.state !== 'Withdrawn'))
        throw new ApiError(409, 'This item is already in the health history.');
      id = crypto.randomUUID();
      await db.healthHistory.add({
        id,
        facilityId,
        patientId: encounter.patientId,
        encounterId: encounter.id,
        code: option.code,
        recordedAt: occurredAt,
      });
    } else {
      const row =
        'entryId' in body && typeof body.entryId === 'string'
          ? await db.healthHistory.get(body.entryId)
          : undefined;
      if (
        !row ||
        row.facilityId !== facilityId ||
        row.patientId !== encounter.patientId ||
        row.encounterId !== encounter.id
      )
        throw new ApiError(404, 'This history entry is unavailable.');
      if (row.withdrawnAt !== undefined)
        throw new ApiError(409, 'This draft entry has already been withdrawn.');
      id = row.id;
      await db.healthHistory.update(id, { withdrawnAt: occurredAt });
    }
    const event = {
      type:
        action === 'POST'
          ? ('HealthHistoryRecorded' as const)
          : ('HealthHistoryWithdrawn' as const),
      facilityId,
      actor: session.account,
      entityId: id,
      occurredAt,
    };
    await db.events.add({ ...event, id: crypto.randomUUID() });
    return { id, event };
  });
}
