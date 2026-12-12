import { seedMissed } from './missed-seed';
import type { BackgroundRecord } from '../domain/patient-record';
import { seedBackground } from './patient-record-seed';
import type { BillingAdjustment } from '../domain/billing-extras';
import type { CareChart } from '../domain/care-chart';
import { seedCareChart } from './care-chart';
import type { Addendum, Referral } from '../domain/opd';
import { clinicHistory } from './clinic-history';
import type { ResultReview } from '../domain/doctor-workspace';
import type { VisitBrief } from '../domain/clinical-day';
import { clinicDay } from './clinic-seed';
import Dexie, { type EntityTable } from 'dexie';
import type { HealthHistoryRecord } from '../domain/health-history';
import type { HealthMeasurementRecord } from '../domain/health-measurements';
import type { OutpatientChart } from '../domain/outpatient-chart';
import type { PortalPaymentAttempt } from '../domain/portal';
import type {
  PatientNotificationPreferenceRecord,
  PatientNotificationReceipt,
} from '../domain/patient-notifications';
import {
  dayInIndia,
  type Admission,
  type Alert,
  type Appointment,
  type Bed,
  type DomainEvent,
  type Encounter,
  type Facility,
  type Invoice,
  type Patient,
  type Payment,
  type Practitioner,
  type Session,
  type Ticket,
} from '../domain/operations';
import { facilities, organisations, seed } from './seed';
import { labFixtures, type LabOrder } from '../domain/diagnostics';
import type { Organisation } from '../domain/platform';
import type { StaffMembership } from '../domain/access';
import {
  examplePatientId,
  initialFamilyRelationship,
  initialStaff,
  patientFacility,
} from './accounts';
import type { Prescription, StockLot, StockMovement } from '../domain/pharmacy';
import { openingStock, pharmacyFixtures, type LegacyDispensingMovement } from './pharmacy-seed';
import type { PlatformIncident } from '../domain/platform-operations';
import type {
  ConsentGrant,
  Connector,
  ExchangeAuditEntry,
  MatchingCode,
  RecordRequest,
} from '../domain/interoperability';
import { initialConnectors, initialSharingReport } from './interoperability-seed';
import type { PatientProfile } from '../domain/patient-profile';
import { seedPatientProfiles } from './patient-profile-seed';
import { enrichSeededLabOrder } from './laboratory-results';
import type { ClinicalReview, QualityCase } from '../domain/governance';
import type { ScheduleException, WaitlistEntry } from '../domain/scheduling';
import type { FollowUpRequest } from '../domain/continuity';
import type {
  NursingTask,
  WardAssignment,
  WardObservation,
  WardOrder,
  WardRound,
} from '../domain/ward-care';
import { initialQualityCases } from './governance-seed';
import { initialWardAssignments } from './ward-seed';
import type { EmergencyCase, IcuReview, IcuStepDown, TheatreCase } from '../domain/acute-care';
import type { BedStay, DischargePlan, InpatientAccount } from '../domain/discharge';
import { initialBedStays } from '../domain/bed-charges';
import type { BloodRequest, BloodUnit } from '../domain/blood-bank';
import type { ImagingOrder } from '../domain/radiology';
import type { CollectionClose, CollectionReopen, RefundDecision } from '../domain/finance';
import type { InsuranceClaim, InsuranceCoverage } from '../domain/insurance';
import type {
  GoodsReceipt,
  PurchaseOrder,
  Requisition,
  StockCountRequest,
  Supplier,
} from '../domain/procurement';
import { initialSuppliers } from './procurement-seed';
import type { StaffShift } from '../domain/workforce';
import type { BiomedicalAsset, MaintenanceOrder } from '../domain/biomedical';
import type { SupportTask } from '../domain/support';
import type { TransportRequest, TransportUnit } from '../domain/transport';
import type { Campaign, EngagementPermission, Enquiry } from '../domain/engagement';
import type { DocumentationDraft, FacilityDocumentationPolicy } from '../domain/intelligence';
import type { PatientDocument } from '../domain/patient-documents';
import type { FamilyLinkCode, FamilyPass, FamilyRelationship } from '../domain/family-access';
import type { PatientEnrollmentAccount, PatientInvitation } from '../domain/registration';
import { patientInvitations } from './enrollment-fixtures';
import { initialBedPreparations, initialTransportUnits } from './support-seed';
import { initialEquipment } from './biomedical-seed';
import { diagnosticMemberships, initialBloodUnits, initialImagingOrders } from './diagnostics-seed';
import { initialHealthMeasurements } from './health-measurement-seed';
import { seedTodayClinic } from './today-clinic';

export const db = new Dexie('truecare-evaluation-v1') as Dexie & {
  patients: EntityTable<Patient, 'id'>;
  patientAccounts: EntityTable<PatientEnrollmentAccount, 'account'>;
  patientInvitations: EntityTable<PatientInvitation, 'code'>;
  practitioners: EntityTable<Practitioner, 'id'>;
  appointments: EntityTable<Appointment, 'id'>;
  tickets: EntityTable<Ticket, 'id'>;
  encounters: EntityTable<Encounter, 'id'>;
  beds: EntityTable<Bed, 'id'>;
  admissions: EntityTable<Admission, 'id'>;
  labOrders: EntityTable<LabOrder, 'id'>;
  facilities: EntityTable<Facility, 'id'>;
  memberships: EntityTable<StaffMembership, 'id'>;
  addenda: EntityTable<Addendum, 'id'>;
  careCharts: EntityTable<CareChart, 'admissionId'>;
  billingAdjustments: EntityTable<BillingAdjustment, 'id'>;
  backgroundRecords: EntityTable<BackgroundRecord, 'id'>;
  stockCountRequests: EntityTable<StockCountRequest, 'id'>;
  referrals: EntityTable<Referral, 'id'>;
  prescriptions: EntityTable<Prescription, 'id'>;
  stockLots: EntityTable<StockLot, 'id'>;
  stockMovements: EntityTable<StockMovement, 'id'>;
  refundDecisions: EntityTable<RefundDecision, 'movementId'>;
  collectionCloses: EntityTable<CollectionClose, 'id'>;
  collectionReopens: EntityTable<CollectionReopen, 'id'>;
  insuranceCoverages: EntityTable<InsuranceCoverage, 'id'>;
  insuranceClaims: EntityTable<InsuranceClaim, 'id'>;
  suppliers: EntityTable<Supplier, 'id'>;
  supplyRequisitions: EntityTable<Requisition, 'id'>;
  purchaseOrders: EntityTable<PurchaseOrder, 'id'>;
  goodsReceipts: EntityTable<GoodsReceipt, 'id'>;
  staffShifts: EntityTable<StaffShift, 'id'>;
  biomedicalAssets: EntityTable<BiomedicalAsset, 'id'>;
  maintenanceOrders: EntityTable<MaintenanceOrder, 'id'>;
  supportTasks: EntityTable<SupportTask, 'id'>;
  transportUnits: EntityTable<TransportUnit, 'id'>;
  transportRequests: EntityTable<TransportRequest, 'id'>;
  campaigns: EntityTable<Campaign, 'id'>;
  engagementPermissions: EntityTable<EngagementPermission, 'id'>;
  enquiries: EntityTable<Enquiry, 'id'>;
  automationPolicies: EntityTable<FacilityDocumentationPolicy, 'facilityId'>;
  documentationDrafts: EntityTable<DocumentationDraft, 'id'>;
  patientDocuments: EntityTable<PatientDocument, 'id'>;
  patientProfiles: EntityTable<PatientProfile, 'patientId'>;
  familyRelationships: EntityTable<FamilyRelationship, 'id'>;
  familyCodes: EntityTable<FamilyLinkCode, 'code'>;
  familyPasses: EntityTable<FamilyPass, 'code'>;
  platformIncidents: EntityTable<PlatformIncident, 'id'>;
  connectors: EntityTable<Connector, 'id'>;
  matchingCodes: EntityTable<MatchingCode, 'code'>;
  recordRequests: EntityTable<RecordRequest, 'id'>;
  consentGrants: EntityTable<ConsentGrant, 'requestId'>;
  exchangeAudit: EntityTable<ExchangeAuditEntry, 'id'>;
  clinicalReviews: EntityTable<ClinicalReview, 'reportId'>;
  qualityCases: EntityTable<QualityCase, 'id'>;
  waitlist: EntityTable<WaitlistEntry, 'id'>;
  scheduleExceptions: EntityTable<ScheduleException, 'id'>;
  followUps: EntityTable<FollowUpRequest, 'id'>;
  wardAssignments: EntityTable<WardAssignment, 'admissionId'>;
  wardRounds: EntityTable<WardRound, 'id'>;
  wardOrders: EntityTable<WardOrder, 'id'>;
  nursingTasks: EntityTable<NursingTask, 'id'>;
  wardObservations: EntityTable<WardObservation, 'id'>;
  emergencyCases: EntityTable<EmergencyCase, 'id'>;
  icuReviews: EntityTable<IcuReview, 'id'>;
  icuStepDowns: EntityTable<IcuStepDown, 'id'>;
  theatreCases: EntityTable<TheatreCase, 'id'>;
  bedStays: EntityTable<BedStay, 'id'>;
  dischargePlans: EntityTable<DischargePlan, 'admissionId'>;
  inpatientAccounts: EntityTable<InpatientAccount, 'admissionId'>;
  imagingOrders: EntityTable<ImagingOrder, 'id'>;
  bloodRequests: EntityTable<BloodRequest, 'id'>;
  bloodUnits: EntityTable<BloodUnit, 'id'>;
  organisations: EntityTable<Organisation, 'id'>;
  invoices: EntityTable<Invoice, 'id'>;
  payments: EntityTable<Payment, 'id'>;
  alerts: EntityTable<Alert, 'id'>;
  sessions: EntityTable<Session, 'token'>;
  metadata: EntityTable<{ key: string; value: string }, 'key'>;
  events: EntityTable<DomainEvent & { id: string }, 'id'>;
  healthHistory: EntityTable<HealthHistoryRecord, 'id'>;
  healthMeasurements: EntityTable<HealthMeasurementRecord, 'id'>;
  outpatientCharts: EntityTable<OutpatientChart, 'encounterId'>;
  visitBriefs: EntityTable<VisitBrief, 'appointmentId'>;
  resultReviews: EntityTable<ResultReview, 'id'>;
  portalPaymentAttempts: EntityTable<PortalPaymentAttempt & { invoiceId: string }, 'id'>;
  patientNotificationReceipts: Dexie.Table<PatientNotificationReceipt, [string, string, string]>;
  patientNotificationPreferences: Dexie.Table<
    PatientNotificationPreferenceRecord,
    [string, string]
  >;
};

db.version(1).stores({
  patients: 'id, tenantId',
  practitioners: 'id, facilityId',
  appointments: 'id, facilityId, [facilityId+day], [facilityId+practitionerId+day+time], &pass',
  tickets: 'id, facilityId, &appointmentId',
  encounters: 'id, facilityId, &appointmentId',
  beds: 'id, facilityId',
  invoices: 'id, facilityId, [facilityId+day], &encounterId',
  payments: 'id, invoiceId, day',
  alerts: 'id, facilityId',
  sessions: 'token, expiresAt',
  metadata: 'key',
  events: 'id, facilityId, occurredAt',
});

db.version(2)
  .stores({ admissions: 'id, facilityId, [facilityId+patientId], bedId' })
  .upgrade(async (transaction) => {
    const date = (await transaction.table('metadata').get('referenceDay')) as
      | { value: string }
      | undefined;
    if (date) await transaction.table('admissions').bulkAdd(seed(date.value).admissions);
  });

db.version(3)
  .stores({ labOrders: 'id, facilityId, encounterId, patientId, orderedAt' })
  .upgrade(async (transaction) => {
    const encounters = await transaction.table<Encounter, string>('encounters').toArray();
    await transaction.table('labOrders').bulkAdd(labFixtures(encounters));
  });

const initialFacilities = facilities.map((facility) => ({ ...facility, configurationVersion: 1 }));

function initialPlatformActivity(day: string) {
  const time = Date.parse(day + 'T07:30:00+05:30');
  return organisations.map((row, index) => ({
    id: `admin-provision-${row.id}`,
    entityId: row.id,
    facilityId: 'platform',
    type: 'OrganisationCreated' as const,
    actor: 'platform',
    occurredAt: time - (index + 1) * 86_400_000,
  }));
}

db.version(4)
  .stores({ facilities: 'id, tenantId', organisations: 'id, &name' })
  .upgrade(async (transaction) => {
    await transaction.table('facilities').bulkAdd(initialFacilities);
    await transaction.table('organisations').bulkAdd(organisations);
    const date = await transaction
      .table<{ key: string; value: string }, string>('metadata')
      .get('referenceDay');
    if (date) await transaction.table('events').bulkAdd(initialPlatformActivity(date.value));
  });

let initialization: Promise<void> | undefined;

db.version(5)
  .stores({})
  .upgrade(async (transaction) => {
    const orders = transaction.table<Omit<LabOrder, 'finding'> & { finding?: string }, string>(
      'labOrders',
    );
    await orders
      .filter((row) => row.finding === 'Result recorded within fixture range')
      .modify({ finding: 'Result within reference range' });
  });

db.version(6)
  .stores({ memberships: 'id, account, facilityId' })
  .upgrade((transaction) => transaction.table('memberships').bulkAdd(initialStaff));

db.version(7)
  .stores({})
  .upgrade(async (transaction) => {
    const memberships = transaction.table<StaffMembership, string>('memberships');
    for (const grant of initialStaff.filter((row) => row.account === 'network')) {
      if (!(await memberships.get(grant.id))) await memberships.add(grant);
    }
  });

db.version(8)
  .stores({
    prescriptions: 'id, facilityId, encounterId',
    stockLots: 'id, facilityId',
    stockMovements: 'id, facilityId, &prescriptionId',
    invoices: 'id, facilityId, [facilityId+day], encounterId, &prescriptionId',
  })
  .upgrade(async (transaction) => {
    const date = await transaction
      .table<{ key: string; value: string }, string>('metadata')
      .get('referenceDay');
    if (!date) return;
    const encounters = await transaction.table<Encounter, string>('encounters').toArray();
    const pharmacy = pharmacyFixtures(initialFacilities, encounters, date.value);
    await transaction.table('stockLots').bulkAdd(pharmacy.lots);
    await transaction.table('prescriptions').bulkAdd(pharmacy.prescriptions);
    const membership = initialStaff.find((item) => item.account === 'pharmacy');
    if (membership && !(await transaction.table('memberships').get(membership.id))) {
      await transaction.table('memberships').add(membership);
    }
  });

function initialIncidents(day: string): PlatformIncident[] {
  const time = Date.parse(day + 'T08:15:00+05:30');
  return [
    {
      id: 'ops-queue-sync',
      title: 'Queue display update delayed',
      service: 'Queue display',
      priority: 'High',
      status: 'Open',
      version: 1,
      createdAt: time,
      updatedAt: time,
    },
    {
      id: 'ops-facility-review',
      title: 'Review facility activation history',
      service: 'Facility configuration',
      priority: 'Normal',
      status: 'Investigating',
      version: 2,
      createdAt: time - 86_400_000,
      updatedAt: time - 1_800_000,
    },
  ];
}

db.version(9)
  .stores({ platformIncidents: 'id, updatedAt' })
  .upgrade(async (transaction) => {
    const date = await transaction
      .table<{ key: string; value: string }, string>('metadata')
      .get('referenceDay');
    if (date) await transaction.table('platformIncidents').bulkAdd(initialIncidents(date.value));
  });

db.version(10)
  .stores({
    connectors: 'id, facilityId, recipientAccount',
    matchingCodes: 'code, [patientId+connectorId], expiresAt',
    recordRequests: 'id, patientId, connectorId',
    exchangeAudit: 'id, requestId, occurredAt',
  })
  .upgrade(async (transaction) => {
    const date = await transaction
      .table<{ key: string; value: string }, string>('metadata')
      .get('referenceDay');
    if (!date) return;
    await transaction.table('connectors').bulkAdd(initialConnectors);
    const encounters = await transaction.table<Encounter, string>('encounters').toArray();
    await transaction.table('labOrders').bulkAdd(initialSharingReport(encounters));
  });

db.version(11)
  .stores({ clinicalReviews: 'reportId, facilityId', qualityCases: 'id, facilityId' })
  .upgrade(async (transaction) => {
    const date = await transaction
      .table<{ key: string; value: string }, string>('metadata')
      .get('referenceDay');
    if (date) await transaction.table('qualityCases').bulkAdd(initialQualityCases(date.value));
    const memberships = transaction.table<StaffMembership, string>('memberships');
    for (const grant of initialStaff.filter(
      (item) => item.account === 'medicaldirector' || item.account === 'quality',
    )) {
      if (!(await memberships.get(grant.id))) await memberships.add(grant);
    }
  });

db.version(12)
  .stores({ consentGrants: 'requestId' })
  .upgrade(async (transaction) => {
    type PreviousRequest = RecordRequest & {
      reportId?: string;
      reportVersion?: number;
      expiresAt?: number;
    };
    const requests = transaction.table<PreviousRequest, string>('recordRequests');
    const grants: ConsentGrant[] = [];
    await requests.toCollection().modify((request) => {
      if (
        request.reportId &&
        request.reportVersion !== undefined &&
        request.expiresAt !== undefined
      ) {
        grants.push({
          requestId: request.id,
          record: {
            kind: 'Laboratory report',
            id: request.reportId,
            version: request.reportVersion,
          },
          expiresAt: request.expiresAt,
          revoked: request.status === 'Revoked',
        });
      }
      delete request.reportId;
      delete request.reportVersion;
      delete request.expiresAt;
    });
    await transaction.table<ConsentGrant, string>('consentGrants').bulkAdd(grants);
  });

db.version(13).stores({
  waitlist: 'id, [facilityId+day]',
  scheduleExceptions: 'id, [facilityId+day], [facilityId+practitionerId+day]',
});

db.version(14).stores({
  encounters: 'id, facilityId, &appointmentId, [facilityId+patientId]',
  followUps: 'id, [facilityId+patientId], encounterId, &appointmentId',
});

db.version(15)
  .stores({
    wardAssignments: 'admissionId, facilityId',
    wardRounds: 'id, admissionId',
    wardOrders: 'id, admissionId',
    nursingTasks: 'id, admissionId, &orderId',
    wardObservations: 'id, admissionId',
  })
  .upgrade(async (transaction) => {
    const admissions = await transaction.table<Admission, string>('admissions').toArray();
    await transaction.table('wardAssignments').bulkAdd(initialWardAssignments(admissions));
    const memberships = transaction.table<StaffMembership, string>('memberships');
    for (const grant of initialStaff.filter(
      (row) => row.role === 'wardPhysician' || row.role === 'wardNurse',
    )) {
      if (!(await memberships.get(grant.id))) await memberships.add(grant);
    }
  });

db.version(16)
  .stores({
    emergencyCases: 'id, facilityId, [facilityId+patientId]',
    icuReviews: 'id, admissionId',
    icuStepDowns: 'id, facilityId, admissionId',
    theatreCases: 'id, facilityId, [facilityId+day], admissionId',
  })
  .upgrade(async (transaction) => {
    const memberships = transaction.table<StaffMembership, string>('memberships');
    for (const grant of initialStaff.filter((row) =>
      ['emergencyClinician', 'criticalCare', 'theatreCoordinator'].includes(row.role),
    )) {
      if (!(await memberships.get(grant.id))) await memberships.add(grant);
    }
  });

db.version(17)
  .stores({
    bedStays: 'id, facilityId, admissionId',
    dischargePlans: 'admissionId, facilityId, [facilityId+patientId]',
    inpatientAccounts: 'admissionId, facilityId',
    invoices: 'id, facilityId, [facilityId+day], encounterId, &prescriptionId, &admissionId',
  })
  .upgrade(async (transaction) => {
    const [admissions, beds, transfers] = await Promise.all([
      transaction.table<Admission, string>('admissions').toArray(),
      transaction.table<Bed, string>('beds').toArray(),
      transaction
        .table<DomainEvent, string>('events')
        .filter((row) => row.type === 'BedAllocated')
        .toArray(),
    ]);
    await transaction
      .table('bedStays')
      .bulkAdd(initialBedStays(admissions, beds, Date.now(), transfers));
  });

db.version(18)
  .stores({
    imagingOrders: 'id, facilityId, encounterId, [facilityId+patientId], [facilityId+scheduledDay]',
    bloodRequests: 'id, facilityId, admissionId',
    bloodUnits: 'id, facilityId',
  })
  .upgrade(async (transaction) => {
    const reference = await transaction
      .table<{ key: string; value: string }, string>('metadata')
      .get('referenceDay');
    if (!reference) return;
    const [facilities, encounters] = await Promise.all([
      transaction.table<Facility, string>('facilities').toArray(),
      transaction.table<Encounter, string>('encounters').toArray(),
    ]);
    const today = dayInIndia();
    await transaction.table('imagingOrders').bulkAdd(initialImagingOrders(encounters, today));
    await transaction.table('bloodUnits').bulkAdd(initialBloodUnits(facilities, today));
    const memberships = transaction.table<StaffMembership, string>('memberships');
    for (const membership of diagnosticMemberships) {
      if (
        facilities.some((facility) => facility.id === membership.facilityId) &&
        !(await memberships.get(membership.id))
      )
        await memberships.add(membership);
    }
  });

db.version(19)
  .stores({
    stockLots: 'id, facilityId, [facilityId+productId+batch]',
    stockMovements: 'id, facilityId, lotId, prescriptionId, invoiceId, &[facilityId+reference]',
  })
  .upgrade(async (transaction) => {
    const movements = transaction.table<StockMovement, string>('stockMovements');
    const [lots, history, reference] = await Promise.all([
      transaction.table<StockLot, string>('stockLots').toArray(),
      transaction.table<LegacyDispensingMovement, string>('stockMovements').toArray(),
      transaction.table<{ key: string; value: string }, string>('metadata').get('referenceDay'),
    ]);
    const at = Date.parse((reference?.value ?? dayInIndia()) + 'T00:00:00+05:30');
    await movements.bulkPut(history.map((move) => ({ ...move, kind: 'Dispensed' })));
    await movements.bulkAdd(openingStock(lots, at, history));
  });

db.version(20)
  .stores({
    refundDecisions: 'movementId, facilityId, invoiceId, [facilityId+day]',
    collectionCloses: 'id, facilityId',
    insuranceCoverages: 'id, facilityId, [facilityId+patientId], &[facilityId+payer+policy]',
    insuranceClaims: 'id, facilityId, &invoiceId',
    payments: 'id, invoiceId, day, &claimId',
  })
  .upgrade(async (transaction) => {
    const memberships = transaction.table<StaffMembership, string>('memberships');
    const facilities = transaction.table<Facility, string>('facilities');
    for (const membership of initialStaff.filter(
      (row) => row.role === 'finance' || row.role === 'insurance',
    )) {
      if (
        (await facilities.get(membership.facilityId)) &&
        !(await memberships.get(membership.id))
      ) {
        await memberships.add(membership);
      }
    }
  });

db.version(21)
  .stores({
    suppliers: 'id, facilityId',
    supplyRequisitions: 'id, facilityId',
    purchaseOrders: 'id, facilityId, &requisitionId',
    goodsReceipts: 'id, facilityId, purchaseOrderId, &movementId',
  })
  .upgrade(async (transaction) => {
    const sites = await transaction.table<Facility, string>('facilities').toArray();
    await transaction.table('suppliers').bulkAdd(initialSuppliers(sites));
    const existing = new Set(sites.map((facility) => facility.id));
    const members = transaction.table<StaffMembership, string>('memberships');
    for (const membership of initialStaff.filter(
      (row) => row.role === 'inventory' || row.role === 'procurement',
    )) {
      if (existing.has(membership.facilityId) && !(await members.get(membership.id)))
        await members.add(membership);
    }
  });

db.version(22)
  .stores({
    staffShifts: 'id, [facilityId+day], [account+day]',
    biomedicalAssets: 'id, facilityId, &[facilityId+tag], &[facilityId+imagingRoom]',
    maintenanceOrders: 'id, facilityId, assetId',
  })
  .upgrade(async (transaction) => {
    const sites = await transaction.table<Facility, string>('facilities').toArray();
    await transaction.table('biomedicalAssets').bulkAdd(initialEquipment(sites));
    const existing = new Set(sites.map((facility) => facility.id));
    const members = transaction.table<StaffMembership, string>('memberships');
    for (const membership of initialStaff.filter(
      (row) => row.role === 'workforce' || row.role === 'biomedical',
    )) {
      if (existing.has(membership.facilityId) && !(await members.get(membership.id)))
        await members.add(membership);
    }
  });

db.version(23)
  .stores({
    supportTasks: 'id, facilityId, &activeBedId',
    transportUnits: 'id, facilityId',
    transportRequests: 'id, facilityId, admissionId, unitId',
  })
  .upgrade(async (transaction) => {
    const sites = await transaction.table<Facility, string>('facilities').toArray();
    const beds = await transaction.table<Bed, string>('beds').toArray();
    await transaction.table('supportTasks').bulkAdd(initialBedPreparations(beds, Date.now()));
    await transaction.table('transportUnits').bulkAdd(initialTransportUnits(sites));
    const existing = new Set(sites.map((facility) => facility.id));
    const members = transaction.table<StaffMembership, string>('memberships');
    for (const membership of initialStaff.filter(
      (row) => row.role === 'supportCoordinator' || row.role === 'transportDispatcher',
    )) {
      if (existing.has(membership.facilityId) && !(await members.get(membership.id)))
        await members.add(membership);
    }
  });

db.version(24)
  .stores({
    campaigns: 'id, facilityId',
    engagementPermissions: 'id, facilityId',
    enquiries: 'id, facilityId, [facilityId+patientId]',
  })
  .upgrade(async (transaction) => {
    const sites = await transaction
      .table<Facility, string>('facilities')
      .toCollection()
      .primaryKeys();
    const existing = new Set(sites);
    const members = transaction.table<StaffMembership, string>('memberships');
    for (const membership of initialStaff.filter(
      (row) => row.role === 'crmCoordinator' || row.role === 'crmAgent' || row.role === 'marketing',
    )) {
      if (existing.has(membership.facilityId) && !(await members.get(membership.id)))
        await members.add(membership);
    }
  });

db.version(25)
  .stores({
    automationPolicies: 'facilityId',
    documentationDrafts: 'id, facilityId, [facilityId+day], [facilityId+encounterId]',
  })
  .upgrade(async (transaction) => {
    const existing = new Set(
      await transaction.table<Facility, string>('facilities').toCollection().primaryKeys(),
    );
    const members = transaction.table<StaffMembership, string>('memberships');
    for (const membership of initialStaff.filter(
      (row) => row.role === 'analyst' || row.role === 'automationSupervisor',
    )) {
      if (existing.has(membership.facilityId) && !(await members.get(membership.id)))
        await members.add(membership);
    }
  });

db.version(26).stores({
  patientDocuments: 'id, [facilityId+patientId], [facilityId+encounterId]',
});

db.version(27)
  .stores({
    familyRelationships: 'id, facilityId',
    familyPasses: 'code, [relationshipId+appointmentId]',
  })
  .upgrade(async (transaction) => {
    const relationship = initialFamilyRelationship;
    const facility = await transaction
      .table<Facility, string>('facilities')
      .get(relationship.facilityId);
    const members = await transaction
      .table<Patient, string>('patients')
      .bulkGet([relationship.patientId, relationship.caregiverPatientId]);
    if (
      facility?.tenantId === relationship.tenantId &&
      members.every((patient) => patient?.tenantId === relationship.tenantId)
    )
      await transaction.table<FamilyRelationship, string>('familyRelationships').add(relationship);
  });

db.version(28)
  .stores({})
  .upgrade(async (transaction) => {
    const sites = transaction.table<Facility, string>('facilities');
    for (const { id, tenantId, publicDiscovery, publicKiosk } of initialFacilities) {
      if (!publicDiscovery && !publicKiosk) continue;
      const existing = await sites.get(id);
      if (existing?.tenantId === tenantId) await sites.update(id, { publicDiscovery, publicKiosk });
    }
  });

db.version(29)
  .stores({
    patientAccounts: 'account, &patientId',
    patientInvitations: 'code',
  })
  .upgrade(async (transaction) => {
    const sites = transaction.table<Facility, string>('facilities');
    const invitations = transaction.table<PatientInvitation, string>('patientInvitations');
    for (const invitation of patientInvitations) {
      if ((await sites.get(invitation.facilityId))?.tenantId === invitation.tenantId)
        await invitations.add(invitation);
    }
  });

db.version(30)
  .stores({
    patientInvitations: 'code, &id, [facilityId+tenantId], &[tenantId+patientIndex]',
  })
  .upgrade((transaction) =>
    transaction
      .table<PatientInvitation, string>('patientInvitations')
      .toCollection()
      .modify((row) => {
        row.id ??= crypto.randomUUID();
      }),
  );

db.version(31).stores({
  familyRelationships: 'id, facilityId, &[facilityId+patientId+caregiverPatientId]',
  familyCodes: 'code, &[facilityId+caregiverAccount]',
});

db.version(32).stores({
  patientNotificationReceipts: '[facilityId+patientId+notificationId], [facilityId+patientId]',
});

db.version(33).stores({ patientNotificationPreferences: '[facilityId+patientId]' });

db.version(34).stores({ sessions: 'token, expiresAt, account' });

function initialHealthHistory(encounters: readonly Encounter[]): HealthHistoryRecord[] {
  const source = encounters.find(
    (item) =>
      item.facilityId === patientFacility &&
      item.patientId === examplePatientId &&
      item.signedAt &&
      item.signedAt <= Date.now(),
  );
  return source?.signedAt
    ? [
        {
          id: 'meridian-example-allergy',
          facilityId: source.facilityId,
          patientId: source.patientId,
          encounterId: source.id,
          code: 'latex',
          recordedAt: source.startedAt,
        },
      ]
    : [];
}

db.version(35)
  .stores({ healthHistory: 'id, [facilityId+patientId]' })
  .upgrade(async (transaction) => {
    const encounters = await transaction
      .table<Encounter, string>('encounters')
      .where('[facilityId+patientId]')
      .equals([patientFacility, examplePatientId])
      .toArray();
    await transaction
      .table<HealthHistoryRecord, string>('healthHistory')
      .bulkAdd(initialHealthHistory(encounters));
  });

// Keep the retired wellness table so upgrading an evaluation profile preserves its stored data.
db.version(36).stores({ wellness: 'id' });
db.version(37).stores({ portalPaymentAttempts: 'id, invoiceId' });
db.version(38).stores({
  invoices: 'id, facilityId, [facilityId+day], encounterId, prescriptionId, &admissionId',
  outpatientCharts: 'encounterId',
});
db.version(39)
  .stores({ patientProfiles: 'patientId' })
  .upgrade(async (transaction) => {
    const reference = await transaction
      .table<{ key: string; value: string }>('metadata')
      .get('referenceDay');
    if (reference) {
      await transaction
        .table<LabOrder, string>('labOrders')
        .toCollection()
        .modify(enrichSeededLabOrder);
      await seedPatientProfiles(transaction, reference.value);
    }
  });

db.version(40)
  .stores({ healthMeasurements: 'id, [tenantId+facilityId+patientId]' })
  .upgrade(async (transaction) => {
    const [reference, patient, facility] = await Promise.all([
      transaction.table<{ key: string; value: string }>('metadata').get('referenceDay'),
      transaction.table<Patient, string>('patients').get(examplePatientId),
      transaction.table<Facility, string>('facilities').get(patientFacility),
    ]);
    if (reference && patient && patient.tenantId === facility?.tenantId) {
      await transaction
        .table<HealthMeasurementRecord, string>('healthMeasurements')
        .bulkAdd(initialHealthMeasurements(reference.value, patient.tenantId));
    }
  });

function addClinicDay(referenceDay: string, table: <T>(name: string) => Dexie.Table<T, string>) {
  const clinic = clinicDay(referenceDay, Date.now());
  return Promise.all([
    table('appointments').bulkAdd(clinic.appointments),
    table('tickets').bulkAdd(clinic.tickets),
    table('encounters').bulkAdd(clinic.encounters),
    table('healthHistory').bulkAdd(clinic.healthHistory),
    table('outpatientCharts').bulkAdd(clinic.charts),
    table('visitBriefs').bulkAdd(clinic.briefs),
    table('followUps').bulkAdd(clinic.followUps),
  ]);
}

db.version(41)
  .stores({ visitBriefs: 'appointmentId' })
  .upgrade(async (transaction) => {
    const reference = await transaction
      .table<{ key: string; value: string }>('metadata')
      .get('referenceDay');
    // An older profile only gets the patients if its demo day is still today.
    if (reference?.value === dayInIndia())
      await addClinicDay(reference.value, (name) => transaction.table(name));
  });

db.version(42).stores({ resultReviews: 'id' });

async function addClinicHistory(
  referenceDay: string,
  table: <T>(name: string) => Dexie.Table<T, string>,
) {
  const own = (row: { facilityId: string; practitionerId: string }) =>
    row.facilityId === patientFacility && row.practitionerId === patientFacility + '-DR-1';
  const [appointments, encounters] = await Promise.all([
    table<Appointment>('appointments').filter(own).toArray(),
    table<Encounter>('encounters').filter(own).toArray(),
  ]);
  const history = clinicHistory(
    referenceDay,
    { appointments, encounters },
    [...new Set(appointments.map((row) => row.patientId))].sort(),
  );
  await Promise.all([
    table('appointments').bulkAdd(history.appointments),
    table('encounters').bulkAdd(history.encounters),
    table('tickets').bulkAdd(history.tickets),
    table('outpatientCharts').bulkPut(history.charts),
    table('visitBriefs').bulkPut(history.briefs),
    table('healthHistory').bulkAdd(history.healthHistory),
    table('prescriptions').bulkAdd(history.prescriptions),
  ]);
}

db.version(46).stores({ billingAdjustments: 'id, invoiceId, patientId, facilityId' });

async function addBackgroundRecords(table: <T>(name: string) => Dexie.Table<T, string>) {
  const doctor = patientFacility + '-DR-1';
  const encounters = await table<Encounter>('encounters')
    .filter((row) => row.facilityId === patientFacility && row.practitionerId === doctor)
    .toArray();
  const patients = [...new Set(encounters.map((row) => row.patientId))].sort();
  await table<BackgroundRecord>('backgroundRecords').bulkPut(
    seedBackground(patientFacility, patients),
  );
}

db.version(47)
  .stores({ backgroundRecords: 'id, patientId, facilityId' })
  .upgrade((transaction) => addBackgroundRecords((name) => transaction.table(name)));

async function addMissedVisits(today: string, table: <T>(name: string) => Dexie.Table<T, string>) {
  const people = await table<Patient>('patients')
    .filter((row) => row.tenantId === 'meridian')
    .limit(60)
    .toArray();
  await table<Appointment>('appointments').bulkPut(
    seedMissed(
      today,
      patientFacility,
      people.slice(40, 43).map((row) => row.id),
    ),
  );
}

db.version(48)
  .stores({})
  .upgrade(async (transaction) => {
    const reference = await transaction
      .table<{ key: string; value: string }>('metadata')
      .get('referenceDay');
    if (reference?.value === dayInIndia())
      await addMissedVisits(reference.value, (name) => transaction.table(name));
  });

db.version(49)
  .stores({ stockCountRequests: 'id, facilityId, lotId' })
  .upgrade(async (transaction) => {
    const memberships = transaction.table<StaffMembership, string>('memberships');
    for (const grant of initialStaff.filter((row) => row.account === 'storeshead')) {
      if (!(await memberships.get(grant.id))) await memberships.add(grant);
    }
  });

db.version(50).stores({ collectionReopens: 'id, facilityId, [facilityId+day]' });

async function addCareCharts(table: <T>(name: string) => Dexie.Table<T, string>) {
  const assignments = await table<WardAssignment>('wardAssignments').toArray();
  await table<CareChart>('careCharts').bulkPut(
    assignments.map((row, i) => seedCareChart(row.admissionId, row.facilityId, i)),
  );
}

db.version(45)
  .stores({ careCharts: 'admissionId, facilityId' })
  .upgrade((transaction) => addCareCharts((name) => transaction.table(name)));

db.version(44)
  .stores({ addenda: 'id, encounterId', referrals: 'id, encounterId, facilityId' })
  .upgrade(async (transaction) => {
    const memberships = transaction.table<StaffMembership, string>('memberships');
    for (const grant of initialStaff.filter((row) => row.account === 'opdnurse')) {
      if (!(await memberships.get(grant.id))) await memberships.add(grant);
    }
  });

db.version(43)
  .stores({})
  .upgrade(async (transaction) => {
    const reference = await transaction
      .table<{ key: string; value: string }>('metadata')
      .get('referenceDay');
    if (reference?.value === dayInIndia())
      await addClinicHistory(reference.value, (name) => transaction.table(name));
  });

export function initialize() {
  return (initialization ??= db
    .transaction(
      'rw',
      [
        db.metadata,
        db.patients,
        db.patientProfiles,
        db.patientDocuments,
        db.patientNotificationReceipts,
        db.scheduleExceptions,
        db.patientInvitations,
        db.familyRelationships,
        db.practitioners,
        db.appointments,
        db.tickets,
        db.encounters,
        db.healthHistory,
        db.healthMeasurements,
        db.beds,
        db.admissions,
        db.bedStays,
        db.wardAssignments,
        db.labOrders,
        db.imagingOrders,
        db.bloodUnits,
        db.facilities,
        db.memberships,
        db.prescriptions,
        db.stockLots,
        db.stockMovements,
        db.suppliers,
        db.biomedicalAssets,
        db.supportTasks,
        db.transportUnits,
        db.platformIncidents,
        db.connectors,
        db.qualityCases,
        db.organisations,
        db.invoices,
        db.payments,
        db.alerts,
        db.sessions,
        db.events,
        db.outpatientCharts,
        db.visitBriefs,
        db.followUps,
        db.careCharts,
        db.backgroundRecords,
        db.addenda,
        db.referrals,
      ],
      async (transaction) => {
        const now = Date.now();
        if (await db.metadata.get('referenceDay')) {
          await seedTodayClinic(transaction, patientFacility, now);
          return;
        }
        const referenceDay = dayInIndia(now);
        const data = seed(referenceDay);
        const pharmacy = pharmacyFixtures(initialFacilities, data.encounters, referenceDay);
        const labOrders = labFixtures(data.encounters);
        const exampleFacility = initialFacilities.find(({ id }) => id === patientFacility);
        const examplePatient = data.patients.find(({ id }) => id === examplePatientId);
        labOrders.forEach(enrichSeededLabOrder);
        await Promise.all([
          db.patients.bulkAdd(data.patients),
          db.patientInvitations.bulkAdd(patientInvitations),
          db.familyRelationships.add(initialFamilyRelationship),
          db.practitioners.bulkAdd(data.practitioners),
          db.appointments.bulkAdd(data.appointments),
          db.tickets.bulkAdd(data.tickets),
          db.encounters.bulkAdd(data.encounters),
          db.healthHistory.bulkAdd(initialHealthHistory(data.encounters)),
          examplePatient && examplePatient.tenantId === exampleFacility?.tenantId
            ? db.healthMeasurements.bulkAdd(
                initialHealthMeasurements(referenceDay, examplePatient.tenantId),
              )
            : undefined,
          db.beds.bulkAdd(data.beds),
          db.admissions.bulkAdd(data.admissions),
          db.bedStays.bulkAdd(initialBedStays(data.admissions, data.beds, Date.now())),
          db.wardAssignments.bulkAdd(initialWardAssignments(data.admissions)),
          db.labOrders.bulkAdd([...labOrders, ...initialSharingReport(data.encounters)]),
          db.imagingOrders.bulkAdd(initialImagingOrders(data.encounters, referenceDay)),
          db.bloodUnits.bulkAdd(initialBloodUnits(initialFacilities, referenceDay)),
          db.facilities.bulkAdd(initialFacilities),
          db.memberships.bulkAdd(initialStaff),
          db.stockLots.bulkAdd(pharmacy.lots),
          db.stockMovements.bulkAdd(
            openingStock(pharmacy.lots, Date.parse(referenceDay + 'T00:00:00+05:30')),
          ),
          db.suppliers.bulkAdd(initialSuppliers(initialFacilities)),
          db.biomedicalAssets.bulkAdd(initialEquipment(initialFacilities)),
          db.supportTasks.bulkAdd(
            initialBedPreparations(data.beds, Date.parse(referenceDay + 'T00:00:00+05:30')),
          ),
          db.transportUnits.bulkAdd(initialTransportUnits(initialFacilities)),
          db.platformIncidents.bulkAdd(initialIncidents(referenceDay)),
          db.connectors.bulkAdd(initialConnectors),
          db.qualityCases.bulkAdd(initialQualityCases(referenceDay)),
          db.prescriptions.bulkAdd(pharmacy.prescriptions),
          db.organisations.bulkAdd(organisations),
          db.events.bulkAdd(initialPlatformActivity(referenceDay)),
          db.invoices.bulkAdd(data.invoices),
          db.payments.bulkAdd(data.payments),
          db.alerts.bulkAdd(data.alerts),
        ]);
        await seedPatientProfiles(transaction, referenceDay);
        await addClinicDay(referenceDay, (name) => transaction.table(name));
        await addClinicHistory(referenceDay, (name) => transaction.table(name));
        await addCareCharts((name) => transaction.table(name));
        await addMissedVisits(referenceDay, (name) => transaction.table(name));
        await addBackgroundRecords((name) => transaction.table(name));
        await seedTodayClinic(transaction, patientFacility, now);
        await db.metadata.add({ key: 'referenceDay', value: referenceDay });
      },
    )
    .catch((error: unknown) => {
      initialization = undefined;
      throw error;
    }));
}
