import type { Patient } from './operations';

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
}
