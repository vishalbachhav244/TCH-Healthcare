import type { PatientInvitation } from '../domain/registration';

export const patientInvitations: PatientInvitation[] = [
  {
    id: '1fc28500-bf2d-4d90-988e-8b990cb04f02',
    code: 'H4K9-M7Q2-V6N3',
    facilityId: 'mer-central',
    tenantId: 'meridian',
    patientIndex: 20_001,
  },
  {
    id: 'd612280b-1223-427c-ad12-3a1d1cf0b23b',
    code: 'T8L3-R6P7-K4V2',
    facilityId: 'mer-north',
    tenantId: 'meridian',
    patientIndex: 20_002,
  },
  {
    id: '78609f1a-ecb6-4ab2-a875-40d206e2bf8a',
    code: 'B7Q4-N2H8-P5R3',
    facilityId: 'sunrise',
    tenantId: 'sunrise',
    patientIndex: 20_001,
  },
];
