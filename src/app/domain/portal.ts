import type { LabOrder } from './diagnostics';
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

export interface PortalStay {
  admittedAt: number;
  ward?: string;
  bed?: string;
}

export interface PatientPortal {
  patient: Patient;
  clinicians: Practitioner[];
  appointments: PortalAppointment[];
  activeStay?: PortalStay;
  records: LabOrder[];
  followUps: FollowUpDetails[];
  dischargeSummaries: DischargeDocument[];
  imagingReports: ReleasedImagingReport[];
  medications: PatientMedication[];
  invoices: PortalInvoice[];
}
