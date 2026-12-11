import type { AppointmentRow } from './operations';

export interface ClinicalTask {
  id: string;
  kind: 'Result ready' | 'Unsigned consultation' | 'Prescription to sign';
  detail: string;
  row: AppointmentRow;
}

/** What the nurse recorded at the desk before the patient reached the doctor. */
export interface VisitBrief {
  appointmentId: string;
  reason: string;
  since: string;
  symptoms: string[];
  nurseNote: string;
  reportedMedicines: string[];
  vitals: {
    temperature: number;
    pulse: number;
    systolic: number;
    diastolic: number;
    oxygen: number;
    weight: number;
  };
  takenBy: string;
  takenAt: number;
}

export interface VitalReading {
  key: keyof VisitBrief['vitals'] | 'pressure';
  label: string;
  value: string;
  unit: string;
  flag: 'High' | 'Low' | '';
}

/** Demo reference ranges for adults. They draw the eye; they are not clinical advice. */
export function vitalReadings(vitals: VisitBrief['vitals']): VitalReading[] {
  const flag = (value: number, low: number, high: number) =>
    value > high ? 'High' : value < low ? 'Low' : '';
  return [
    {
      key: 'pressure',
      label: 'Blood pressure',
      value: `${vitals.systolic}/${vitals.diastolic}`,
      unit: 'mmHg',
      flag: flag(vitals.systolic, 90, 139) || flag(vitals.diastolic, 60, 89),
    },
    {
      key: 'pulse',
      label: 'Heart rate',
      value: String(vitals.pulse),
      unit: 'bpm',
      flag: flag(vitals.pulse, 60, 100),
    },
    {
      key: 'temperature',
      label: 'Temperature',
      value: vitals.temperature.toFixed(1),
      unit: '°C',
      flag: flag(vitals.temperature, 36, 37.5),
    },
    {
      key: 'oxygen',
      label: 'Blood oxygen',
      value: String(vitals.oxygen),
      unit: '%',
      flag: flag(vitals.oxygen, 95, 100),
    },
    { key: 'weight', label: 'Weight', value: String(vitals.weight), unit: 'kg', flag: '' },
  ];
}

export const quickNotes = {
  chiefConcern: ['Fever', 'Cough', 'Sore throat', 'Pain', 'Follow-up review'],
  assessment: [
    'Likely viral illness.',
    'Stable on current treatment.',
    'Needs better control.',
    'No warning signs today.',
  ],
  plan: [
    'Fluids and rest.',
    'Continue current medicines.',
    'Return if symptoms worsen.',
    'Review in two weeks.',
  ],
} as const;

export interface ClinicalDay {
  briefs: Record<string, VisitBrief>;
  allergies: Record<string, string[]>;
  /** The signed-in clinician's patients still to be seen today, in the order to see them. */
  queue: AppointmentRow[];
  tasks: ClinicalTask[];
}

export interface PatientGlance {
  allergies: string[];
  conditions: string[];
  medications: string[];
  brief: VisitBrief | null;
  trends: { label: string; unit: string; points: number[] }[];
  visits: { id: string; signedAt: number; concern: string; assessment: string; plan: string }[];
}
