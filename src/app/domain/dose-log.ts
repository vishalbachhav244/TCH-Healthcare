/**
 * Records which medicines a patient marked as taken on a day. This is a personal reminder,
 * not a clinical administration record.
 */
export abstract class DoseLog {
  abstract taken(patientKey: string, day: string): readonly string[];
  abstract save(patientKey: string, day: string, medicationIds: readonly string[]): void;
}
