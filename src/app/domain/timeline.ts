export const timelineCategories = [
  'Consultations',
  'Conditions',
  'Laboratory',
  'Imaging',
  'Medications',
  'Discharges',
  'Documents',
  'Follow-ups',
] as const;
export type TimelineCategory = (typeof timelineCategories)[number];

export interface TimelineEvent {
  id: string;
  at: number;
  category: TimelineCategory;
  title: string;
  detail?: string;
  facility: string;
  clinician?: string;
  specialty?: string;
  source:
    | 'Signed clinical record'
    | 'Released by facility'
    | 'Patient upload'
    | 'Facility care record';
}
