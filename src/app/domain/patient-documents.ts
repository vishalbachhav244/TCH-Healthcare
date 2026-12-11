import type { Specialty } from './operations';

export type DocumentFormat = 'PDF' | 'TXT';
export type DocumentStatus = 'Available' | 'Withdrawn';
export type DocumentFixture =
  | 'synthetic-referral-v1'
  | 'synthetic-visit-preparation-v1'
  | 'synthetic-external-report-v1'
  | 'synthetic-vaccination-record-v1'
  | 'synthetic-coverage-card-v1'
  | 'synthetic-prior-visit-v1';

export const documentUploadLimit = 5;
export const documentUploadByteLimit = 64 * 1024;

export type DocumentUpload = Pick<DocumentFile, 'data' | 'format'>;

export interface DocumentUploadResult {
  ids: string[];
}

interface DocumentRecord {
  id: string;
  facilityId: string;
  patientId: string;
  status: DocumentStatus;
  addedAt: number;
  changedAt: number;
  version: number;
}

export type PatientDocument = DocumentRecord &
  (
    | {
        origin: 'Patient upload';
        fixture: DocumentFixture;
        /** Named when the patient brought the record from another provider. Never verified. */
        provider?: string;
      }
    | {
        origin: 'Facility release';
        encounterId: string;
        clinician: string;
        day: string;
        time: string;
        specialty: Specialty;
      }
  );

export interface DocumentSummary {
  id: string;
  title: string;
  format: DocumentFormat;
  origin: PatientDocument['origin'];
  status: DocumentStatus;
  addedAt: number;
  version: number;
  clinician?: string;
  provider?: string;
}

export interface DocumentFile {
  filename: string;
  format: DocumentFormat;
  data: string;
}

export interface DocumentSample extends DocumentFile {
  title: string;
}

export interface DocumentDetail extends DocumentSummary {
  body: string[];
  file: DocumentFile;
  source: string;
}

export interface PatientDocuments {
  documents: DocumentSummary[];
  samples: DocumentSample[];
}
