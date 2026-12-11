import { describe, expect, it } from 'vitest';
import { doseCharges, dosePriceMinor } from './discharge';

describe('doseCharges', () => {
  const medicine = {
    id: 'm1',
    name: 'Paracetamol',
    dose: '500 mg',
    frequency: 'Twice daily' as const,
    orderedBy: 'Doctor',
    orderedAt: 0,
  };
  const dose = (outcome: 'Given' | 'Refused', id: string) => ({
    id,
    medicineId: 'm1',
    outcome,
    note: '',
    by: 'Nurse',
    at: 0,
  });

  it('bills only the doses recorded as given', () => {
    const lines = doseCharges({
      medicines: [medicine],
      doses: [dose('Given', '1'), dose('Given', '2'), dose('Refused', '3')],
    });
    expect(lines).toEqual([
      { code: 'dose:m1', label: 'Paracetamol · 2 doses', amountMinor: 2 * dosePriceMinor },
    ]);
  });

  it('adds no line when nothing was given', () => {
    expect(doseCharges({ medicines: [medicine], doses: [dose('Refused', '1')] })).toEqual([]);
  });
});
