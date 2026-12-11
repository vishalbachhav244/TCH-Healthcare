import { referralUrgencies, type Referral, type TriageList, type VisitExtras } from '../domain/opd';
import { dayInIndia, specialties, type Facility, type Session } from '../domain/operations';
import { ApiError } from './access';
import { assignedEncounter } from './continuity';
import { db } from './database';

function text(payload: Record<string, unknown>, key: string, max: number, label?: string) {
  const value = payload[key];
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (trimmed.length > max)
    throw new ApiError(422, `${label ?? key} must be ${max} characters or fewer.`);
  if (label && !trimmed) throw new ApiError(422, 'Enter ' + label.toLowerCase() + '.');
  return trimmed;
}

const list = (value: string) =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 8);

export async function triageList(facility: Facility): Promise<TriageList> {
  const appointments = await db.appointments
    .where('[facilityId+day]')
    .equals([facility.id, dayInIndia()])
    .filter((row) => row.status === 'Checked in')
    .toArray();
  const ids = appointments.map((row) => row.id);
  const [tickets, patients, doctors, briefs] = await Promise.all([
    db.tickets.where('appointmentId').anyOf(ids).toArray(),
    db.patients.bulkGet(appointments.map((row) => row.patientId)),
    db.practitioners.bulkGet(appointments.map((row) => row.practitionerId)),
    db.visitBriefs.bulkGet(ids),
  ]);
  const rows = appointments.map((row, i) => {
    const ticket = tickets.find((item) => item.appointmentId === row.id);
    return {
      appointmentId: row.id,
      token: ticket?.number ?? 0,
      patient: patients[i]?.name ?? row.patientId,
      patientId: row.patientId,
      age: patients[i]?.age ?? 0,
      clinician: doctors[i]?.name ?? '',
      arrivedAt: ticket?.arrivedAt ?? 0,
      brief: briefs[i] ?? null,
    };
  });
  return { rows: rows.sort((a, b) => a.token - b.token) };
}

const vitalRanges = {
  temperature: [34, 43, 'Temperature in °C'],
  pulse: [30, 220, 'Pulse'],
  systolic: [60, 260, 'Systolic pressure'],
  diastolic: [30, 160, 'Diastolic pressure'],
  oxygen: [60, 100, 'Oxygen saturation'],
  weight: [2, 250, 'Weight in kg'],
} as const;

export async function recordTriage(
  facility: Facility,
  session: Session,
  payload: Record<string, unknown>,
) {
  const appointment = await db.appointments.get(text(payload, 'appointmentId', 100));
  if (appointment?.facilityId !== facility.id) throw new ApiError(404, 'Visit not found.');
  if (appointment.day !== dayInIndia() || appointment.status !== 'Checked in')
    throw new ApiError(409, 'This patient is no longer waiting for assessment.');
  const vitals = Object.fromEntries(
    Object.entries(vitalRanges).map(([key, [min, max, label]]) => {
      const value = Number(text(payload, key, 8, label));
      if (!Number.isFinite(value) || value < min || value > max)
        throw new ApiError(422, `${label} must be between ${min} and ${max}.`);
      return [key, value];
    }),
  ) as Record<keyof typeof vitalRanges, number>;
  if (vitals.systolic <= vitals.diastolic)
    throw new ApiError(422, 'Systolic pressure must be above diastolic.');
  await db.visitBriefs.put({
    appointmentId: appointment.id,
    reason: text(payload, 'reason', 80, 'Reason for visit'),
    since: text(payload, 'since', 40) || 'Not stated',
    symptoms: list(text(payload, 'symptoms', 200)),
    nurseNote: text(payload, 'note', 300),
    reportedMedicines: list(text(payload, 'medicines', 200)),
    vitals,
    takenBy: session.name,
    takenAt: Date.now(),
  });
  return appointment.id;
}

export async function visitExtras(
  facility: Facility,
  session: Session,
  encounterId: string,
): Promise<VisitExtras> {
  const { encounter } = await assignedEncounter(facility, session, encounterId);
  const [addenda, referrals] = await Promise.all([
    db.addenda.where('encounterId').equals(encounter.id).sortBy('createdAt'),
    db.referrals.where('encounterId').equals(encounter.id).sortBy('createdAt'),
  ]);
  return { signed: encounter.signedAt !== undefined, addenda, referrals };
}

export async function addAddendum(
  facility: Facility,
  session: Session,
  payload: Record<string, unknown>,
) {
  const { encounter } = await assignedEncounter(
    facility,
    session,
    text(payload, 'encounterId', 100),
  );
  if (encounter.signedAt === undefined)
    throw new ApiError(409, 'Edit the chart instead. Addenda are for signed consultations.');
  const id = crypto.randomUUID();
  await db.addenda.add({
    id,
    facilityId: facility.id,
    encounterId: encounter.id,
    author: session.name,
    text: text(payload, 'text', 500, 'The addendum'),
    createdAt: Date.now(),
  });
  return id;
}

export async function refer(
  facility: Facility,
  session: Session,
  payload: Record<string, unknown>,
) {
  const { encounter } = await assignedEncounter(
    facility,
    session,
    text(payload, 'encounterId', 100),
  );
  const specialty = specialties.find((item) => item === payload['specialty']);
  const urgency = referralUrgencies.find((item) => item === payload['urgency']);
  if (!specialty || !urgency) throw new ApiError(422, 'Choose a department and urgency.');
  const reason = text(payload, 'reason', 200, 'The reason for referral');
  const existing = await db.referrals.where('encounterId').equals(encounter.id).toArray();
  if (existing.some((row) => row.specialty === specialty && row.status === 'Open'))
    throw new ApiError(409, 'A referral to this department is already open.');
  const patient = await db.patients.get(encounter.patientId);
  const id = crypto.randomUUID();
  await db.referrals.add({
    id,
    facilityId: facility.id,
    encounterId: encounter.id,
    patientId: encounter.patientId,
    patient: patient?.name ?? encounter.patientId,
    fromDoctor: session.name,
    specialty,
    urgency,
    reason,
    createdAt: Date.now(),
    status: 'Open',
  });
  return id;
}

export async function openReferrals(facility: Facility): Promise<Referral[]> {
  const rows = await db.referrals.where('facilityId').equals(facility.id).sortBy('createdAt');
  return rows.filter((row) => row.status === 'Open');
}

export async function bookReferral(facility: Facility, id: string) {
  const referral = await db.referrals.get(id);
  if (referral?.facilityId !== facility.id) throw new ApiError(404, 'Referral not found.');
  if (referral.status !== 'Open') throw new ApiError(409, 'This referral is already booked.');
  await db.referrals.update(id, { status: 'Booked' });
}
