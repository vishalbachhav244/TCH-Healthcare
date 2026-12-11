import type { Referral } from './opd';

export interface DeskArrival {
  appointmentId: string;
  time: string;
  patientId: string;
  patient: string;
  age: number;
  clinician: string;
  specialty: string;
}

export interface DeskDoctor {
  id: string;
  name: string;
  specialty: string;
  /** Token the doctor is seeing or has called. */
  serving: number | null;
  waiting: number;
  done: number;
  onLeave: boolean;
}

export interface DeskMissed {
  appointmentId: string;
  day: string;
  time: string;
  patient: string;
  patientId: string;
  clinician: string;
}

export const missedOutcomes = ['Will rebook', 'No answer', 'Does not need another visit'] as const;

export interface FrontDesk {
  /** Appointments not attended in the last week that nobody has followed up. */
  missed: DeskMissed[];
  totals: { arriving: number; waiting: number; consulting: number; completed: number };
  arrivals: DeskArrival[];
  doctors: DeskDoctor[];
  referrals: Referral[];
}
