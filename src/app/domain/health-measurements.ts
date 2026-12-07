import { shiftDay } from './operations';

export const healthMetrics = [
  { id: 'glucose', label: 'Blood glucose', unit: 'mg/dL', icon: 'droplet' },
  { id: 'a1c', label: 'HbA1c', unit: '%', icon: 'lab' },
  { id: 'pulse', label: 'Heart rate', unit: 'bpm', icon: 'heart' },
  { id: 'pressure', label: 'Blood pressure', unit: 'mmHg', icon: 'activity' },
  { id: 'oxygen', label: 'Blood oxygen', unit: '%', icon: 'wind' },
  { id: 'temperature', label: 'Temperature', unit: '°C', icon: 'thermometer' },
  { id: 'weight', label: 'Weight', unit: 'kg', icon: 'scale' },
] as const;

export type HealthMetric = (typeof healthMetrics)[number]['id'];

interface Measurement {
  id: string;
  day: string;
  value: number;
}

export type HealthMeasurement = Measurement &
  ({ metric: Exclude<HealthMetric, 'pressure'> } | { metric: 'pressure'; diastolic: number });

export type HealthMeasurementRecord = HealthMeasurement & {
  tenantId: string;
  facilityId: string;
  patientId: string;
};

export interface HealthMeasurements {
  asOf: string;
  readings: HealthMeasurement[];
}

export const healthPeriods = [7, 30, 90] as const;
export type HealthPeriod = (typeof healthPeriods)[number];

export function readingsInPeriod(
  history: HealthMeasurements,
  metric: HealthMetric,
  days: HealthPeriod,
): HealthMeasurement[] {
  const start = shiftDay(history.asOf, 1 - days);
  return history.readings
    .filter((item) => item.metric === metric && item.day >= start && item.day <= history.asOf)
    .sort((a, b) => a.day.localeCompare(b.day) || a.id.localeCompare(b.id));
}

export function readingValue(reading: HealthMeasurement): string {
  return reading.metric === 'pressure'
    ? `${reading.value}/${reading.diastolic}`
    : String(reading.value);
}
