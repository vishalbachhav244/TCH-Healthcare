import type { Appointment, Patient } from './operations';

export interface PatientProfile {
  patientId: string;
  tenantId: string;
  birthDate: string;
  city: string;
  state: string;
  preferredLanguage: string;
  email: string;
  alternateContact: { name: string; relationship: string; email: string };
}

export interface PatientProfileView {
  patient: Patient;
  facility: string;
  profile: PatientProfile | null;
  /** Bookings at this facility. Present only for staff who may manage appointments. */
  visits?: (Pick<Appointment, 'id' | 'day' | 'time' | 'status'> & { clinician: string })[];
}
