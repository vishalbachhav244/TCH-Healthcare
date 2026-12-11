import type { Encounter, Patient } from './operations';

export const labCatalogue = [
  'Complete blood count',
  'Metabolic panel',
  'Urinalysis',
  'Lipid panel',
] as const;
export type LabTest = (typeof labCatalogue)[number];
export const labStages = [
  'Ordered',
  'Collected',
  'Processing',
  'Entered',
  'Authorised',
  'Published',
] as const;
export type LabStage = (typeof labStages)[number];
export const labFindings = [
  'Result within reference range',
  'Result flagged for clinician review',
] as const;
export type LabFinding = (typeof labFindings)[number];

export interface LabMeasurement {
  name: string;
  result: string;
  reference: string;
  interpretation: 'Within range' | 'High' | 'Low' | 'Review';
}

export interface LabPanel {
  specimen: string;
  collectedAt: number;
  measurements: LabMeasurement[];
  /** Set when a published report was corrected. The earlier values are kept. */
  amendment?: { at: number; by: string; reason: string; previous: string[] };
}

/** Compares an entered value with the sample reference text. A demo rule, not clinical advice. */
export function interpretResult(
  result: string,
  reference: string,
): LabMeasurement['interpretation'] {
  const value = parseFloat(result);
  const range = reference.match(/^([\d.]+)–([\d.]+)/);
  if (Number.isFinite(value)) {
    if (range) return value < +range[1] ? 'Low' : value > +range[2] ? 'High' : 'Within range';
    const below = reference.match(/^Below ([\d.]+)/);
    if (below) return value < +below[1] ? 'Within range' : 'High';
    const atLeast = reference.match(/^([\d.]+).* or above/);
    if (atLeast) return value >= +atLeast[1] ? 'Within range' : 'Low';
  }
  return result.toLowerCase() === reference.toLowerCase() ? 'Within range' : 'Review';
}

/** Applies entered values, keeping each unit from the sample reference. */
export function withResults(panel: LabPanel, results: readonly string[]): LabPanel {
  return {
    ...panel,
    measurements: panel.measurements.map((row, i) => ({
      ...row,
      result: results[i],
      interpretation: interpretResult(results[i], row.reference),
    })),
  };
}

export interface LabOrder {
  id: string;
  encounterId: string;
  facilityId: string;
  patientId: string;
  test: LabTest;
  status: LabStage;
  orderedAt: number;
  changedAt: number;
  version: number;
  accession?: string;
  collectedAt?: number;
  finding?: LabFinding;
  authorisedBy?: string;
  panel?: LabPanel;
}

export interface LabRow {
  order: LabOrder;
  patient: Patient;
  /** Measurements to fill in while a result is being entered. */
  template?: LabMeasurement[];
}

export type ConsultationLabOrder = Pick<
  LabOrder,
  'id' | 'test' | 'status' | 'changedAt' | 'finding'
>;

export function labFixtures(encounters: Encounter[]) {
  return encounters
    .filter((encounter, i) => encounter.signedAt && i % 2 === 0)
    .map((encounter, i): LabOrder => {
      const step = i % labStages.length;
      return {
        id: encounter.id + '-L',
        encounterId: encounter.id,
        facilityId: encounter.facilityId,
        patientId: encounter.patientId,
        test: labCatalogue[i % labCatalogue.length],
        status: labStages[step],
        orderedAt: encounter.startedAt,
        changedAt: encounter.startedAt + step * 840_000,
        version: 1 + step,
        accession: step > 0 ? 'LAB-' + String(10_000 + i) : undefined,
        finding: step >= 3 ? labFindings[i % labFindings.length] : undefined,
        authorisedBy: step >= 4 ? 'labreview' : undefined,
      };
    });
}
