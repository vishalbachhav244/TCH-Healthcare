export const frequencies = [
  'Once daily',
  'Twice daily',
  'Three times daily',
  'At night',
  'When needed',
] as const;
export const dietTypes = [
  'Normal diet',
  'Soft diet',
  'Diabetic diet',
  'Low salt diet',
  'Liquids only',
  'Nil by mouth',
] as const;
export const doseOutcomes = ['Given', 'Withheld', 'Refused'] as const;
export const homePlans = ['Continue at home', 'Stop at discharge'] as const;

export interface CareMedicine {
  id: string;
  name: string;
  dose: string;
  frequency: (typeof frequencies)[number];
  orderedBy: string;
  orderedAt: number;
  stoppedAt?: number;
  /** Medication reconciliation: what happens to this medicine after discharge. */
  home?: (typeof homePlans)[number];
}

export interface DoseRecord {
  id: string;
  medicineId: string;
  outcome: (typeof doseOutcomes)[number];
  note: string;
  by: string;
  at: number;
}

export interface CareChart {
  admissionId: string;
  facilityId: string;
  version: number;
  diet: (typeof dietTypes)[number] | '';
  medicines: CareMedicine[];
  doses: DoseRecord[];
}
