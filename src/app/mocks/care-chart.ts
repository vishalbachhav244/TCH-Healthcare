import {
  dietTypes,
  doseOutcomes,
  frequencies,
  homePlans,
  type CareChart,
} from '../domain/care-chart';
import type { Facility, Session } from '../domain/operations';
import type { WardRole } from '../domain/ward-care';
import { ApiError } from './access';
import { db } from './database';
import { assignedPatient } from './ward-care';

const empty = (facility: Facility, admissionId: string): CareChart => ({
  admissionId,
  facilityId: facility.id,
  version: 0,
  diet: '',
  medicines: [],
  doses: [],
});

export async function careChart(
  facility: Facility,
  session: Session,
  role: WardRole,
  admissionId: string,
) {
  await assignedPatient(facility, session, role, admissionId);
  return (await db.careCharts.get(admissionId)) ?? empty(facility, admissionId);
}

function text(payload: Record<string, unknown>, key: string, max: number) {
  const value = payload[key];
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

export async function careChartCommand(
  facility: Facility,
  session: Session,
  role: WardRole,
  payload: Record<string, unknown>,
) {
  const admissionId = text(payload, 'admissionId', 100);
  const chart = await careChart(facility, session, role, admissionId);
  if (payload['version'] !== String(chart.version))
    throw new ApiError(409, 'This chart changed. Reopen it and try again.');
  const action = payload['action'];
  const physician = role === 'inpatient-physician';
  // Doctors order and reconcile; nurses record what was given.
  if (physician === (action === 'dose'))
    throw new ApiError(403, 'This step belongs to a different ward role.');
  const medicine = chart.medicines.find((item) => item.id === payload['medicineId']);
  if (action === 'diet') {
    const diet = dietTypes.find((item) => item === payload['diet']);
    if (!diet) throw new ApiError(422, 'Choose a diet.');
    chart.diet = diet;
  } else if (action === 'order') {
    const name = text(payload, 'name', 80);
    const dose = text(payload, 'dose', 40);
    const frequency = frequencies.find((item) => item === payload['frequency']);
    if (!name || !dose || !frequency)
      throw new ApiError(422, 'Enter the medicine, dose and frequency.');
    if (
      chart.medicines.some(
        (item) => !item.stoppedAt && item.name.toLowerCase() === name.toLowerCase(),
      )
    )
      throw new ApiError(409, 'This medicine is already on the chart.');
    chart.medicines.push({
      id: crypto.randomUUID(),
      name,
      dose,
      frequency,
      orderedBy: session.name,
      orderedAt: Date.now(),
    });
  } else {
    if (!medicine || medicine.stoppedAt)
      throw new ApiError(409, 'This medicine is no longer active.');
    if (action === 'stop') medicine.stoppedAt = Date.now();
    else if (action === 'home') {
      const home = homePlans.find((item) => item === payload['home']);
      if (!home) throw new ApiError(422, 'Choose what happens at discharge.');
      medicine.home = home;
    } else if (action === 'dose') {
      const outcome = doseOutcomes.find((item) => item === payload['outcome']);
      const note = text(payload, 'note', 200);
      if (!outcome) throw new ApiError(422, 'Choose what happened.');
      if (outcome !== 'Given' && !note) throw new ApiError(422, 'Say why the dose was not given.');
      chart.doses.push({
        id: crypto.randomUUID(),
        medicineId: medicine.id,
        outcome,
        note,
        by: session.name,
        at: Date.now(),
      });
    } else throw new ApiError(422, 'Unknown chart action.');
  }
  chart.version += 1;
  await db.careCharts.put(chart);
  return admissionId;
}

/** A starting chart for each admitted patient who has a ward team in the demo data. */
export function seedCareChart(admissionId: string, facilityId: string, n: number): CareChart {
  const at = Date.now() - 20 * 3_600_000;
  const base = { orderedBy: 'Dr. Mira Desai', orderedAt: at };
  return {
    admissionId,
    facilityId,
    version: 1,
    diet: dietTypes[n % 4],
    medicines: [
      { id: 'm1', name: 'Paracetamol', dose: '500 mg', frequency: 'Three times daily', ...base },
      { id: 'm2', name: 'Pantoprazole', dose: '40 mg', frequency: 'Once daily', ...base },
    ],
    doses: [
      {
        id: 'd1',
        medicineId: 'm1',
        outcome: 'Given',
        note: '',
        by: 'Neha Pillai',
        at: at + 7_200_000,
      },
    ],
  };
}
