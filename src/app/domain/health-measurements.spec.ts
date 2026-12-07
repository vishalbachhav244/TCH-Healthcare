import { expect, it } from 'vitest';
import { readingsInPeriod, readingValue, type HealthMeasurements } from './health-measurements';

it('includes both ends of the selected period and sorts only the chosen measurement', () => {
  const history: HealthMeasurements = {
    asOf: '2026-12-07',
    readings: [
      { id: 'latest', day: '2026-12-07', metric: 'glucose', value: 111 },
      { id: 'boundary', day: '2026-12-01', metric: 'glucose', value: 119 },
      { id: 'old', day: '2026-11-30', metric: 'glucose', value: 126 },
      { id: 'future', day: '2026-12-08', metric: 'glucose', value: 112 },
      { id: 'pressure', day: '2026-12-07', metric: 'pressure', value: 118, diastolic: 76 },
    ],
  };
  expect(readingsInPeriod(history, 'glucose', 7).map(({ id }) => id)).toEqual([
    'boundary',
    'latest',
  ]);
  expect(readingsInPeriod(history, 'glucose', 30).map(({ id }) => id)).toEqual([
    'old',
    'boundary',
    'latest',
  ]);
  expect(readingValue(readingsInPeriod(history, 'pressure', 7)[0])).toBe('118/76');
  expect(readingsInPeriod(history, 'a1c', 90)).toEqual([]);
});
