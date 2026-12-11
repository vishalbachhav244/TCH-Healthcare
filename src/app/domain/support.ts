import type { Bed } from './operations';

export const supportRequests = {
  CSSD: ['Sterile set delivery', 'Used set collection'],
  Dietary: ['Meal trolley delivery', 'Meal trolley collection'],
} as const;

export const supportServices = ['Housekeeping', 'CSSD', 'Dietary'] as const;
export const supportStatuses = ['Queued', 'In progress', 'Completed', 'Cancelled'] as const;
export type SupportStatus = (typeof supportStatuses)[number];
export type SupportAction = 'start' | 'complete' | 'cancel';
export type SupportService = (typeof supportServices)[number];
export type RequestedService = keyof typeof supportRequests;

export interface SupportFields {
  service: RequestedService;
  location: string;
  request: string;
}

type SupportDetails =
  | { service: 'Housekeeping'; bedId: string; activeBedId?: string; request: 'Prepare bed' }
  | { service: RequestedService; request: (typeof supportRequests)[RequestedService][number] };

export type SupportTask = SupportDetails & {
  id: string;
  facilityId: string;
  location: string;
  status: SupportStatus;
  version: number;
  requestedAt: number;
  changedAt: number;
  changedBy?: string;
  /** Who picked the task up, and when. Kept after completion. */
  startedBy?: string;
  startedAt?: number;
};

export type SupportRow = SupportTask & { bed?: Pick<Bed, 'label' | 'ward'> };

export interface SupportData {
  locations: string[];
  tasks: SupportRow[];
}

/** Average minutes from request to ready for beds finished in the last thirty days. */
export function bedTurnaround(
  tasks: readonly Pick<SupportTask, 'service' | 'status' | 'requestedAt' | 'changedAt'>[],
  now: number,
): { minutes: number; beds: number } | undefined {
  const done = tasks.filter(
    (task) =>
      task.service === 'Housekeeping' &&
      task.status === 'Completed' &&
      now - task.changedAt <= 30 * 86_400_000 &&
      task.changedAt >= task.requestedAt,
  );
  if (!done.length) return undefined;
  const total = done.reduce((sum, task) => sum + (task.changedAt - task.requestedAt), 0);
  return { minutes: Math.round(total / done.length / 60_000), beds: done.length };
}

export function openSupportTask(task: Pick<SupportTask, 'status'>) {
  return task.status === 'Queued' || task.status === 'In progress';
}
