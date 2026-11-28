export const accountPattern = /^[a-z][a-z0-9]{0,23}$/;
export const registrationAccountPattern = /^[a-z][a-z0-9]{2,23}$/;
export const patientInvitationPattern = /^[A-Z0-9]{4}(?:-[A-Z0-9]{4}){2}$/i;
export const invitationDurations = [24, 168] as const;
export const invitationPageSize = 25;
export type InvitationDuration = (typeof invitationDurations)[number];

export interface PatientRegistration {
  account: string;
  password: string;
  facilityId: string;
  invitation: string;
}

export interface PatientEnrollmentAccount {
  account: string;
  facilityId: string;
  tenantId: string;
  patientId: string;
  salt: number[];
  verifier: string;
  recoveryDigest?: string;
}

export interface PatientInvitation {
  id: string;
  code: string;
  facilityId: string;
  tenantId: string;
  patientIndex: number;
  claimedAt?: number;
  issuedAt?: number;
  expiresAt?: number;
  revokedAt?: number;
}

export type InvitationStatus = 'Available' | 'Claimed' | 'Expired' | 'Revoked';

export interface InvitationEntry {
  id: string;
  status: InvitationStatus;
  issuedAt?: number;
  expiresAt?: number;
}

export interface InvitationRegister {
  enrollmentEnabled: boolean;
  entries: InvitationEntry[];
  total: number;
}

export interface IssuedInvitation {
  id: string;
  code: string;
  expiresAt: number;
}
