export const backgroundKinds = ['Family history', 'Immunization'] as const;
export type BackgroundKind = (typeof backgroundKinds)[number];

export interface BackgroundRecord {
  id: string;
  facilityId: string;
  patientId: string;
  kind: BackgroundKind;
  title: string;
  detail: string;
  at: number;
  recordedBy: string;
}

export const recordCategories = [
  'Visit',
  'Condition',
  'Laboratory',
  'Medicine',
  'Referral',
  'Immunization',
] as const;

export interface RecordEvent {
  id: string;
  at: number;
  category: (typeof recordCategories)[number];
  title: string;
  detail: string;
}

export interface PatientRecordView {
  family: BackgroundRecord[];
  immunizations: BackgroundRecord[];
  timeline: RecordEvent[];
}
