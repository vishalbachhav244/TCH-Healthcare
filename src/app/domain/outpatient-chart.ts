export const outpatientVitalFields = [
  { key: 'temperature', label: 'Temperature', unit: '°C', min: 25, max: 50, step: 0.1 },
  { key: 'pulse', label: 'Pulse', unit: 'beats/min', min: 1, max: 350, step: 1 },
  { key: 'systolic', label: 'Systolic blood pressure', unit: 'mmHg', min: 1, max: 350, step: 1 },
  { key: 'diastolic', label: 'Diastolic blood pressure', unit: 'mmHg', min: 1, max: 350, step: 1 },
] as const;

export type OutpatientVital = (typeof outpatientVitalFields)[number]['key'];

export const outpatientNoteFields = [
  { key: 'chiefConcern', label: 'Chief concern', max: 400 },
  { key: 'assessment', label: 'Assessment', max: 800 },
  { key: 'plan', label: 'Care plan', max: 800 },
] as const;

export type OutpatientNotes = Record<(typeof outpatientNoteFields)[number]['key'], string>;

export interface OutpatientChart {
  encounterId: string;
  facilityId: string;
  version: number;
  savedAt: number;
  notes: OutpatientNotes;
  vitals: Partial<Record<OutpatientVital, number>>;
}

export interface OutpatientChartView {
  chart: OutpatientChart | null;
  editable: boolean;
}

export interface SaveOutpatientChart {
  encounterId: string;
  expectedVersion: number;
  notes: OutpatientNotes;
  vitals: Partial<Record<OutpatientVital, number | null>>;
}
