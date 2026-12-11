import type { Admission, Bed, Patient } from './operations';
import type { DischargePlanView } from './discharge';
import type { WardBloodRequest } from './blood-bank';

export const roundFocuses = ['Daily review', 'Post-admission review', 'Care coordination'] as const;
export const roundSummaries = [
  'Reviewed with the ward team',
  'Care plan discussed',
  'Follow-up review requested',
] as const;
export const wardOrderCatalogue = [
  { kind: 'Record ward observations', observation: 'Ward observations' },
  { kind: 'Document shift handover', observation: 'Shift handover' },
  { kind: 'Confirm mobility assistance', observation: 'Mobility assistance' },
] as const;
export const observationKinds = [
  'Ward observations',
  'Shift handover',
  'Mobility assistance',
  'Comfort check',
] as const;
export const observationResults = ['Recorded', 'Physician review requested'] as const;
/** Bedside measurements. Each has a plausible entry range and a usual adult range. */
export const vitalFields = [
  {
    key: 'temperature',
    label: 'Temperature (°C)',
    unit: '°C',
    min: 30,
    max: 45,
    low: 36,
    high: 38,
    step: '0.1',
  },
  {
    key: 'pulse',
    label: 'Pulse (per minute)',
    unit: 'bpm',
    min: 20,
    max: 250,
    low: 50,
    high: 110,
    step: '1',
  },
  {
    key: 'systolic',
    label: 'Systolic pressure (mmHg)',
    unit: 'mmHg',
    min: 50,
    max: 300,
    low: 90,
    high: 140,
    step: '1',
  },
  {
    key: 'diastolic',
    label: 'Diastolic pressure (mmHg)',
    unit: 'mmHg',
    min: 20,
    max: 200,
    low: 50,
    high: 90,
    step: '1',
  },
  {
    key: 'spo2',
    label: 'Oxygen saturation (%)',
    unit: '%',
    min: 50,
    max: 100,
    low: 94,
    high: 100,
    step: '1',
  },
  {
    key: 'respiratory',
    label: 'Breaths (per minute)',
    unit: '/min',
    min: 4,
    max: 80,
    low: 12,
    high: 20,
    step: '1',
  },
] as const;
export type VitalKey = (typeof vitalFields)[number]['key'];
export type Vitals = Partial<Record<VitalKey, number>>;

/** Reads optional vitals from text fields. Blank is skipped; anything else must be in range. */
export function parseVitals(input: Record<string, unknown>): Vitals | string {
  const vitals: Vitals = {};
  for (const field of vitalFields) {
    const raw = input[field.key];
    if (raw === undefined || raw === '') continue;
    const value =
      typeof raw === 'string' && /^\d{1,3}(\.\d)?$/.test(raw.trim()) ? Number(raw) : NaN;
    if (!(value >= field.min && value <= field.max))
      return (
        'Enter ' + field.label.toLowerCase() + ' between ' + field.min + ' and ' + field.max + '.'
      );
    vitals[field.key] = value;
  }
  if ((vitals.systolic === undefined) !== (vitals.diastolic === undefined))
    return 'Enter both pressure readings, or neither.';
  if (vitals.systolic !== undefined && vitals.diastolic! >= vitals.systolic)
    return 'The diastolic pressure must be lower than the systolic pressure.';
  return vitals;
}

/** Readings outside the usual adult range, worded for the chart. */
export function vitalFlags(vitals: Vitals | undefined): string[] {
  if (!vitals) return [];
  return vitalFields.flatMap((field) => {
    const value = vitals[field.key];
    if (value === undefined) return [];
    if (value < field.low) return [field.label.split(' (')[0] + ' low'];
    if (value > field.high) return [field.label.split(' (')[0] + ' high'];
    return [];
  });
}

export type WardOrderKind = (typeof wardOrderCatalogue)[number]['kind'];
export type ObservationKind = (typeof observationKinds)[number];
export type ObservationResult = (typeof observationResults)[number];
export type WardRole = 'inpatient-physician' | 'nursing-station';

export interface WardAssignment {
  admissionId: string;
  facilityId: string;
  physician: string;
  nurse: string;
  version: number;
}

interface WardEntry {
  id: string;
  admissionId: string;
  facilityId: string;
  createdAt: number;
  actor: string;
}

export interface WardRound extends WardEntry {
  focus: (typeof roundFocuses)[number];
  summary: (typeof roundSummaries)[number];
}

export interface WardOrder extends WardEntry {
  kind: WardOrderKind;
}

export interface WardObservation extends WardEntry {
  kind: ObservationKind;
  result: ObservationResult;
  taskId?: string;
  vitals?: Vitals;
}

export interface NursingTask {
  id: string;
  orderId: string;
  admissionId: string;
  facilityId: string;
  status: 'Pending' | 'In progress' | 'Completed' | 'Cancelled';
  version: number;
  updatedAt: number;
  updatedBy: string;
}

export interface WardPatient {
  admission: Pick<Admission, 'id' | 'admittedAt' | 'version'>;
  patient: Pick<Patient, 'id' | 'name' | 'initials'>;
  bed: Pick<Bed, 'label' | 'ward'>;
}

export interface WardWorklistRow extends WardPatient {
  openTasks: number;
  completedTasks: number;
}

export type WardRecordVersion = {
  admissionId: string;
  admissionVersion: number;
  assignmentVersion: number;
};
export type RoundFields = Pick<WardRound, 'focus' | 'summary'>;
export type ObservationFields = Pick<WardObservation, 'kind' | 'result'>;
export type WardOrderRow = {
  id: string;
  kind: WardOrderKind;
  physician: string;
  orderedAt: number;
  task: Pick<NursingTask, 'id' | 'status' | 'version' | 'updatedAt' | 'updatedBy'>;
};

export interface WardDetail extends WardPatient {
  team: { physician: string; nurse: string; version: number };
  dischargePlan?: DischargePlanView;
  bloodRequests?: WardBloodRequest[];
  rounds: (RoundFields & { id: string; createdAt: number; actor: string })[];
  observations: (ObservationFields & {
    vitals?: Vitals;
    id: string;
    createdAt: number;
    actor: string;
    taskId?: string;
  })[];
  orders: WardOrderRow[];
}

interface TeamChoice {
  account: string;
  name: string;
}

export interface WardAssignmentOptions {
  physicians: TeamChoice[];
  nurses: TeamChoice[];
  assignment: Pick<WardAssignment, 'physician' | 'nurse' | 'version'> | null;
}
