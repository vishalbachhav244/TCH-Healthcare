import type { LabPanel } from './diagnostics';
import type { Appointment } from './operations';

export interface DoctorPatient {
  id: string;
  name: string;
  initials: string;
  age: number;
  /** Latest consultation this clinician holds with the patient; opens the record. */
  encounterId: string | null;
  lastSeen: string | null;
  today: string | null;
  nextVisit: string | null;
  reason: string | null;
  allergies: string[];
  conditions: string[];
}

export interface DoctorVisit {
  appointmentId: string;
  time: string;
  patient: string;
  age: number;
  status: Appointment['status'];
  channel: Appointment['channel'];
  reason: string | null;
  patientId: string;
  /** Latest consultation with this patient, used to open their record. */
  encounterId: string | null;
  /** What was written at this visit, once it has been. */
  note: { assessment: string; plan: string; vitals: string } | null;
}

export interface DoctorSchedule {
  day: string;
  days: { day: string; total: number }[];
  visits: DoctorVisit[];
}

export interface DoctorResult {
  id: string;
  patient: string;
  test: string;
  finding: string;
  changedAt: number;
  reviewedAt: number | null;
  panel: LabPanel | null;
}

export interface DoctorFollowUp {
  id: string;
  patient: string;
  purpose: string;
  startsOn: string;
  endsOn: string;
  state: 'To book' | 'Booked' | 'Overdue';
}

export interface DoctorInbox {
  results: DoctorResult[];
  unsigned: { id: string; appointmentId: string; patient: string }[];
  drafts: { id: string; appointmentId: string; patient: string; medication: string }[];
  followUps: DoctorFollowUp[];
}

export interface ResultReview {
  id: string;
  facilityId: string;
  practitionerId: string;
  reviewedAt: number;
}
