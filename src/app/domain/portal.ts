import type { LabOrder } from './diagnostics';
import type { PatientProfile } from './patient-profile';
import type { FollowUpDetails } from './continuity';
import type { DischargeDocument } from './discharge';
import type { ReleasedImagingReport } from './radiology';
import type { PatientMedication } from './pharmacy';
import type {
  Appointment,
  Invoice,
  InvoiceAmounts,
  Patient,
  Practitioner,
  Ticket,
} from './operations';

export interface PortalPaymentReceipt {
  id: string;
  day: string;
  amountMinor: number;
}

export interface PortalPostedPayment extends PortalPaymentReceipt {
  source: 'Cashier' | 'Insurer' | 'Portal simulation';
}

export interface PortalPaymentAttempt {
  id: string;
  at: number;
  amountMinor: number;
  outcome: 'Pending' | 'Failed';
}

export interface PortalInvoice extends InvoiceAmounts {
  id: string;
  day: string;
  inpatient?: boolean;
  lines: Invoice['lines'];
  payments: PortalPostedPayment[];
  simulatedPayment?: PortalPaymentReceipt;
  paymentAttempt?: PortalPaymentAttempt;
}

export interface PortalAppointment {
  appointment: Appointment;
  practitioner: Practitioner;
  ticket?: Ticket;
  queuePosition?: number;
  estimatedWaitMinutes?: number;
}

export function findPortalQueueVisit(
  visits: readonly PortalAppointment[],
  facilityId: string,
  day: string,
  appointmentId?: string | null,
): PortalAppointment | undefined {
  return visits.find(({ appointment, ticket }) => {
    if (
      !ticket ||
      appointment.facilityId !== facilityId ||
      appointment.day !== day ||
      ticket.facilityId !== facilityId ||
      ticket.appointmentId !== appointment.id
    )
      return false;
    const active = appointment.status === 'Checked in' || appointment.status === 'In consultation';
    return appointmentId
      ? appointment.id === appointmentId && (active || appointment.status === 'Completed')
      : active;
  });
}

export interface PortalStay {
  admittedAt: number;
  ward?: string;
  bed?: string;
}

export interface PatientPortal {
  patient: Patient;
  profile: PatientProfile | null;
  clinicians: Practitioner[];
  appointments: PortalAppointment[];
  activeStay?: PortalStay;
  records: PortalLabReport[];
  followUps: FollowUpDetails[];
  dischargeSummaries: DischargeDocument[];
  imagingReports: ReleasedImagingReport[];
  medications: PatientMedication[];
  invoices: PortalInvoice[];
}

export interface PortalLabReport extends LabOrder {
  reviewerName: string;
  orderingClinician: string;
}
