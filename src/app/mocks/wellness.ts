import { dayInIndia, shiftDay } from '../domain/operations';
import {
  defaultGoals,
  defaultPins,
  goalMetrics,
  isMetric,
  validMetricValue,
  type ActivityGoals,
  type Metric,
  type Wellness,
  type WellnessEntry,
} from '../domain/wellness';
import { ApiError, patientSubject, requireSession, scope } from './access';
import { examplePatientId, patientFacility } from './accounts';
import { db } from './database';

export interface WellnessRecord extends Wellness {
  id: string;
}

const tables = () => [
  db.sessions,
  db.memberships,
  db.facilities,
  db.patients,
  db.patientAccounts,
  db.metadata,
  db.wellness,
];

function examples(day: string): WellnessEntry[] {
  const series = {
    steps: [4600, 6810, 5200, 7800, 5800, 7100, 6248],
    movement: [22, 37, 28, 49, 30, 42, 34],
    distance: [2.9, 4.2, 3.3, 4.8, 3.6, 4.4, 3.9],
    pulse: [74, 70, 72, 69, 73, 71, 72],
    sleep: [7.1, 6.8, 7.5, 7.2, 6.7, 7.8, 7.4],
  } satisfies Partial<Record<Metric, number[]>>;
  return Object.entries(series).flatMap(([metric, values]) =>
    values.map((value, index) => ({
      metric: metric as Metric,
      value,
      day: shiftDay(day, index - 6),
      source: 'Synthetic example',
    })),
  );
}

async function workspace(token: string, facilityId: string) {
  const session = await requireSession(token);
  const facility = scope(session, await db.facilities.get(facilityId), 'D12', 'portal');
  const patient = await db.patients.get(patientSubject(session));
  if (patient?.tenantId !== facility.tenantId)
    throw new ApiError(404, 'Patient profile unavailable.');
  const id = JSON.stringify([facility.tenantId, facility.id, patient.id]);
  const stored = await db.wellness.get(id);
  const reference = await db.metadata.get('referenceDay');
  const entries =
    reference && patient.id === examplePatientId && facility.id === patientFacility
      ? examples(reference.value)
      : [];
  return {
    id,
    entries,
    stored: stored ?? { id, entries: [], goals: defaultGoals, pins: defaultPins, version: 0 },
  };
}

export function wellness(token: string, facilityId: string) {
  return db.transaction('r', tables(), async (): Promise<Wellness> => {
    const { entries, stored } = await workspace(token, facilityId);
    const manual = new Set(stored.entries.map((row) => row.metric + row.day));
    return {
      goals: stored.goals,
      pins: stored.pins,
      version: stored.version,
      entries: [...stored.entries, ...entries.filter((row) => !manual.has(row.metric + row.day))],
    };
  });
}

export function changeWellness(token: string, facilityId: string, body: unknown) {
  return db.transaction('rw', tables(), async () => {
    const { id, stored } = await workspace(token, facilityId);
    if (!body || typeof body !== 'object' || !('kind' in body) || !('version' in body))
      throw new ApiError(422, 'Choose a wellness update.');
    if (body.version !== stored.version)
      throw new ApiError(409, 'Your wellness data changed. Review it and try again.');
    if (body.kind === 'entry' && 'entry' in body && body.entry && typeof body.entry === 'object') {
      const row = body.entry as Record<string, unknown>;
      const { metric, day, value, secondary } = row;
      if (
        !isMetric(metric) ||
        typeof day !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
        day < '1900-01-01' ||
        day > dayInIndia() ||
        !Number.isFinite(Date.parse(day)) ||
        new Date(day).toISOString().slice(0, 10) !== day ||
        !validMetricValue(metric, value) ||
        (metric === 'pressure'
          ? !validMetricValue(metric, secondary) || secondary >= value
          : secondary !== undefined)
      )
        throw new ApiError(422, 'Enter a valid measurement and recording date.');
      stored.entries = stored.entries.filter(
        (entry) => entry.metric !== metric || entry.day !== day,
      );
      stored.entries.push({
        metric,
        day,
        value,
        ...(typeof secondary === 'number' ? { secondary } : {}),
        source: 'Entered by you',
      });
    } else if (
      body.kind === 'pins' &&
      'pins' in body &&
      Array.isArray(body.pins) &&
      body.pins.length <= 6 &&
      body.pins.every(isMetric) &&
      new Set(body.pins).size === body.pins.length
    ) {
      stored.pins = body.pins;
    } else if (
      body.kind === 'goals' &&
      'goals' in body &&
      body.goals &&
      typeof body.goals === 'object'
    ) {
      const goals = body.goals as ActivityGoals;
      if (
        goalMetrics.some((metric) => !validMetricValue(metric, goals[metric]) || goals[metric] <= 0)
      )
        throw new ApiError(422, 'Enter a positive goal for each activity.');
      stored.goals = { steps: goals.steps, movement: goals.movement, distance: goals.distance };
    } else {
      throw new ApiError(422, 'Choose a valid wellness update.');
    }
    await db.wellness.put({ ...stored, version: stored.version + 1 });
    return { id };
  });
}
