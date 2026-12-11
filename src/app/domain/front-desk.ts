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

export interface FrontDesk {
  totals: { arriving: number; waiting: number; consulting: number; completed: number };
  arrivals: DeskArrival[];
  doctors: DeskDoctor[];
  referrals: Referral[];
}
