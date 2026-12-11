import type { BackgroundRecord } from '../domain/patient-record';

/** Starting family history and immunizations for the demo clinician's patients. */
export function seedBackground(facilityId: string, patientIds: string[]): BackgroundRecord[] {
  const day = 86_400_000;
  return patientIds.flatMap((patientId, i) => {
    const base = { facilityId, patientId, recordedBy: 'Dr. Nandita Rao' };
    const rows: BackgroundRecord[] = [
      {
        ...base,
        id: 'BG-I-' + patientId,
        kind: 'Immunization',
        title: i % 2 ? 'Influenza vaccine' : 'Tetanus booster',
        detail: 'Reported by the patient',
        at: Date.now() - (120 + (i % 200)) * day,
      },
    ];
    if (i % 2 === 0)
      rows.push({
        ...base,
        id: 'BG-F-' + patientId,
        kind: 'Family history',
        title: i % 4 ? 'High blood pressure' : 'Type 2 diabetes',
        detail: i % 3 ? 'Mother' : 'Father',
        at: Date.now() - 200 * day,
      });
    return rows;
  });
}
