import {
  outpatientNoteFields,
  outpatientVitalFields,
  type OutpatientChart,
  type OutpatientChartView,
} from '../domain/outpatient-chart';
import type { Facility, Session } from '../domain/operations';
import { ApiError } from './access';
import { assignedEncounter } from './continuity';
import { db } from './database';

export async function outpatientChart(
  facility: Facility,
  session: Session,
  encounterId: string,
): Promise<OutpatientChartView> {
  const { encounter, visit } = await assignedEncounter(facility, session, encounterId);
  const chart = await db.outpatientCharts.get(encounter.id);
  return {
    chart: chart?.facilityId === facility.id ? chart : null,
    editable: encounter.signedAt === undefined && visit.status === 'In consultation',
  };
}

export async function saveOutpatientChart(
  facility: Facility,
  session: Session,
  encounterId: string,
  payload: Record<string, unknown>,
) {
  const current = await outpatientChart(facility, session, encounterId);
  if (!current.editable)
    throw new ApiError(409, 'The consultation is signed and its chart is locked.');
  const version = current.chart?.version ?? 0;
  if (payload['expectedVersion'] !== version)
    throw new ApiError(409, 'This chart changed in another session. Reopen the draft to continue.');

  const rawNotes = payload['notes'];
  const rawVitals = payload['vitals'];
  if (!rawNotes || typeof rawNotes !== 'object' || !rawVitals || typeof rawVitals !== 'object')
    throw new ApiError(422, 'Enter valid chart notes and observations.');
  const notes: OutpatientChart['notes'] = { chiefConcern: '', assessment: '', plan: '' };
  for (const { key, label, max } of outpatientNoteFields) {
    const value = (rawNotes as Record<string, unknown>)[key];
    if (typeof value !== 'string' || value.trim().length > max)
      throw new ApiError(422, label + ' must contain no more than ' + max + ' characters.');
    notes[key] = value.trim();
  }
  const vitals: OutpatientChart['vitals'] = {};
  for (const { key, label, min, max, step } of outpatientVitalFields) {
    const value = (rawVitals as Record<string, unknown>)[key];
    if (value === null || value === undefined) continue;
    if (
      typeof value !== 'number' ||
      !Number.isFinite(value) ||
      value < min ||
      value > max ||
      (step === 1 && !Number.isInteger(value))
    ) {
      throw new ApiError(422, 'Check the value and units for ' + label.toLowerCase() + '.');
    }
    vitals[key] = value;
  }
  if (
    (vitals.systolic === undefined) !== (vitals.diastolic === undefined) ||
    (vitals.systolic !== undefined &&
      vitals.diastolic !== undefined &&
      vitals.systolic <= vitals.diastolic)
  ) {
    throw new ApiError(422, 'Enter both blood pressure values with systolic above diastolic.');
  }
  if (!Object.values(notes).some(Boolean) && !Object.keys(vitals).length)
    throw new ApiError(422, 'Enter a note or observation before saving the chart.');
  await db.outpatientCharts.put({
    encounterId,
    facilityId: facility.id,
    version: version + 1,
    savedAt: Date.now(),
    notes,
    vitals,
  });
}
