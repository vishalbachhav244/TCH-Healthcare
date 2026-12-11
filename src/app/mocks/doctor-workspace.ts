import type { DoctorInbox, DoctorPatient, DoctorSchedule } from '../domain/doctor-workspace';
import { dayInIndia, shiftDay, type Facility, type Session } from '../domain/operations';
import { products } from '../domain/pharmacy';
import { ApiError } from './access';
import { db } from './database';
import { visibleHistory } from './health-history';
import { appointmentRows, checkedDay } from './queries';

const gone = ['Cancelled', 'No show'];

function clinician(facility: Facility, session: Session) {
  const id = session.facilityAccess[facility.id]?.practitionerId;
  if (!id) throw new ApiError(403, 'No clinician profile is linked to this account.');
  return id;
}

async function ownAppointments(facility: Facility, practitionerId: string) {
  const rows = await db.appointments
    .where('facilityId')
    .equals(facility.id)
    .filter((row) => row.practitionerId === practitionerId)
    .toArray();
  return rows.filter((row) => !gone.includes(row.status));
}

/** Only patients this clinician has an appointment with. */
export async function doctorPatients(
  facility: Facility,
  session: Session,
): Promise<DoctorPatient[]> {
  const today = dayInIndia();
  const rows = await appointmentRows(
    facility,
    await ownAppointments(facility, clinician(facility, session)),
  );
  const byPatient = new Map<string, typeof rows>();
  for (const row of rows) {
    const list = byPatient.get(row.patient.id);
    if (list) list.push(row);
    else byPatient.set(row.patient.id, [row]);
  }
  const patients = await Promise.all(
    [...byPatient.values()].map(async (visits): Promise<DoctorPatient> => {
      visits.sort((a, b) => b.appointment.day.localeCompare(a.appointment.day));
      const patient = visits[0].patient;
      const current = visits.find((row) => row.appointment.day === today);
      const upcoming = visits.filter((row) => row.appointment.day > today).at(-1);
      const [history, brief] = await Promise.all([
        visibleHistory(facility, patient.id),
        current ? db.visitBriefs.get(current.appointment.id) : undefined,
      ]);
      const labels = (category: string) =>
        history
          .filter((entry) => entry.category === category && entry.state === 'Released')
          .map((entry) => entry.label);
      return {
        id: patient.id,
        name: patient.name,
        initials: patient.initials,
        age: patient.age,
        encounterId: visits.find((row) => row.encounter)?.encounter?.id ?? null,
        lastSeen:
          visits.find((row) => row.appointment.status === 'Completed')?.appointment.day ?? null,
        today: current?.appointment.status ?? null,
        nextVisit: upcoming?.appointment.day ?? null,
        reason: brief?.reason ?? current?.appointment.reason ?? null,
        allergies: labels('Allergies'),
        conditions: labels('Conditions'),
      };
    }),
  );
  return patients.sort(
    (a, b) => Number(!!b.today) - Number(!!a.today) || a.name.localeCompare(b.name),
  );
}

export async function doctorSchedule(
  facility: Facility,
  session: Session,
  requested: string | null,
): Promise<DoctorSchedule> {
  const day = checkedDay(requested);
  const practitionerId = clinician(facility, session);
  const appointments = await ownAppointments(facility, practitionerId);
  const today = dayInIndia();
  const days = Array.from({ length: 31 }, (_, i) => {
    const date = shiftDay(today, i - 15);
    return { day: date, total: appointments.filter((row) => row.day === date).length };
  });
  const rows = await appointmentRows(
    facility,
    appointments.filter((row) => row.day === day),
  );
  const ids = new Set(rows.map((row) => row.patient.id));
  const encounters = await db.encounters
    .where('facilityId')
    .equals(facility.id)
    .filter((row) => ids.has(row.patientId) && row.practitionerId === practitionerId)
    .toArray();
  encounters.sort((a, b) => a.startedAt - b.startedAt);
  const latest = new Map(encounters.map((row) => [row.patientId, row.id]));
  const [briefs, charts] = await Promise.all([
    db.visitBriefs.bulkGet(rows.map((row) => row.appointment.id)),
    db.outpatientCharts.bulkGet(rows.map((row) => row.encounter?.id ?? '')),
  ]);
  const visits = rows
    .map((row, i) => {
      const chart = charts[i];
      const { systolic, diastolic, pulse, temperature } = chart?.vitals ?? {};
      return {
        appointmentId: row.appointment.id,
        patientId: row.patient.id,
        encounterId: latest.get(row.patient.id) ?? null,
        time: row.appointment.time,
        patient: row.patient.name,
        age: row.patient.age,
        status: row.appointment.status,
        channel: row.appointment.channel,
        reason: briefs[i]?.reason ?? row.appointment.reason ?? null,
        note: chart
          ? {
              assessment: chart.notes.assessment,
              plan: chart.notes.plan,
              vitals: [
                systolic && `BP ${systolic}/${diastolic} mmHg`,
                pulse && `pulse ${pulse}`,
                temperature && `${temperature} °C`,
              ]
                .filter(Boolean)
                .join(', '),
            }
          : null,
      };
    })
    .sort((a, b) => a.time.localeCompare(b.time));
  return { day, days, visits };
}

export async function doctorInbox(facility: Facility, session: Session): Promise<DoctorInbox> {
  const practitionerId = clinician(facility, session);
  const encounters = await db.encounters
    .where('facilityId')
    .equals(facility.id)
    .filter((row) => row.practitionerId === practitionerId)
    .toArray();
  const byId = new Map(encounters.map((row) => [row.id, row]));
  const [orders, prescriptions, followUps, reviews] = await Promise.all([
    db.labOrders
      .where('facilityId')
      .equals(facility.id)
      .filter(
        (row) =>
          byId.has(row.encounterId) && (row.status === 'Authorised' || row.status === 'Published'),
      )
      .toArray(),
    db.prescriptions
      .where('facilityId')
      .equals(facility.id)
      .filter((row) => byId.has(row.encounterId) && row.status === 'Draft')
      .toArray(),
    db.followUps
      .filter((row) => row.facilityId === facility.id && row.practitionerId === practitionerId)
      .toArray(),
    db.resultReviews.toArray(),
  ]);
  const unsigned = encounters.filter((row) => !row.signedAt);
  const people = await db.patients.bulkGet(
    [...orders, ...followUps, ...prescriptions, ...unsigned].map((row) => row.patientId),
  );
  const names = new Map(people.flatMap((row) => (row ? [[row.id, row.name] as const] : [])));
  const name = (id: string) => names.get(id) ?? 'Patient';
  const reviewed = new Map(reviews.map((row) => [row.id, row.reviewedAt]));
  const booked = await db.appointments.bulkGet(followUps.map((row) => row.appointmentId ?? ''));
  const today = dayInIndia();
  return {
    results: orders
      .sort((a, b) => b.changedAt - a.changedAt)
      .slice(0, 20)
      .map((row) => ({
        id: row.id,
        patient: name(row.patientId),
        test: row.test,
        finding: row.finding ?? 'Result ready',
        changedAt: row.changedAt,
        reviewedAt: reviewed.get(row.id) ?? null,
        panel: row.panel ?? null,
      })),
    unsigned: unsigned.map((row) => ({
      id: row.id,
      appointmentId: row.appointmentId,
      patient: name(row.patientId),
    })),
    drafts: prescriptions.map((row) => ({
      id: row.id,
      appointmentId: byId.get(row.encounterId)!.appointmentId,
      patient: name(row.patientId),
      medication: products.find((item) => item.id === row.productId)?.name ?? 'Medication',
    })),
    followUps: followUps.flatMap((row, i) => {
      const visit = booked[i];
      if (row.withdrawnAt !== undefined || visit?.status === 'Completed') return [];
      const active = visit && !gone.includes(visit.status);
      return [
        {
          id: row.id,
          patient: name(row.patientId),
          purpose: row.purpose,
          startsOn: row.startsOn,
          endsOn: row.endsOn,
          state: active ? 'Booked' : row.endsOn < today ? 'Overdue' : 'To book',
        } as const,
      ];
    }),
  };
}

export async function reviewResult(facility: Facility, session: Session, id: string) {
  const practitionerId = clinician(facility, session);
  const order = await db.labOrders.get(id);
  const encounter = order && (await db.encounters.get(order.encounterId));
  if (order?.facilityId !== facility.id || encounter?.practitionerId !== practitionerId)
    throw new ApiError(403, 'Only the ordering clinician can review this result.');
  if (order.status !== 'Authorised' && order.status !== 'Published')
    throw new ApiError(409, 'This result is not ready for review.');
  if (await db.resultReviews.get(id)) throw new ApiError(409, 'This result is already reviewed.');
  await db.resultReviews.add({
    id,
    facilityId: facility.id,
    practitionerId,
    reviewedAt: Date.now(),
  });
}
