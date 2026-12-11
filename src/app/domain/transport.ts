export const transportDestinations = {
  'Internal transfer': ['Diagnostics', 'Procedure suite'],
  'Ambulance transfer': ['External facility'],
} as const;

export const transportKinds = ['Internal transfer', 'Ambulance transfer'] as const;
export const transportStatuses = [
  'Requested',
  'Dispatched',
  'In transit',
  'Completed',
  'Cancelled',
] as const;
export type TransportKind = (typeof transportKinds)[number];
export type TransportStatus = (typeof transportStatuses)[number];
export type TransportAction = 'dispatch' | 'pickup' | 'complete' | 'cancel';

/** Quarter-hour times for planning a trip ahead, in IST. */
export const plannedTimes = Array.from(
  { length: 96 },
  (_, slot) =>
    `${String(Math.floor(slot / 4)).padStart(2, '0')}:${String((slot % 4) * 15).padStart(2, '0')}`,
);
export const plannedDays = 7;

export interface TransportFields {
  admissionId: string;
  admissionVersion: number;
  kind: TransportKind;
  destination: string;
  /** Leave both out to ask for the trip now. */
  plannedDay?: string;
  plannedTime?: string;
}

export interface TransportUnit {
  id: string;
  facilityId: string;
  label: string;
  kind: TransportKind;
}

export interface TransportRequest extends Omit<
  TransportFields,
  'admissionVersion' | 'plannedDay' | 'plannedTime'
> {
  id: string;
  /** When the trip is planned to leave, as a timestamp. Unset for a trip needed now. */
  plannedFor?: number;
  facilityId: string;
  patientId: string;
  pickupBedId: string;
  status: TransportStatus;
  unitId?: string;
  version: number;
  requestedAt: number;
  changedAt: number;
  changedBy: string;
}

export interface TransportSubject {
  id: string;
  name: string;
}

export interface TransportOption {
  admissionId: string;
  version: number;
  patient: TransportSubject;
  pickup: string;
}

export interface TransportRow extends TransportRequest {
  patient: TransportSubject;
  pickup: string;
  pickupCurrent: boolean;
  unitLabel?: string;
}

export interface TransportData {
  admissions: TransportOption[];
  trips: TransportRow[];
  units: (TransportUnit & { available: boolean })[];
}

export function openTrip(trip: Pick<TransportRequest, 'status'>) {
  return trip.status !== 'Completed' && trip.status !== 'Cancelled';
}

export function tripUsesUnit(trip: Pick<TransportRequest, 'status'>) {
  return trip.status === 'Dispatched' || trip.status === 'In transit';
}
