import type {
  ClinicalHealthMeasurements,
  ClinicalHealthMeasurement,
  HealthMeasurements,
} from '../domain/health-measurements';
import { dayInIndia, type Facility, type Session } from '../domain/operations';
import { ApiError, patientSubject } from './access';
import { assignedEncounter, signedHistory } from './continuity';
import { db } from './database';

export async function patientMeasurements(
  facility: Facility,
  session: Session,
): Promise<HealthMeasurements> {
  const patientId = patientSubject(session);
  const patient = await db.patients.get(patientId);
  if (patient?.tenantId !== facility.tenantId)
    throw new ApiError(404, 'Patient profile unavailable.');
  return storedMeasurements(facility, patientId);
}

async function storedMeasurements(
  facility: Facility,
  patientId: string,
): Promise<HealthMeasurements> {
  const asOf = dayInIndia();
  const readings = await db.healthMeasurements
    .where('[tenantId+facilityId+patientId]')
    .equals([facility.tenantId, facility.id, patientId])
    .filter(({ day }) => day <= asOf)
    .toArray();
  return {
    asOf,
    readings: readings.map(
      ({ tenantId: _tenant, facilityId: _facility, patientId: _patient, ...reading }) => reading,
    ),
  };
}

export async function clinicalMeasurements(
  facility: Facility,
  session: Session,
  encounterId: string,
): Promise<ClinicalHealthMeasurements> {
  const { encounter } = await assignedEncounter(facility, session, encounterId);
  const [stored, history] = await Promise.all([
    storedMeasurements(facility, encounter.patientId),
    signedHistory(facility, encounter.patientId, Infinity),
  ]);
  const charts = await db.outpatientCharts.bulkGet(history.map(({ id }) => id));
  const readings: ClinicalHealthMeasurement[] = stored.readings.map((reading) => ({
    ...reading,
    source: 'Demo measurement',
  }));
  for (const [index, visit] of history.entries()) {
    const chart = charts[index];
    if (chart?.facilityId !== facility.id || chart.savedAt > visit.signedAt) continue;
    const { pulse, temperature, systolic, diastolic } = chart.vitals;
    const context = {
      day: dayInIndia(chart.savedAt),
      recordedAt: chart.savedAt,
      source: 'Signed visit chart',
    } as const;
    if (pulse !== undefined)
      readings.push({ ...context, id: visit.id + '-pulse', metric: 'pulse', value: pulse });
    if (temperature !== undefined)
      readings.push({
        ...context,
        id: visit.id + '-temperature',
        metric: 'temperature',
        value: temperature,
      });
    if (systolic !== undefined && diastolic !== undefined)
      readings.push({
        ...context,
        id: visit.id + '-pressure',
        metric: 'pressure',
        value: systolic,
        diastolic,
      });
  }
  return { asOf: stored.asOf, readings };
}
