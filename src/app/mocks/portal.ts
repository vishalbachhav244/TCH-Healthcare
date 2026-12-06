import { dayInIndia, type Facility, type Session } from '../domain/operations';
import type { PatientPortal, PortalPaymentAttempt, PortalPaymentReceipt } from '../domain/portal';
import { ApiError, patientSubject } from './access';
import { db } from './database';
import { followUpsForPatient } from './continuity';
import { patientDischargeSummaries } from './discharge';
import { releasedImaging } from './radiology';
import { patientMedications } from './pharmacy';
import { invoiceBalances } from './invoice-balances';

export async function portal(facility: Facility, session: Session): Promise<PatientPortal> {
  const patientId = patientSubject(session);
  const [
    patient,
    appointments,
    clinicians,
    records,
    invoices,
    followUps,
    dischargeSummaries,
    imagingReports,
    medications,
  ] = await Promise.all([
    db.patients.get(patientId),
    db.appointments
      .where('facilityId')
      .equals(facility.id)
      .filter((row) => row.patientId === patientId)
      .toArray(),
    db.practitioners.where('facilityId').equals(facility.id).toArray(),
    db.labOrders
      .where('patientId')
      .equals(patientId)
      .filter((row) => row.facilityId === facility.id && row.status === 'Published')
      .toArray(),
    db.invoices
      .where('facilityId')
      .equals(facility.id)
      .filter((row) => row.patientId === patientId)
      .toArray(),
    followUpsForPatient(facility, patientId),
    patientDischargeSummaries(facility, patientId),
    releasedImaging(facility, patientId),
    patientMedications(facility, patientId),
  ]);
  if (patient?.tenantId !== facility.tenantId)
    throw new ApiError(404, 'Patient profile unavailable.');
  const [tickets, balances, payments, todayVisits, admission, attempts] = await Promise.all([
    db.tickets
      .where('appointmentId')
      .anyOf(appointments.map((row) => row.id))
      .toArray(),
    invoiceBalances(invoices),
    db.payments
      .where('invoiceId')
      .anyOf(invoices.map((invoice) => invoice.id))
      .filter((payment) => payment.origin === 'Portal simulation')
      .toArray(),
    db.appointments.where('[facilityId+day]').equals([facility.id, dayInIndia()]).toArray(),
    facility.inpatient
      ? db.admissions
          .where('facilityId')
          .equals(facility.id)
          .filter((row) => row.patientId === patientId && row.status === 'Admitted')
          .first()
      : undefined,
    db.portalPaymentAttempts
      .where('invoiceId')
      .anyOf(invoices.map((row) => row.id))
      .toArray(),
  ]);
  const bed = admission?.bedId ? await db.beds.get(admission.bedId) : undefined;
  const waiting = await db.tickets
    .where('appointmentId')
    .anyOf(todayVisits.map(({ id }) => id))
    .filter((ticket) => ticket.facilityId === facility.id && ticket.status === 'Waiting')
    .toArray();
  const todayById = new Map(todayVisits.map((row) => [row.id, row]));
  const ticketById = new Map(
    tickets.filter((row) => row.facilityId === facility.id).map((row) => [row.appointmentId, row]),
  );
  const simulated = new Map<string, PortalPaymentReceipt>();
  const latestAttempt = new Map<string, PortalPaymentAttempt>();
  for (const { invoiceId, id, at, amountMinor, outcome } of attempts.sort((a, b) => a.at - b.at))
    latestAttempt.set(invoiceId, { id, at, amountMinor, outcome });
  for (const { invoiceId, id, day, amountMinor } of payments.sort((a, b) =>
    a.day.localeCompare(b.day),
  ))
    simulated.set(invoiceId, { id, day, amountMinor });
  return {
    patient,
    clinicians,
    records: records.sort((a, b) => b.changedAt - a.changedAt),
    followUps,
    dischargeSummaries,
    imagingReports,
    medications,
    ...(admission?.admittedAt
      ? {
          activeStay: {
            admittedAt: admission.admittedAt,
            ward: bed?.facilityId === facility.id ? bed.ward : undefined,
            bed: bed?.facilityId === facility.id ? bed.label : undefined,
          },
        }
      : {}),
    appointments: appointments
      .sort((a, b) => b.day.localeCompare(a.day) || b.time.localeCompare(a.time))
      .flatMap(({ pass: _pass, ...appointment }) => {
        const clinician = clinicians.find((row) => row.id === appointment.practitionerId);
        const ticket = ticketById.get(appointment.id);
        const queuePosition =
          ticket?.status === 'Waiting' && todayById.has(appointment.id)
            ? 1 +
              waiting.filter(
                (row) =>
                  row.number < ticket.number &&
                  todayById.get(row.appointmentId)?.practitionerId === clinician?.id,
              ).length
            : undefined;
        return clinician
          ? [
              {
                appointment,
                practitioner: clinician,
                ticket,
                queuePosition,
              },
            ]
          : [];
      }),
    invoices: invoices
      .sort((a, b) => b.day.localeCompare(a.day))
      .map((invoice) => ({
        id: invoice.id,
        day: invoice.day,
        lines: invoice.lines,
        ...balances.get(invoice.id)!,
        ...(simulated.has(invoice.id) ? { simulatedPayment: simulated.get(invoice.id)! } : {}),
        ...(latestAttempt.has(invoice.id)
          ? { paymentAttempt: latestAttempt.get(invoice.id)! }
          : {}),
        ...(invoice.admissionId ? { inpatient: true } : {}),
      })),
  };
}
