export const metrics = {
  steps: {
    name: 'Steps',
    unit: 'steps',
    icon: 'footprints',
    tone: 'violet',
    min: 0,
    max: 100000,
    step: 1,
    description: 'Total steps recorded during a day.',
  },
  distance: {
    name: 'Walking distance',
    unit: 'km',
    icon: 'activity',
    tone: 'teal',
    min: 0,
    max: 200,
    step: 0.1,
    description: 'Distance walked during a day.',
  },
  movement: {
    name: 'Active minutes',
    unit: 'min',
    icon: 'clock',
    tone: 'orange',
    min: 0,
    max: 1440,
    step: 1,
    description: 'Minutes of movement recorded during a day.',
  },
  sleep: {
    name: 'Sleep duration',
    unit: 'hr',
    icon: 'moon',
    tone: 'violet',
    min: 0,
    max: 24,
    step: 0.1,
    description: 'Hours slept in the period ending on the recorded date.',
  },
  pulse: {
    name: 'Heart rate',
    unit: 'bpm',
    icon: 'heart',
    tone: 'rose',
    min: 1,
    max: 400,
    step: 1,
    description: 'Heart beats per minute at the time of measurement.',
  },
  pressure: {
    name: 'Blood pressure',
    unit: 'mmHg',
    icon: 'heart',
    tone: 'rose',
    min: 1,
    max: 400,
    step: 1,
    description: 'Systolic and diastolic pressure recorded together.',
  },
  glucose: {
    name: 'Blood glucose',
    unit: 'mg/dL',
    icon: 'droplet',
    tone: 'orange',
    min: 1,
    max: 1500,
    step: 1,
    description: 'Glucose concentration at the time of measurement.',
  },
  oxygen: {
    name: 'Blood oxygen',
    unit: '%',
    icon: 'droplet',
    tone: 'blue',
    min: 1,
    max: 100,
    step: 1,
    description: 'Oxygen saturation percentage observed at the time of measurement.',
  },
  temperature: {
    name: 'Body temperature',
    unit: '°C',
    icon: 'activity',
    tone: 'orange',
    min: 20,
    max: 55,
    step: 0.1,
    description: 'Temperature observed at the time of measurement.',
  },
  weight: {
    name: 'Weight',
    unit: 'kg',
    icon: 'activity',
    tone: 'teal',
    min: 1,
    max: 700,
    step: 0.1,
    description: 'Body weight at the time of measurement.',
  },
  bmi: {
    name: 'BMI',
    unit: 'kg/m²',
    icon: 'activity',
    tone: 'teal',
    min: 1,
    max: 150,
    step: 0.1,
    description: 'A body mass index value from your own measurement or record.',
  },
} as const;

export type Metric = keyof typeof metrics;
export const metricKeys = Object.keys(metrics) as Metric[];
export const goalMetrics = ['steps', 'movement', 'distance'] as const;
export type GoalMetric = (typeof goalMetrics)[number];
export type ActivityGoals = Record<GoalMetric, number>;
export const defaultGoals: ActivityGoals = { steps: 8000, movement: 45, distance: 5 };
export const defaultPins: Metric[] = ['pulse', 'steps', 'sleep'];

export interface WellnessEntry {
  metric: Metric;
  day: string;
  value: number;
  secondary?: number;
  source: 'Synthetic example' | 'Entered by you';
}

export interface Wellness {
  entries: WellnessEntry[];
  goals: ActivityGoals;
  pins: Metric[];
  version: number;
}

export type WellnessChange =
  | { kind: 'entry'; entry: Omit<WellnessEntry, 'source'>; version: number }
  | { kind: 'goals'; goals: ActivityGoals; version: number }
  | { kind: 'pins'; pins: Metric[]; version: number };

export function isMetric(value: unknown): value is Metric {
  return typeof value === 'string' && Object.hasOwn(metrics, value);
}

export function validMetricValue(metric: Metric, value: unknown): value is number {
  const { min, max, step } = metrics[metric];
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= min &&
    value <= max &&
    Math.abs(value / step - Math.round(value / step)) < 1e-7
  );
}
