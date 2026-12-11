import {
  backgroundKinds,
  type PatientRecordView,
  type RecordEvent,
} from '../domain/patient-record';
import { products } from '../domain/pharmacy';
import type { Facility, Session } from '../domain/operations';
import { ApiError } from './access';
import { assignedEncounter, signedHistory } from './continuity';
import { db } from './database';
import { visibleHistory } from './health-history';

/** Everything this facility holds about one of the clinician's own patients, newest first. */
export async function patientRecord(
  facility: Facility,
  session: Session,
  encounterId: string,
): Promise<PatientRecordView> {
  const { encounter } = await assignedEncounter(facility, session, encounterId);
  const own = <T extends { facilityId: string; patientId: string }>(row: T) =>
    row.facilityId === facility.id && row.patientId === encounter.patientId;
  const [background, visits, history, labs, prescriptions, referrals] = await Promise.all([
    db.backgroundRecords.where('patientId').equals(encounter.patientId).filter(own).sortBy('at'),
    signedHistory(facility, encounter.patientId, Infinity),
    visibleHistory(facility, encounter.patientId, encounterId),
    db.labOrders.where('facilityId').equals(facility.id).filter(own).toArray(),
    db.prescriptions.where('facilityId').equals(facility.id).filter(own).toArray(),
    db.referrals.where('facilityId').equals(facility.id).filter(own).toArray(),
  ]);
  const charts = await db.outpatientCharts.bulkGet(visits.map((visit) => visit.id));
  const timeline: RecordEvent[] = [
    ...visits.map((visit, i) => ({
      id: visit.id,
      at: visit.signedAt,
      category: 'Visit' as const,
      title: charts[i]?.notes.chiefConcern || 'Consultation',
      detail: charts[i]?.notes.assessment || visit.observation || '',
    })),
    ...history
      .filter((entry) => entry.state !== 'Withdrawn')
      .map((entry) => ({
        id: entry.id,
        at: entry.recordedAt,
        category: 'Condition' as const,
        title: entry.label,
        detail: entry.category,
      })),
    ...labs
      .filter((order) => order.status === 'Published')
      .map((order) => ({
        id: order.id,
        at: order.changedAt,
        category: 'Laboratory' as const,
        title: order.test,
        detail: order.finding ?? '',
      })),
    ...prescriptions
      .filter((row) => row.signedAt)
      .map((row) => ({
        id: row.id,
        at: row.signedAt!,
        category: 'Medicine' as const,
        title: products.find((item) => item.id === row.productId)?.name ?? row.productId,
        detail: `${row.quantity} prescribed · ${row.status}`,
      })),
    ...referrals.map((row) => ({
      id: row.id,
      at: row.createdAt,
      category: 'Referral' as const,
      title: row.specialty,
      detail: row.reason,
    })),
    ...background
      .filter((row) => row.kind === 'Immunization')
      .map((row) => ({
        id: row.id,
        at: row.at,
        category: 'Immunization' as const,
        title: row.title,
        detail: row.detail,
      })),
  ];
  return {
    family: background.filter((row) => row.kind === 'Family history'),
    immunizations: background.filter((row) => row.kind === 'Immunization'),
    timeline: timeline.sort((a, b) => b.at - a.at),
  };
}

export async function addBackground(
  facility: Facility,
  session: Session,
  payload: Record<string, unknown>,
) {
  const text = (key: string) =>
    typeof payload[key] === 'string' ? (payload[key] as string).trim() : '';
  const { encounter } = await assignedEncounter(facility, session, text('encounterId'));
  const kind = backgroundKinds.find((item) => item === payload['kind']);
  const title = text('title');
  const detail = text('detail');
  if (!kind || !title || title.length > 80 || detail.length > 120)
    throw new ApiError(422, 'Choose a type and enter what to record.');
  const existing = await db.backgroundRecords
    .where('patientId')
    .equals(encounter.patientId)
    .toArray();
  if (
    existing.some(
      (row) =>
        row.facilityId === facility.id &&
        row.kind === kind &&
        row.title.toLowerCase() === title.toLowerCase() &&
        row.detail.toLowerCase() === detail.toLowerCase(),
    )
  )
    throw new ApiError(409, 'This is already on the record.');
  const id = crypto.randomUUID();
  await db.backgroundRecords.add({
    id,
    facilityId: facility.id,
    patientId: encounter.patientId,
    kind,
    title,
    detail,
    at: Date.now(),
    recordedBy: session.name,
  });
  return id;
}
