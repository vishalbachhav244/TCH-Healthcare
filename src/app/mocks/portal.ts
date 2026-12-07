import { dayInIndia, type Facility, type Session } from '../domain/operations';
import type { PatientPortal, PortalPaymentAttempt, PortalPostedPayment } from '../domain/portal';
import { ApiError, patientSubject } from './access';
import { db } from './database';
import { followUpsForPatient } from './continuity';
import { patientDischargeSummaries } from './discharge';
import { releasedImaging } from './radiology';
import { patientMedications } from './pharmacy';
import { invoiceBalances } from './invoice-balances';
import { accountNames } from './accounts';

export async function portal(facility: Facility, session: Session): Promise<PatientPortal> {
  const patientId = patientSubject(session);
  const now = Date.now();
  const [
    patient,
    profile,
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
    db.patientProfiles.get(patientId),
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
  const [tickets, balances, payments, todayVisits, admission, attempts, reportVisits] =
    await Promise.all([
      db.tickets
        .where('appointmentId')
        .anyOf(appointments.map((row) => row.id))
        .toArray(),
      invoiceBalances(invoices),
      db.payments
        .where('invoiceId')
        .anyOf(invoices.map((invoice) => invoice.id))
        .toArray(),
      db.appointments
        .where('[facilityId+day]')
        .equals([facility.id, dayInIndia(now)])
        .toArray(),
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
      db.encounters.bulkGet([...new Set(records.map((row) => row.encounterId))]),
    ]);
  const reportVisitById = new Map(
    reportVisits.flatMap((visit) =>
      visit?.facilityId === facility.id && visit.patientId === patientId
        ? [[visit.id, visit] as const]
        : [],
    ),
  );
  const clinicianNames = new Map(clinicians.map(({ id, name }) => [id, name]));
  const bed = admission?.bedId ? await db.beds.get(admission.bedId) : undefined;
  const todayTickets = await db.tickets
    .where('appointmentId')
    .anyOf(todayVisits.map(({ id }) => id))
    .filter((ticket) => ticket.facilityId === facility.id)
    .toArray();
  const waiting = todayTickets.filter((ticket) => ticket.status === 'Waiting');
  const todayById = new Map(todayVisits.map((row) => [row.id, row]));
  const waitSamples = new Map<string, number[]>();
  for (const ticket of todayTickets) {
    const visit = todayById.get(ticket.appointmentId);
    const wait = ((ticket.calledAt ?? ticket.arrivedAt) - ticket.arrivedAt) / 60_000;
    if (!visit || wait < 1 || wait > 180 || (ticket.calledAt ?? 0) > now) continue;
    const samples = waitSamples.get(visit.practitionerId) ?? [];
    samples.push(wait);
    waitSamples.set(visit.practitionerId, samples);
  }
  for (const samples of waitSamples.values()) samples.sort((a, b) => a - b);
  const ticketById = new Map(
    tickets.filter((row) => row.facilityId === facility.id).map((row) => [row.appointmentId, row]),
  );
  const paymentsByInvoice = new Map<string, PortalPostedPayment[]>();
  const latestAttempt = new Map<string, PortalPaymentAttempt>();
  for (const { invoiceId, id, at, amountMinor, outcome } of attempts.sort((a, b) => a.at - b.at))
    latestAttempt.set(invoiceId, { id, at, amountMinor, outcome });
  for (const { invoiceId, id, day, amountMinor, origin, claimId } of payments.sort(
    (a, b) => b.day.localeCompare(a.day) || b.id.localeCompare(a.id),
  )) {
    const posted = paymentsByInvoice.get(invoiceId) ?? [];
    posted.push({
      id,
      day,
      amountMinor,
      source: claimId ? 'Insurer' : (origin ?? 'Cashier'),
    });
    paymentsByInvoice.set(invoiceId, posted);
  }
  return {
    patient,
    profile: profile?.tenantId === facility.tenantId ? profile : null,
    clinicians,
    records: records
      .flatMap((record) => {
        const visit = reportVisitById.get(record.encounterId);
        return visit
          ? [
              {
                ...record,
                reviewerName: accountNames[record.authorisedBy ?? ''] ?? 'Laboratory team',
                orderingClinician:
                  clinicianNames.get(visit.practitionerId) ?? 'Ordering clinician unavailable',
              },
            ]
          : [];
      })
      .sort((a, b) => b.changedAt - a.changedAt),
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
        const samples = waitSamples.get(appointment.practitionerId);
        let estimatedWaitMinutes: number | undefined;
        if (ticket && queuePosition && samples && samples.length >= 3) {
          const middle = Math.floor(samples.length / 2);
          const median = (samples[Math.floor((samples.length - 1) / 2)] + samples[middle]) / 2;
          const remaining = median - (now - ticket.arrivedAt) / 60_000;
          if (remaining > 0) estimatedWaitMinutes = Math.ceil(remaining / 5) * 5;
        }
        return clinician
          ? [
              {
                appointment,
                practitioner: clinician,
                ticket,
                queuePosition,
                estimatedWaitMinutes,
              },
            ]
          : [];
      }),
    invoices: invoices
      .sort((a, b) => b.day.localeCompare(a.day))
      .map((invoice) => {
        const posted = paymentsByInvoice.get(invoice.id) ?? [];
        const simulated = posted.find((payment) => payment.source === 'Portal simulation');
        const attempt = latestAttempt.get(invoice.id);
        return {
          id: invoice.id,
          day: invoice.day,
          lines: invoice.lines,
          ...balances.get(invoice.id)!,
          payments: posted,
          ...(simulated
            ? {
                simulatedPayment: {
                  id: simulated.id,
                  day: simulated.day,
                  amountMinor: simulated.amountMinor,
                },
              }
            : {}),
          ...(attempt ? { paymentAttempt: attempt } : {}),
          ...(invoice.admissionId ? { inpatient: true } : {}),
        };
      }),
  };
}
