import type { HealthMeasurements } from '../domain/health-measurements';
import { dayInIndia, type Facility, type Session } from '../domain/operations';
import { ApiError, patientSubject } from './access';
import { db } from './database';

export async function patientMeasurements(
  facility: Facility,
  session: Session,
): Promise<HealthMeasurements> {
  const patientId = patientSubject(session);
  const patient = await db.patients.get(patientId);
  if (patient?.tenantId !== facility.tenantId)
    throw new ApiError(404, 'Patient profile unavailable.');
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
