export type PatientNotificationTarget = 'visits' | 'records';

export interface PatientNotification {
  id: string;
  title: string;
  target: PatientNotificationTarget;
  occurredAt: number;
  readAt?: number;
}

export interface PatientNotificationReceipt {
  facilityId: string;
  patientId: string;
  notificationId: string;
  readAt: number;
}

export type PatientNotificationRead = { action: 'read'; id: string } | { action: 'read-all' };
