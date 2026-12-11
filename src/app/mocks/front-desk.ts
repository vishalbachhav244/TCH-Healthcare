import { dayInIndia, shiftDay, type Facility, type Patient } from '../domain/operations';
import { missedOutcomes, type FrontDesk } from '../domain/front-desk';
import { db } from './database';
import { ApiError } from './access';
import { openReferrals } from './opd';

const clock = () =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
  }).format(Date.now());

async function today(facility: Facility) {
  const appointments = await db.appointments
    .where('[facilityId+day]')
    .equals([facility.id, dayInIndia()])
    .toArray();
  const tickets = await db.tickets
    .where('appointmentId')
    .anyOf(appointments.map((row) => row.id))
    .toArray();
  return { appointments, tickets };
}

async function blockedDoctors(facility: Facility) {
  const time = clock();
  const blocks = await db.scheduleExceptions
    .filter(
      (row) =>
        row.facilityId === facility.id &&
        row.day === dayInIndia() &&
        row.releasedAt === undefined &&
        time >= row.start &&
        time < row.end,
    )
    .toArray();
  return new Set(blocks.map((row) => row.practitionerId));
}

async function missedVisits(facility: Facility): Promise<FrontDesk['missed']> {
  const today = dayInIndia();
  const rows = await db.appointments
    .where('[facilityId+day]')
    .between([facility.id, shiftDay(today, -7)], [facility.id, today], true, false)
    .filter((row) => row.status === 'No show' && !row.missedFollowUp)
    .toArray();
  const [patients, doctors] = await Promise.all([
    db.patients.bulkGet(rows.map((row) => row.patientId)),
    db.practitioners.bulkGet(rows.map((row) => row.practitionerId)),
  ]);
  return rows
    .map((row, i) => ({
      appointmentId: row.id,
      day: row.day,
      time: row.time,
      patient: patients[i]?.name ?? row.patientId,
      patientId: row.patientId,
      clinician: doctors[i]?.name ?? '',
    }))
    .sort((a, b) => b.day.localeCompare(a.day) || a.time.localeCompare(b.time));
}

export async function followUpMissed(
  facility: Facility,
  by: string,
  payload: Record<string, unknown>,
) {
  const appointment = await db.appointments.get(text(payload, 'appointmentId'));
  if (appointment?.facilityId !== facility.id) throw new ApiError(404, 'Appointment not found.');
  if (appointment.status !== 'No show' || appointment.missedFollowUp)
    throw new ApiError(409, 'This missed appointment has already been handled.');
  const outcome = missedOutcomes.find((item) => item === payload['outcome']);
  if (!outcome) throw new ApiError(422, 'Choose what happened.');
  await db.appointments.update(appointment.id, {
    missedFollowUp: { at: Date.now(), by, outcome },
  });
  return appointment.id;
}

export async function frontDesk(facility: Facility): Promise<FrontDesk> {
  const [{ appointments, tickets }, team, blocked] = await Promise.all([
    today(facility),
    db.practitioners.where('facilityId').equals(facility.id).toArray(),
    blockedDoctors(facility),
  ]);
  const booked = appointments.filter((row) => row.status === 'Booked');
  const patients = await db.patients.bulkGet(booked.map((row) => row.patientId));
  const ticketOf = new Map(tickets.map((ticket) => [ticket.appointmentId, ticket]));
  const count = (status: string) => appointments.filter((row) => row.status === status).length;
  const arrivals = booked
    .map((row, i) => {
      const doctor = team.find((item) => item.id === row.practitionerId);
      return {
        appointmentId: row.id,
        time: row.time,
        patientId: row.patientId,
        patient: patients[i]?.name ?? row.patientId,
        age: patients[i]?.age ?? 0,
        clinician: doctor?.name ?? '',
        specialty: doctor?.specialty ?? '',
      };
    })
    .sort((a, b) => a.time.localeCompare(b.time) || a.patient.localeCompare(b.patient));
  const doctors = team
    .map((doctor) => {
      const own = appointments.filter((row) => row.practitionerId === doctor.id);
      const current = own
        .map((row) => ticketOf.get(row.id))
        .find(
          (ticket) => ticket && (ticket.status === 'Called' || ticket.status === 'In consultation'),
        );
      return {
        id: doctor.id,
        name: doctor.name,
        specialty: doctor.specialty,
        serving: current?.number ?? null,
        waiting: own.filter((row) => ticketOf.get(row.id)?.status === 'Waiting').length,
        done: own.filter((row) => row.status === 'Completed').length,
        onLeave: blocked.has(doctor.id),
      };
    })
    .sort((a, b) => a.waiting - b.waiting || a.name.localeCompare(b.name));
  return {
    totals: {
      arriving: booked.length,
      waiting: count('Checked in'),
      consulting: count('In consultation'),
      completed: count('Completed'),
    },
    arrivals,
    doctors,
    referrals: await openReferrals(facility),
    missed: await missedVisits(facility),
  };
}

async function issueToken(facility: Facility, appointmentId: string) {
  const { tickets } = await today(facility);
  const number = tickets.reduce((largest, ticket) => Math.max(largest, ticket.number), 0) + 1;
  await db.tickets.add({
    id: crypto.randomUUID(),
    appointmentId,
    facilityId: facility.id,
    number,
    arrivedAt: Date.now(),
    status: 'Waiting',
  });
  return number;
}

function text(payload: Record<string, unknown>, key: string, max = 100) {
  const value = payload[key];
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

/** Arrival confirmed at the desk, after the receptionist has checked who is there. */
export async function deskArrival(facility: Facility, payload: Record<string, unknown>) {
  const appointment = await db.appointments.get(text(payload, 'appointmentId'));
  if (appointment?.facilityId !== facility.id) throw new ApiError(404, 'Appointment not found.');
  if (appointment.day !== dayInIndia() || appointment.status !== 'Booked')
    throw new ApiError(409, 'The appointment has already been checked in or closed.');
  const number = await issueToken(facility, appointment.id);
  await db.appointments.update(appointment.id, { status: 'Checked in' });
  return { appointmentId: appointment.id, number };
}

async function newPatient(facility: Facility, payload: Record<string, unknown>) {
  const name = text(payload, 'name', 80).replace(/\s+/g, ' ');
  const age = Number(text(payload, 'age'));
  const mobile = text(payload, 'mobile').replace(/\s/g, '');
  if (name.length < 3) throw new ApiError(422, 'Enter the patient’s full name.');
  if (!Number.isInteger(age) || age < 0 || age > 120)
    throw new ApiError(422, 'Enter an age between 0 and 120.');
  if (!/^[6-9]\d{9}$/.test(mobile)) throw new ApiError(422, 'Enter a 10-digit mobile number.');
  const tenant = await db.patients.filter((row) => row.tenantId === facility.tenantId).toArray();
  const same = tenant.find(
    (row) => row.name.toLowerCase() === name.toLowerCase() || row.mobile === mobile,
  );
  if (same && text(payload, 'confirmNew') !== 'yes')
    throw new ApiError(
      409,
      `Possible duplicate: ${same.name}, ${same.age} years, ${same.id}. Search for this patient, or confirm this is a different person.`,
    );
  const prefix = `TC-${facility.tenantId.toUpperCase()}-`;
  const issued = tenant.filter((row) => Number(row.id.slice(prefix.length)) >= 20_001).length;
  const words = name.split(' ');
  const patient: Patient = {
    id: prefix + (20_001 + issued),
    tenantId: facility.tenantId,
    name,
    initials: (words[0][0] + (words.length > 1 ? words.at(-1)![0] : '')).toUpperCase(),
    age,
    mobile,
  };
  await db.patients.add(patient);
  return patient;
}

/** Registers if needed, books the visit for now and puts the patient in the queue. */
export async function walkIn(facility: Facility, payload: Record<string, unknown>) {
  const doctor = await db.practitioners.get(text(payload, 'practitionerId'));
  if (doctor?.facilityId !== facility.id) throw new ApiError(422, 'Choose a doctor.');
  if ((await blockedDoctors(facility)).has(doctor.id))
    throw new ApiError(409, `${doctor.name} is not available right now. Choose another doctor.`);
  const reason = text(payload, 'reason', 80);
  const patientId = text(payload, 'patientId');
  const patient = patientId
    ? await db.patients.get(patientId)
    : await newPatient(facility, payload);
  if (patient?.tenantId !== facility.tenantId)
    throw new ApiError(404, 'Patient is unavailable at this facility.');
  const { appointments } = await today(facility);
  if (
    appointments.some(
      (row) =>
        row.patientId === patient.id &&
        row.practitionerId === doctor.id &&
        !['Completed', 'Cancelled', 'No show'].includes(row.status),
    )
  )
    throw new ApiError(409, 'This patient already has an open visit with this doctor today.');
  const id = crypto.randomUUID();
  await db.appointments.add({
    id,
    facilityId: facility.id,
    patientId: patient.id,
    practitionerId: doctor.id,
    day: dayInIndia(),
    time: clock(),
    channel: 'Walk-in',
    status: 'Checked in',
    ...(reason ? { reason } : {}),
  });
  const number = await issueToken(facility, id);
  return { appointmentId: id, number, isNew: !patientId, patientId: patient.id };
}
