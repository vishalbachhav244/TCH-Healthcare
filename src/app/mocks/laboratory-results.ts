import type { LabFinding, LabMeasurement, LabPanel, LabTest } from '../domain/diagnostics';
import { labStages, type LabOrder } from '../domain/diagnostics';

export const testPrices: Record<LabTest, number> = {
  'Complete blood count': 45000,
  'Metabolic panel': 85000,
  Urinalysis: 30000,
  'Lipid panel': 65000,
};

const panels: Record<
  LabTest,
  { specimen: string; rows: readonly [name: string, result: string, reference: string][] }
> = {
  'Complete blood count': {
    specimen: 'EDTA whole blood',
    rows: [
      ['Hemoglobin', '13.4 g/dL', '12.0–16.0 g/dL'],
      ['White blood cells', '6.8 × 10³/µL', '4.5–11.0 × 10³/µL'],
      ['Platelets', '248 × 10³/µL', '150–400 × 10³/µL'],
      ['Mean cell volume', '88 fL', '80–100 fL'],
    ],
  },
  'Metabolic panel': {
    specimen: 'Serum',
    rows: [
      ['Sodium', '139 mmol/L', '135–145 mmol/L'],
      ['Potassium', '4.2 mmol/L', '3.5–5.1 mmol/L'],
      ['Chloride', '103 mmol/L', '98–107 mmol/L'],
      ['Calcium', '9.4 mg/dL', '8.6–10.2 mg/dL'],
    ],
  },
  Urinalysis: {
    specimen: 'Midstream urine',
    rows: [
      ['Protein', 'Negative', 'Negative'],
      ['Glucose', 'Negative', 'Negative'],
      ['Nitrite', 'Negative', 'Negative'],
      ['Specific gravity', '1.018', '1.005–1.030'],
    ],
  },
  'Lipid panel': {
    specimen: 'Serum',
    rows: [
      ['Total cholesterol', '172 mg/dL', 'Below 200 mg/dL'],
      ['HDL cholesterol', '56 mg/dL', '40 mg/dL or above'],
      ['LDL cholesterol', '94 mg/dL', 'Below 100 mg/dL'],
      ['Triglycerides', '110 mg/dL', 'Below 150 mg/dL'],
    ],
  },
};

const flagged: Record<LabTest, Pick<LabMeasurement, 'result' | 'interpretation'>> = {
  'Complete blood count': { result: '10.9 g/dL', interpretation: 'Low' },
  'Metabolic panel': { result: '132 mmol/L', interpretation: 'Low' },
  Urinalysis: { result: '1+', interpretation: 'Review' },
  'Lipid panel': { result: '218 mg/dL', interpretation: 'High' },
};

export function syntheticLabPanel(
  test: LabTest,
  finding: LabFinding,
  collectedAt: number,
): LabPanel {
  const { specimen, rows } = panels[test];
  return {
    specimen,
    collectedAt,
    measurements: rows.map(([name, result, reference], index) => ({
      name,
      result,
      reference,
      interpretation: 'Within range',
      ...(index === 0 && finding === 'Result flagged for clinician review' ? flagged[test] : {}),
    })),
  };
}

export function enrichSeededLabOrder(order: LabOrder) {
  const step = labStages.indexOf(order.status);
  if (
    order.id !== order.encounterId + '-L' ||
    step < 1 ||
    order.collectedAt !== undefined ||
    order.changedAt !== order.orderedAt + step * 840_000 ||
    order.version !== step + 1
  )
    return;
  order.collectedAt = order.orderedAt + 840_000;
  if (order.finding) order.panel = syntheticLabPanel(order.test, order.finding, order.collectedAt);
}
