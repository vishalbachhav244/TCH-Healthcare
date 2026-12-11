import type { ClinicalDay, ClinicalTask, PatientGlance } from '../domain/clinical-day';
import { dayInIndia, type Facility, type Session } from '../domain/operations';
import { outpatientVitalFields } from '../domain/outpatient-chart';
import { ApiError } from './access';
import { assignedEncounter, signedHistory } from './continuity';
import { db } from './database';
import { visibleHistory } from './health-history';
import { patientMedications } from './pharmacy';
import { appointmentRows } from './queries';

const order = ['In consultation', 'Called', 'Waiting', 'Skipped'];
const recentResult = 3 * 24 * 60 * 60_000;

export async function clinicalDay(facility: Facility, session: Session): Promise<ClinicalDay> {
  const practitionerId = session.facilityAccess[facility.id]?.practitionerId;
  if (!practitionerId) throw new ApiError(403, 'No clinician profile is linked to this account.');
  const today = (
    await db.appointments
      .where('[facilityId+day]')
      .equals([facility.id, dayInIndia()])
      .filter((row) => row.practitionerId === practitionerId)
      .toArray()
  ).filter((row) => row.status !== 'Cancelled' && row.status !== 'No show');
  const queue = (await appointmentRows(facility, today))
    .filter((row) => row.ticket && order.includes(row.ticket.status))
    .sort(
      (a, b) =>
        order.indexOf(a.ticket!.status) - order.indexOf(b.ticket!.status) ||
        a.ticket!.number - b.ticket!.number,
    );

  const encounters = await db.encounters
    .where('facilityId')
    .equals(facility.id)
    .filter((row) => row.practitionerId === practitionerId)
    .toArray();
  const byEncounter = new Map(encounters.map((row) => [row.id, row]));
  const [results, drafts] = await Promise.all([
    db.labOrders
      .where('facilityId')
      .equals(facility.id)
      .filter(
        (row) =>
          byEncounter.has(row.encounterId) &&
          (row.status === 'Authorised' || row.status === 'Published') &&
          Date.now() - row.changedAt < recentResult,
      )
      .toArray(),
    db.prescriptions
      .where('facilityId')
      .equals(facility.id)
      .filter((row) => byEncounter.has(row.encounterId) && row.status === 'Draft')
      .toArray(),
  ]);
  const pending: { id: string; kind: ClinicalTask['kind']; detail: string; encounterId: string }[] =
    [
      ...results
        .sort((a, b) => b.changedAt - a.changedAt)
        .map((row) => ({
          id: row.id,
          kind: 'Result ready' as const,
          detail: row.test,
          encounterId: row.encounterId,
        })),
      ...drafts.map((row) => ({
        id: row.id,
        kind: 'Prescription to sign' as const,
        detail: 'Draft prescription',
        encounterId: row.encounterId,
      })),
      ...encounters
        .filter((row) => !row.signedAt)
        .map((row) => ({
          id: row.id,
          kind: 'Unsigned consultation' as const,
          detail: 'Sign to complete the visit',
          encounterId: row.id,
        })),
    ].slice(0, 6);
  const visits = await db.appointments.bulkGet(
    pending.map((item) => byEncounter.get(item.encounterId)!.appointmentId),
  );
  const rows = await appointmentRows(
    facility,
    visits.flatMap((visit) => (visit ? [visit] : [])),
  );
  const rowByAppointment = new Map(rows.map((row) => [row.appointment.id, row]));
  const tasks = pending.flatMap(({ encounterId, ...item }) => {
    const row = rowByAppointment.get(byEncounter.get(encounterId)!.appointmentId);
    return row ? [{ ...item, row }] : [];
  });
  return { queue, tasks };
}

export async function patientGlance(
  facility: Facility,
  session: Session,
  encounterId: string,
): Promise<PatientGlance> {
  const { encounter } = await assignedEncounter(facility, session, encounterId);
  const [history, medications, visits, charts] = await Promise.all([
    visibleHistory(facility, encounter.patientId, encounterId),
    patientMedications(facility, encounter.patientId),
    signedHistory(facility, encounter.patientId, 1, encounterId),
    db.outpatientCharts.get(encounterId),
  ]);
  const labels = (category: string) =>
    history
      .filter((entry) => entry.category === category && entry.state !== 'Withdrawn')
      .map((entry) => entry.label);
  return {
    allergies: labels('Allergies'),
    conditions: labels('Conditions'),
    medications: medications.slice(0, 5).map((row) => row.medication),
    vitals: outpatientVitalFields.flatMap((field) => {
      const value = charts?.vitals[field.key];
      return value === undefined ? [] : [{ label: field.label, value: `${value} ${field.unit}` }];
    }),
    lastVisit: visits[0] ? { day: visits[0].signedAt, note: visits[0].observation ?? '' } : null,
  };
}
