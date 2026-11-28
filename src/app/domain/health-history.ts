export const healthHistoryCategories = ['Conditions', 'Allergies', 'Past procedures'] as const;
export const healthHistoryOptions = [
  { code: 'asthma', category: 'Conditions', label: 'Asthma' },
  { code: 'hypertension', category: 'Conditions', label: 'Hypertension' },
  { code: 'type-2-diabetes', category: 'Conditions', label: 'Type 2 diabetes' },
  { code: 'latex', category: 'Allergies', label: 'Latex' },
  { code: 'penicillin', category: 'Allergies', label: 'Penicillin' },
  { code: 'appendectomy', category: 'Past procedures', label: 'Appendectomy' },
  { code: 'cataract-surgery', category: 'Past procedures', label: 'Cataract surgery' },
] as const satisfies readonly {
  code: string;
  category: (typeof healthHistoryCategories)[number];
  label: string;
}[];

export type HealthHistoryOption = (typeof healthHistoryOptions)[number];

export interface HealthHistoryRecord {
  id: string;
  facilityId: string;
  patientId: string;
  encounterId: string;
  code: HealthHistoryOption['code'];
  recordedAt: number;
  withdrawnAt?: number;
}

export interface HealthHistoryEntry {
  id: string;
  label: string;
  category: HealthHistoryOption['category'];
  state: 'Draft' | 'Released' | 'Withdrawn';
  recordedAt: number;
}

export interface HealthHistoryWorkspace {
  entries: HealthHistoryEntry[];
  editable: boolean;
}
