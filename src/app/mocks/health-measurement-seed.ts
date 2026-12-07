import type { HealthMeasurement, HealthMeasurementRecord } from '../domain/health-measurements';
import { shiftDay } from '../domain/operations';
import { examplePatientId, patientFacility } from './accounts';

const offsets = [-83, -69, -55, -38, -27, -20, -13, -8, -6, -4, -3, -2, -1, 0];
const samples = {
  glucose: [143, 128, 151, 130, 137, 121, 147, 126, 119, 126, 112, 131, 118, 111],
  pulse: [77, 76, 75, 79, 78, 73, 75, 70, 78, 72, 76, 74, 68, 72],
  oxygen: [97, 98, 98, 99, 97, 96, 98, 97, 98, 96, 98, 97, 99, 98],
  temperature: [36.5, 36.4, 36.7, 36.6, 36.5, 36.8, 36.6, 36.4, 36.7, 36.6, 36.5, 36.4, 36.5, 36.6],
  weight: [67.9, 67.3, 67.6, 67.2, 67.1, 66.8, 66.5, 66.9, 66.6, 66.2, 66.6, 66.1, 66.3, 66.4],
} satisfies Partial<Record<HealthMeasurement['metric'], number[]>>;
const systolic = [127, 121, 126, 124, 127, 122, 121, 118, 123, 120, 119, 125, 116, 118];
const diastolic = [81, 77, 82, 80, 83, 78, 79, 75, 80, 76, 77, 80, 74, 76];

export function initialHealthMeasurements(
  referenceDay: string,
  tenantId: string,
): HealthMeasurementRecord[] {
  function identify(metric: HealthMeasurement['metric'], offset: number, value: number) {
    return {
      id: `demo-measurement-${metric}-${offset}`,
      day: shiftDay(referenceDay, offset),
      tenantId,
      facilityId: patientFacility,
      patientId: examplePatientId,
      value,
    };
  }
  const single = <M extends keyof typeof samples | 'a1c'>(
    metric: M,
    values: readonly number[],
    days: readonly number[],
  ) => values.map((value, index) => ({ ...identify(metric, days[index], value), metric }));

  return [
    ...single('glucose', samples.glucose, offsets),
    ...single('a1c', [7.1, 6.9, 6.7], [-82, -41, -2]),
    ...single('pulse', samples.pulse, offsets),
    ...systolic.map(
      (value, index): HealthMeasurementRecord => ({
        ...identify('pressure', offsets[index], value),
        metric: 'pressure',
        diastolic: diastolic[index],
      }),
    ),
    ...single('oxygen', samples.oxygen, offsets),
    ...single('temperature', samples.temperature, offsets),
    ...single('weight', samples.weight, offsets),
  ];
}
