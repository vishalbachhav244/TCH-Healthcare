import { shiftDay } from '../domain/operations';

/** Yesterday's and earlier no-shows so the follow-up list has something to work through. */
export function seedMissed(today: string, facilityId: string, patientIds: string[]) {
  return patientIds.map((patientId, i) => ({
    id: `${facilityId}-MISSED-${i + 1}`,
    facilityId,
    patientId,
    practitionerId: `${facilityId}-DR-${i + 2}`,
    day: shiftDay(today, -(i + 1)),
    time: '17:00',
    channel: 'Scheduled' as const,
    status: 'No show' as const,
  }));
}
