import type { VisitBrief } from './clinical-day';

export interface TriageRow {
  appointmentId: string;
  token: number;
  patient: string;
  patientId: string;
  age: number;
  clinician: string;
  arrivedAt: number;
  brief: VisitBrief | null;
}

export interface TriageList {
  rows: TriageRow[];
}

/** A correction or addition to a signed consultation. The signed note itself never changes. */
export interface Addendum {
  id: string;
  facilityId: string;
  encounterId: string;
  author: string;
  text: string;
  createdAt: number;
}

export const referralUrgencies = ['Routine', 'Soon', 'Urgent'] as const;

export interface Referral {
  id: string;
  facilityId: string;
  encounterId: string;
  patientId: string;
  patient: string;
  fromDoctor: string;
  specialty: string;
  urgency: (typeof referralUrgencies)[number];
  reason: string;
  createdAt: number;
  status: 'Open' | 'Booked';
}

export interface VisitExtras {
  signed: boolean;
  addenda: Addendum[];
  referrals: Referral[];
}
