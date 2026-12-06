import type { TimelineEvent } from '../domain/timeline';
import { ApiError, patientSubject, requireSession, scope } from './access';
import { assignedEncounter, followUpsForPatient, signedHistory } from './continuity';
import { db } from './database';
import { patientDischargeSummaries } from './discharge';
import { visibleHistory } from './health-history';
import { describeDocument } from './patient-documents';
import { patientMedications } from './pharmacy';
import { releasedImaging } from './radiology';

export async function timeline(
  token: string,
  facilityId: string,
  encounterId?: string,
): Promise<TimelineEvent[]> {
  const session = await requireSession(token);
  const facility = scope(session, await db.facilities.get(facilityId), encounterId ? 'D13' : 'D12');
  const encounter = encounterId
    ? (await assignedEncounter(facility, session, encounterId)).encounter
    : undefined;
  const patientId = encounter?.patientId ?? patientSubject(session);
  if ((await db.patients.get(patientId))?.tenantId !== facility.tenantId)
    throw new ApiError(404, 'Patient profile unavailable.');
  const [visits, history, labs, imaging, medications, discharges, documents, followUps] =
    await Promise.all([
      signedHistory(facility, patientId, Number.POSITIVE_INFINITY),
      visibleHistory(facility, patientId),
      db.labOrders
        .where('patientId')
        .equals(patientId)
        .filter((row) => row.facilityId === facilityId && row.status === 'Published')
        .toArray(),
      releasedImaging(facility, patientId),
      patientMedications(facility, patientId),
      patientDischargeSummaries(facility, patientId),
      db.patientDocuments
        .where('[facilityId+patientId]')
        .equals([facilityId, patientId])
        .filter(
          (row) => row.status === 'Available' && (!encounter || row.origin === 'Facility release'),
        )
        .toArray(),
      followUpsForPatient(facility, patientId),
    ]);
  const labEncounters = await db.encounters.bulkGet(labs.map((row) => row.encounterId));
  type ScopedEvent = Omit<TimelineEvent, 'facility'>;
  const events: ScopedEvent[] = [
    ...visits.map(
      (row): ScopedEvent => ({
        id: row.id,
        at: row.signedAt,
        category: 'Consultations',
        title: 'Outpatient consultation',
        specialty: row.clinician.specialty,
        clinician: row.clinician.name,
        detail: encounter ? row.observation : undefined,
        source: 'Signed clinical record',
      }),
    ),
    ...history.map(
      (row): ScopedEvent => ({
        id: row.id,
        at: row.recordedAt,
        category: 'Conditions',
        title: row.label,
        detail: row.category,
        source: 'Signed clinical record',
      }),
    ),
    ...labs
      .filter(
        (row, index) =>
          labEncounters[index]?.patientId === patientId &&
          labEncounters[index]?.facilityId === row.facilityId,
      )
      .map(
        (row): ScopedEvent => ({
          id: row.id,
          at: row.changedAt,
          category: 'Laboratory',
          title: row.test,
          detail: row.finding,
          source: 'Released by facility',
        }),
      ),
    ...imaging.map(
      (row): ScopedEvent => ({
        id: row.id,
        at: row.publishedAt,
        category: 'Imaging',
        title: row.study,
        detail: row.note,
        source: 'Released by facility',
      }),
    ),
    ...medications.map(
      (row): ScopedEvent => ({
        id: row.id,
        at: row.dispensedAt ?? row.signedAt,
        category: 'Medications',
        title: row.medication,
        detail: row.dispensedQuantity
          ? `Dispensed ${row.dispensedQuantity} of ${row.quantity} units`
          : `Prescribed quantity ${row.quantity}`,
        source: 'Signed clinical record',
      }),
    ),
    ...discharges.map(
      (row): ScopedEvent => ({
        id: row.admissionId,
        at: row.releasedAt,
        category: 'Discharges',
        title: 'Discharge summary',
        detail: row.ward,
        source: 'Released by facility',
      }),
    ),
    ...documents.map(describeDocument).map(
      (row): ScopedEvent => ({
        id: row.id,
        at: row.addedAt,
        category: 'Documents',
        title: row.title,
        clinician: row.clinician,
        source: row.origin === 'Patient upload' ? row.origin : 'Released by facility',
      }),
    ),
    ...followUps
      .filter((row) => row.status !== 'Withdrawn')
      .map(
        (row): ScopedEvent => ({
          id: row.id,
          at: Date.parse(row.startsOn + 'T00:00:00+05:30'),
          category: 'Follow-ups',
          title: row.purpose,
          detail: row.status,
          clinician: row.clinician.name,
          specialty: row.clinician.specialty,
          source: 'Facility care record',
        }),
      ),
  ];
  return events
    .sort((a, b) => b.at - a.at || a.id.localeCompare(b.id))
    .map((event) => ({ ...event, facility: facility.name }));
}
