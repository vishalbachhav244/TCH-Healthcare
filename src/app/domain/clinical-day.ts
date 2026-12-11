import type { AppointmentRow } from './operations';

export interface ClinicalTask {
  id: string;
  kind: 'Result ready' | 'Unsigned consultation' | 'Prescription to sign';
  detail: string;
  row: AppointmentRow;
}

export interface ClinicalDay {
  /** The signed-in clinician's patients still to be seen today, in the order to see them. */
  queue: AppointmentRow[];
  tasks: ClinicalTask[];
}

export interface PatientGlance {
  allergies: string[];
  conditions: string[];
  medications: string[];
  vitals: { label: string; value: string }[];
  lastVisit: { day: number; note: string } | null;
}
