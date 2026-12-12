import { careChart } from './care-chart';
import { invoiceStatement } from './billing-extras';
import { patientRecord } from './patient-record';
import { frontDesk } from './front-desk';
import { triageList, visitExtras } from './opd';
import { doctorInbox, doctorPatients, doctorSchedule } from './doctor-workspace';
import { clinicalDay, patientGlance } from './clinical-day';
import type { HttpRequest } from '@angular/common/http';
import { isConsultationInvoice, type Facility } from '../domain/operations';
import { notifyFacility, notifySessionChanges } from '../core/events';
import {
  changeAccountPassword,
  issueAccountRecovery,
  resetAccountPassword,
} from './account-settings';
import {
  clinicianHealthHistory,
  patientHealthHistory,
  updateHealthHistory,
} from './health-history';
import { ApiError, patientSubject, requireSession, scope, startSession } from './access';
import { command, services } from './commands';
import { db, initialize } from './database';
import {
  appointments,
  checkedDay,
  dashboard,
  invoiceRows,
  queueDisplay,
  worklistSummary,
} from './queries';
import { platformData, updatePlatform } from './platform';
import { board } from './inpatient';
import { outpatientChart } from './outpatient-chart';
import { admissionDischargeDocument } from './discharge';
import { inpatientBillingDetail, inpatientBillingRows } from './inpatient-billing';
import { financeData } from './finance';
import { insuranceData } from './insurance';
import { inventoryData } from './inventory';
import { procurementData } from './procurement';
import { workforceData } from './workforce';
import { biomedicalData } from './biomedical';
import { supportData } from './support';
import { transportData } from './transport';
import { crmAvailability, crmData, crmPatients } from './crm';
import { contactPreferences, marketingData } from './marketing';
import { analyticsReport } from './analytics';
import { automationData } from './automation';
import {
  clinicalDocuments,
  portalDocument,
  portalDocumentBatch,
  portalDocuments,
} from './patient-documents';
import { delegatedAccess, familyAccess, familyCare, familyDocument } from './family-access';
import { familyLinkCommand } from './family-link';
import { notificationPreferences, patientNotifications } from './patient-notifications';
import { consultationLaboratory, listLaboratory } from './laboratory';
import { consultationImaging, imagingWorklist } from './radiology';
import { bloodBankView } from './blood-bank';
import { portal } from './portal';
import { clinicalMeasurements, patientMeasurements } from './health-measurements';
import { patientAt } from './admission-records';
import type { PatientProfileView } from '../domain/patient-profile';
import { timeline } from './timeline';
import { directory, kioskCheckIn, kioskLocation, publicAvailability } from './public-care';
import { registerPatient } from './registration';
import { invitationCommand, listInvitations } from './invitations';
import { subscriptions, updateSubscription } from './subscriptions';
import { availability } from './scheduling';
import { schedulingDay } from './scheduling-workspace';
import { bookingContext, clinicalContinuity } from './continuity';
import { clinicalPrescriptions, pharmacyData } from './pharmacy';
import { platformOperations, updateIncident } from './platform-operations';
import {
  exchangeCommand,
  integrationDashboard,
  patientSharing,
  recipientRequests,
} from './interoperability';
import { clinicalGovernance, qualityRegister } from './governance';
import { wardAssignmentOptions, wardDetail, wardWorklist } from './ward-care';
import { criticalCareView, emergencyPatients, emergencyView, theatreView } from './acute-care';

export async function handle(request: HttpRequest<unknown>): Promise<unknown> {
  const url = new URL(request.urlWithParams, location.origin);
  const path = url.pathname.slice('/api/v1/'.length);
  const token = request.headers.get('Authorization')?.match(/^Bearer ([\da-f-]+)$/i)?.[1] ?? null;
  await initialize();
  if (path === 'session' && request.method === 'POST') return startSession(request.body);
  if (path === 'public/password-reset' && request.method === 'POST') {
    const result = await resetAccountPassword(request.body);
    notifySessionChanges();
    return result;
  }
  if (path === 'public/registrations' && request.method === 'POST') {
    const { event, session } = await registerPatient(request.body);
    notifyFacility(event);
    return session;
  }
  if (path === 'queue-display' && request.method === 'GET')
    return queueDisplay(url.searchParams.get('facility'));
  if (request.method === 'GET' && path === 'public/directory') return directory();
  if (request.method === 'GET' && path === 'public/availability')
    return publicAvailability(
      url.searchParams.get('facility') ?? '',
      url.searchParams.get('practitionerId') ?? '',
      url.searchParams.get('day') ?? '',
    );
  if (request.method === 'GET' && path === 'public/kiosk')
    return kioskLocation(url.searchParams.get('facility') ?? '');
  if (request.method === 'POST' && path === 'public/kiosk/check-in') {
    const { event, number } = await kioskCheckIn(
      request.headers.get('X-Facility-Id') ?? '',
      request.body,
    );
    notifyFacility(event);
    return { number };
  }
  const session = await requireSession(token);
  if (path === 'account/recovery-code' && request.method === 'POST')
    return issueAccountRecovery(session.token, request.body);
  if (path === 'account/password' && request.method === 'PATCH') {
    const result = await changeAccountPassword(session.token, request.body);
    notifySessionChanges();
    return result;
  }
  if (path === 'session' && request.method === 'DELETE') {
    await db.sessions.delete(session.token);
    return { signedOut: true };
  }
  if (path === 'session' && request.method === 'GET') return session;
  const facilityId = request.headers.get('X-Facility-Id');
  const params = url.searchParams;
  if (request.method === 'GET' && path === 'portal/timeline')
    return timeline(session.token, facilityId ?? '');
  if (request.method === 'GET' && path === 'clinical/timeline') {
    const encounterId = params.get('encounterId');
    if (!encounterId) throw new ApiError(422, 'Select an encounter.');
    return timeline(session.token, facilityId ?? '', encounterId);
  }
  if (path === 'portal/health-history' && request.method === 'GET')
    return patientHealthHistory(session.token, facilityId ?? '');
  if (path === 'clinical/health-history') {
    if (request.method === 'GET')
      return clinicianHealthHistory(
        session.token,
        facilityId ?? '',
        params.get('encounterId') ?? '',
      );
    if (request.method === 'POST' || request.method === 'PATCH') {
      const { event, id } = await updateHealthHistory(
        session.token,
        facilityId ?? '',
        request.body,
        request.method,
      );
      notifyFacility(event);
      return { id };
    }
    throw new ApiError(405, 'The health history operation is unavailable.');
  }
  if (path === 'portal/documents/batch' && request.method === 'POST') {
    const { ids, event } = await portalDocumentBatch(session.token, facilityId ?? '', request.body);
    notifyFacility(event);
    return { ids };
  }
  if (path === 'portal/notification-preferences') {
    if (request.method === 'GET') return notificationPreferences(session.token, facilityId ?? '');
    if (request.method === 'PATCH') {
      const preferences = await notificationPreferences(session.token, facilityId ?? '', {
        body: request.body,
      });
      if (facilityId) notifyFacility({ facilityId, type: 'PatientNotificationPreferencesChanged' });
      return preferences;
    }
    throw new ApiError(405, 'Notification preferences operation unavailable.');
  }
  if (path === 'portal/notifications') {
    if (request.method === 'GET') return patientNotifications(session.token, facilityId ?? '');
    if (request.method === 'PATCH') {
      const notices = await patientNotifications(session.token, facilityId ?? '', {
        body: request.body,
      });
      if (facilityId) notifyFacility({ facilityId, type: 'PatientNotificationsRead' });
      return notices;
    }
    throw new ApiError(405, 'Notification operation unavailable.');
  }
  if (path === 'portal/family-code' || path === 'portal/family-relationships') {
    if (request.method !== 'POST') throw new ApiError(405, 'Family link operation unavailable.');
    const { event, ...result } = await familyLinkCommand(
      path,
      session.token,
      facilityId ?? '',
      request.body,
    );
    if (event) notifyFacility(event);
    return result;
  }
  if (path === 'patients/invitations') {
    if (request.method === 'GET') {
      const site = scope(
        session,
        facilityId ? await db.facilities.get(facilityId) : undefined,
        'D09',
        'patients',
      );
      const offset = Number(params.get('offset') ?? 0);
      if (!Number.isSafeInteger(offset) || offset < 0)
        throw new ApiError(422, 'Choose a valid invitation page.');
      return listInvitations(site, offset);
    }
    if (request.method === 'POST' || request.method === 'PATCH') {
      const { event, ...result } = await invitationCommand(
        session.token,
        facilityId ?? '',
        request.method,
        request.body,
      );
      notifyFacility(event);
      return result;
    }
    throw new ApiError(405, 'Invitation operation unavailable.');
  }
  const exchangeWrite =
    (request.method === 'POST' &&
      [
        'integrations/connectors',
        'portal/matching-code',
        'record-requests',
        'record-requests/retrieve',
      ].includes(path)) ||
    (request.method === 'PATCH' && ['integrations/connectors', 'portal/sharing'].includes(path));
  if (exchangeWrite) {
    const { event, ...result } = await exchangeCommand(
      path,
      request.method,
      session.token,
      facilityId,
      request.body,
    );
    notifyFacility(event);
    if ('denied' in result && result.denied)
      throw new ApiError(403, 'Report access denied: ' + result.denied + '.');
    return result;
  }
  const isConfiguration = [
    'platform/entitlements',
    'platform/engagement',
    'platform/activation',
    'platform/public-access',
    'platform/membership',
    'subscriptions',
    'appointments/reschedule',
    'appointments/cancel',
    'appointments/no-show',
    'clinical/follow-ups/withdraw',
    'scheduling/waitlist/status',
    'scheduling/exceptions/release',
    'quality/cases/status',
    'admissions/care-team',
    'inpatient-physician/orders/cancel',
    'inpatient-physician/discharge-summary/sign',
    'nursing-station/tasks/start',
    'nursing-station/tasks/complete',
    'emergency/visits/status',
    'operation-theatre/cases/status',
    'radiology/orders/status',
    'inpatient-physician/blood-requests/withdraw',
    'blood-bank/requests/status',
    'insurance/claims/status',
    'inventory/requisitions/withdraw',
    'inventory/counts/decision',
    'procurement/requisitions/status',
    'procurement/orders/cancel',
    'workforce/shifts/status',
    'biomedical/maintenance/status',
    'biomedical/equipment/schedule',
    'hospital-support/tasks/status',
    'patient-transport/trips/status',
    'crm/enquiries/status',
    'marketing/campaigns/status',
    'portal/contact-preferences',
    'automation/policy',
    'automation/drafts/status',
    'portal/documents/withdraw',
    'portal/family-access',
    'clinical/documents/withdraw',
  ].includes(path);
  const incidentWrite =
    path === 'platform-operations/incidents' && ['POST', 'PATCH'].includes(request.method);
  if (
    incidentWrite ||
    (isConfiguration && request.method === 'PATCH') ||
    (!isConfiguration && request.method === 'POST')
  ) {
    const { event, ...result } = incidentWrite
      ? await updateIncident(request.method, request.body, session)
      : path === 'subscriptions'
        ? await updateSubscription(request.body, session)
        : path.startsWith('platform/')
          ? await updatePlatform(path, request.body, session)
          : await command(path, request.body, session.token, facilityId);
    if (event) notifyFacility(event);
    return result;
  }
  if (request.method !== 'GET') throw new ApiError(405, 'Method unavailable.');
  const facilityRecord = facilityId ? await db.facilities.get(facilityId) : undefined;
  switch (path) {
    case 'facilities':
      return (await db.facilities.bulkGet(session.facilityIds)).filter((facility) => !!facility);
    case 'platform':
      return platformData(session);
    case 'subscriptions':
      return subscriptions(session);
    case 'platform-operations':
      return platformOperations(session);
    case 'integrations':
      return integrationDashboard(session);
    case 'record-requests':
      return recipientRequests(session);
    case 'portal/sharing':
      return patientSharing(scope(session, facilityRecord, 'D12'), session);
    case 'portal/contact-preferences':
      return contactPreferences(scope(session, facilityRecord, 'D12'), session);
    case 'portal/family-access':
    case 'portal/family':
    case 'portal/family/documents/detail':
    case 'portal/family/availability':
      return db.transaction(
        'r',
        [
          db.facilities,
          db.familyRelationships,
          db.patientAccounts,
          db.patients,
          db.appointments,
          db.practitioners,
          db.patientDocuments,
          db.encounters,
          db.scheduleExceptions,
        ],
        async () => {
          const facility = scope(
            session,
            facilityId ? await db.facilities.get(facilityId) : undefined,
            'D12',
          );
          const id = params.get('relationshipId') ?? '';
          switch (path) {
            case 'portal/family-access':
              return familyAccess(facility, session);
            case 'portal/family':
              return familyCare(facility, session, id);
            case 'portal/family/documents/detail':
              return familyDocument(
                facility,
                session,
                id,
                params.get('documentId') ?? '',
                params.get('version'),
              );
            default: {
              const { patient } = await delegatedAccess(facility, session, id, 'appointments');
              return availability(
                facility,
                params.get('practitionerId') ?? '',
                params.get('day') ?? '',
                undefined,
                patient.id,
              );
            }
          }
        },
      );
    case 'portal/documents':
      return portalDocuments(scope(session, facilityRecord, 'D12'), session);
    case 'portal/documents/detail':
      return portalDocument(
        scope(session, facilityRecord, 'D12'),
        session,
        params.get('documentId') ?? '',
        params.get('version'),
      );
    case 'clinical/documents':
      return clinicalDocuments(
        scope(session, facilityRecord, 'D13', 'clinical'),
        session,
        params.get('encounterId') ?? '',
      );
    case 'clinical-governance':
      return clinicalGovernance(scope(session, facilityRecord, 'D07'), params);
    case 'quality':
      return qualityRegister(scope(session, facilityRecord, 'D08'), session);
    case 'network': {
      const selected = scope(session, facilityRecord, 'D05');
      const day = checkedDay(params.get('day'));
      const facilities = (await db.facilities.bulkGet(session.facilityIds)).filter(
        (facility): facility is Facility =>
          facility?.tenantId === selected.tenantId &&
          facility.active !== false &&
          session.facilityAccess[facility.id]?.workspaces.includes('D05'),
      );
      return Promise.all(
        facilities.map(async ({ id, name, city, inpatient, ...facility }) => {
          const { metrics, departments } = await dashboard(
            { ...facility, id, name, city, inpatient },
            day,
            1,
            false,
          );
          return { facility: { id, name, city, inpatient }, metrics, departments };
        }),
      );
    }
    case 'overview':
      return dashboard(
        scope(session, facilityRecord, 'D06'),
        checkedDay(params.get('day')),
        params.get('range') === '14' ? 14 : 7,
      );
    case 'appointments':
      return appointments(
        scope(session, facilityRecord, 'D10'),
        checkedDay(params.get('day')),
        params,
        'all',
      );
    case 'scheduling':
      return schedulingDay(scope(session, facilityRecord, 'D10'), params);
    case 'queue':
      return appointments(
        scope(session, facilityRecord, 'D11'),
        checkedDay(params.get('day')),
        params,
        'queue',
      );
    case 'appointments/summary':
      return worklistSummary(
        scope(session, facilityRecord, 'D10'),
        checkedDay(params.get('day')),
        'all',
      );
    case 'queue/summary':
      return worklistSummary(
        scope(session, facilityRecord, 'D11'),
        checkedDay(params.get('day')),
        'queue',
      );
    case 'clinical/patients':
      return doctorPatients(scope(session, facilityRecord, 'D13', 'clinical'), session);
    case 'triage/list':
      return triageList(scope(session, facilityRecord, 'D11', 'triage'));
    case 'clinical/patient-record':
      return patientRecord(
        scope(session, facilityRecord, 'D13', 'clinical'),
        session,
        params.get('encounterId') ?? '',
      );
    case 'clinical/visit-extras':
      return visitExtras(
        scope(session, facilityRecord, 'D13', 'clinical'),
        session,
        params.get('encounterId') ?? '',
      );
    case 'reception/desk':
      return frontDesk(scope(session, facilityRecord, 'D10', 'appointments'));
    case 'clinical/schedule':
      return doctorSchedule(
        scope(session, facilityRecord, 'D13', 'clinical'),
        session,
        params.get('day'),
      );
    case 'clinical/inbox':
      return doctorInbox(scope(session, facilityRecord, 'D13', 'clinical'), session);
    case 'clinical/day': {
      const facility = scope(session, facilityRecord, 'D13', 'clinical');
      return clinicalDay(facility, session);
    }
    case 'clinical/glance':
      return patientGlance(
        scope(session, facilityRecord, 'D13', 'clinical'),
        session,
        params.get('encounterId') ?? '',
      );
    case 'clinical/summary': {
      const facility = scope(session, facilityRecord, 'D13');
      return worklistSummary(
        facility,
        checkedDay(params.get('day')),
        'clinical',
        session.facilityAccess[facility.id].practitionerId,
      );
    }
    case 'clinical': {
      const facility = scope(session, facilityRecord, 'D13');
      return appointments(
        facility,
        checkedDay(params.get('day')),
        params,
        'clinical',
        session.facilityAccess[facility.id].practitionerId,
      );
    }
    case 'clinical/prescriptions':
      return clinicalPrescriptions(
        scope(session, facilityRecord, 'D13'),
        session,
        params.get('encounterId') ?? '',
      );
    case 'clinical/patient-context':
      return clinicalContinuity(
        scope(session, facilityRecord, 'D13', 'clinical'),
        session,
        params.get('encounterId') ?? '',
      );
    case 'clinical/chart':
      return outpatientChart(
        scope(session, facilityRecord, 'D13', 'clinical'),
        session,
        params.get('encounterId') ?? '',
      );
    case 'clinical/measurements':
      return clinicalMeasurements(
        scope(session, facilityRecord, 'D13', 'clinical'),
        session,
        params.get('encounterId') ?? '',
      );
    case 'clinical/lab-orders':
      return consultationLaboratory(
        scope(session, facilityRecord, 'D13', 'clinical'),
        session,
        params.get('encounterId') ?? '',
      );
    case 'appointments/patient-context':
      return bookingContext(
        scope(session, facilityRecord, 'D10', 'appointments'),
        params.get('patientId') ?? '',
      );
    case 'pharmacy': {
      const facility = scope(session, facilityRecord, 'D22');
      return db.transaction(
        'r',
        [db.prescriptions, db.stockLots, db.stockMovements, db.patients],
        async () => pharmacyData(facility),
      );
    }
    case 'patients/profile': {
      const facility = scope(session, facilityRecord, 'D09');
      const patientId = params.get('patientId') ?? '';
      const patient = await patientAt(facility, patientId);
      const profile = await db.patientProfiles.get(patientId);
      return {
        patient,
        facility: facility.name,
        profile: profile?.tenantId === facility.tenantId ? profile : null,
        ...(session.facilityAccess[facility.id]?.workspaces.includes('D10')
          ? { visits: await patientVisits(facility.id, patientId) }
          : {}),
      } satisfies PatientProfileView;
    }
    case 'patients':
    case 'appointments/options':
    case 'admissions/options': {
      const facility =
        path === 'admissions/options'
          ? scope(session, facilityRecord, 'D19', 'beds')
          : scope(
              session,
              facilityRecord,
              path === 'patients' ? 'D09' : 'D10',
              path === 'patients' ? undefined : 'appointments',
            );
      const q = (params.get('q') ?? '').trim().toLowerCase().slice(0, 100);
      const patientList = db.patients.where('tenantId').equals(facility.tenantId);
      const patients = await patientList
        .filter((patient) => (patient.name + ' ' + patient.id).toLowerCase().includes(q))
        .limit(35)
        .toArray();
      const practitioners =
        path === 'appointments/options'
          ? await db.practitioners.where('facilityId').equals(facility.id).toArray()
          : [];
      return { patients, practitioners };
    }
    case 'appointments/availability':
    case 'portal/availability': {
      const selfService = path === 'portal/availability';
      const facility = selfService
        ? scope(session, facilityRecord, 'D12', 'portal')
        : scope(session, facilityRecord, 'D10', 'appointments');
      return availability(
        facility,
        params.get('practitionerId') ?? '',
        params.get('day') ?? '',
        selfService ? undefined : (params.get('appointmentId') ?? undefined),
        selfService ? patientSubject(session) : params.get('patientId') || undefined,
      );
    }
    case 'queue/options': {
      const facility = scope(session, facilityRecord, 'D11', 'queue');
      return {
        patients: [],
        practitioners: await db.practitioners.where('facilityId').equals(facility.id).toArray(),
      };
    }
    case 'beds': {
      const facility = scope(session, facilityRecord, 'D19');
      return board(facility, session.facilityAccess[facility.id].writes.includes('beds'));
    }
    case 'admissions/care-team':
      return wardAssignmentOptions(
        scope(session, facilityRecord, 'D19', 'beds'),
        params.get('admissionId') ?? '',
      );
    case 'admissions/discharge-summary':
      return admissionDischargeDocument(
        scope(session, facilityRecord, 'D19', 'beds'),
        params.get('admissionId') ?? '',
      );
    case 'emergency/patients':
      return emergencyPatients(
        scope(session, facilityRecord, 'D16', 'emergency'),
        params.get('q') ?? '',
      );
    case 'emergency': {
      const facility = scope(session, facilityRecord, 'D16');
      return db.transaction('r', [db.emergencyCases, db.patients, db.admissions], () =>
        emergencyView(facility),
      );
    }
    case 'critical-care': {
      const facility = scope(session, facilityRecord, 'D17');
      return db.transaction(
        'r',
        [db.icuReviews, db.icuStepDowns, db.admissions, db.patients, db.beds],
        () => criticalCareView(facility),
      );
    }
    case 'operation-theatre': {
      const facility = scope(session, facilityRecord, 'D18');
      return db.transaction('r', [db.theatreCases, db.admissions, db.patients, db.beds], () =>
        theatreView(facility, params.get('day')),
      );
    }
    case 'ward/care-chart': {
      const role =
        params.get('role') === 'inpatient-physician' ? 'inpatient-physician' : 'nursing-station';
      const facility = scope(
        session,
        facilityRecord,
        role === 'inpatient-physician' ? 'D14' : 'D15',
      );
      return careChart(facility, session, role, params.get('admissionId') ?? '');
    }
    case 'inpatient-physician':
    case 'nursing-station':
    case 'inpatient-physician/detail':
    case 'nursing-station/detail': {
      const role = path.startsWith('inpatient-physician')
        ? 'inpatient-physician'
        : 'nursing-station';
      const facility = scope(
        session,
        facilityRecord,
        role === 'inpatient-physician' ? 'D14' : 'D15',
      );
      return db.transaction(
        'r',
        [
          db.wardAssignments,
          db.admissions,
          db.patients,
          db.beds,
          db.wardRounds,
          db.wardOrders,
          db.nursingTasks,
          db.wardObservations,
          db.dischargePlans,
          db.bloodRequests,
        ],
        async () =>
          path.endsWith('/detail')
            ? wardDetail(facility, session, role, params.get('admissionId') ?? '')
            : wardWorklist(facility, session, role),
      );
    }
    case 'laboratory':
      return listLaboratory(scope(session, facilityRecord, 'D20'), params);
    case 'radiology': {
      const facility = scope(session, facilityRecord, 'D21');
      return db.transaction(
        'r',
        [db.imagingOrders, db.patients, db.encounters, db.biomedicalAssets],
        async () =>
          imagingWorklist(
            facility,
            session.facilityAccess[facility.id].writes.includes('radiology/review'),
          ),
      );
    }
    case 'clinical/imaging-orders': {
      const facility = scope(session, facilityRecord, 'D13', 'clinical');
      return db.transaction(
        'r',
        [db.imagingOrders, db.patients, db.encounters, db.appointments],
        async () => consultationImaging(facility, session, params.get('encounterId') ?? ''),
      );
    }
    case 'blood-bank': {
      const facility = scope(session, facilityRecord, 'D23', 'blood-bank');
      return db.transaction(
        'r',
        [db.bloodRequests, db.bloodUnits, db.patients, db.admissions],
        async () => bloodBankView(facility),
      );
    }
    case 'portal':
      return portal(scope(session, facilityRecord, 'D12'), session);
    case 'portal/measurements':
      return patientMeasurements(scope(session, facilityRecord, 'D12'), session);
    case 'billing/statement':
      return invoiceStatement(scope(session, facilityRecord, 'D24'), params.get('invoiceId') ?? '');
    case 'billing': {
      const facility = scope(session, facilityRecord, 'D24');
      const day = checkedDay(params.get('day'));
      return db.transaction(
        'r',
        [
          db.invoices,
          db.patients,
          db.payments,
          db.stockMovements,
          db.refundDecisions,
          db.insuranceClaims,
          db.billingAdjustments,
        ],
        async () => invoiceRows(facility, day),
      );
    }
    case 'finance': {
      const facility = scope(session, facilityRecord, 'D25', 'finance');
      const day = checkedDay(params.get('day'));
      return db.transaction(
        'r',
        [
          db.invoices,
          db.payments,
          db.refundDecisions,
          db.collectionCloses,
          db.collectionReopens,
          db.stockMovements,
          db.patients,
          db.billingAdjustments,
        ],
        async () => financeData(facility, day),
      );
    }
    case 'insurance': {
      const facility = scope(session, facilityRecord, 'D26', 'insurance');
      const day = checkedDay(params.get('day'));
      return db.transaction(
        'r',
        [
          db.invoices,
          db.payments,
          db.refundDecisions,
          db.insuranceCoverages,
          db.insuranceClaims,
          db.billingAdjustments,
          db.stockMovements,
          db.patients,
        ],
        async () => insuranceData(facility, day),
      );
    }
    case 'inventory': {
      const facility = scope(session, facilityRecord, 'D27', 'inventory');
      return db.transaction(
        'r',
        [
          db.stockLots,
          db.stockMovements,
          db.stockCountRequests,
          db.supplyRequisitions,
          db.purchaseOrders,
          db.goodsReceipts,
        ],
        async () => inventoryData(facility),
      );
    }
    case 'procurement': {
      const facility = scope(session, facilityRecord, 'D28', 'procurement');
      return db.transaction(
        'r',
        [db.supplyRequisitions, db.purchaseOrders, db.suppliers],
        async () => procurementData(facility),
      );
    }
    case 'workforce': {
      const facility = scope(session, facilityRecord, 'D29');
      const day = checkedDay(params.get('day'));
      return db.transaction('r', [db.memberships, db.staffShifts], async () =>
        workforceData(facility, day),
      );
    }
    case 'biomedical': {
      const facility = scope(session, facilityRecord, 'D30');
      return db.transaction('r', [db.biomedicalAssets, db.maintenanceOrders], async () =>
        biomedicalData(facility),
      );
    }
    case 'hospital-support': {
      const facility = scope(session, facilityRecord, 'D31');
      return db.transaction('r', [db.beds, db.supportTasks], () => supportData(facility));
    }
    case 'patient-transport': {
      const facility = scope(session, facilityRecord, 'D32');
      return db.transaction(
        'r',
        [db.admissions, db.beds, db.patients, db.transportRequests, db.transportUnits],
        () => transportData(facility),
      );
    }
    case 'crm': {
      const facility = scope(session, facilityRecord, 'D33');
      return db.transaction(
        'r',
        [db.enquiries, db.memberships, db.practitioners, db.patients, db.appointments],
        () => crmData(facility, session),
      );
    }
    case 'crm/patients':
      return crmPatients(
        scope(session, facilityRecord, 'D33', 'crm'),
        session,
        params.get('q') ?? '',
      );
    case 'crm/availability': {
      const facility = scope(session, facilityRecord, 'D33', 'crm');
      return crmAvailability(facility, session, params);
    }
    case 'marketing': {
      const facility = scope(session, facilityRecord, 'D34');
      return db.transaction(
        'r',
        [db.campaigns, db.enquiries, db.appointments, db.patients, db.engagementPermissions],
        () => marketingData(facility),
      );
    }
    case 'analytics': {
      const facility = scope(session, facilityRecord, 'D35');
      return db.transaction(
        'r',
        [
          db.appointments,
          db.practitioners,
          db.tickets,
          db.invoices,
          db.payments,
          db.refundDecisions,
          db.patients,
        ],
        () => analyticsReport(facility, params),
      );
    }
    case 'automation': {
      const facility = scope(session, facilityRecord, 'D36');
      return db.transaction(
        'r',
        [
          db.automationPolicies,
          db.documentationDrafts,
          db.encounters,
          db.appointments,
          db.practitioners,
          db.patients,
        ],
        () => automationData(facility, session),
      );
    }
    case 'billing/inpatient':
    case 'billing/inpatient/detail': {
      const facility = scope(session, facilityRecord, 'D24', 'billing');
      if (!facility.inpatient)
        throw new ApiError(403, 'Inpatient services are disabled at this facility.');
      return db.transaction(
        'r',
        [db.admissions, db.inpatientAccounts, db.bedStays, db.invoices, db.patients],
        async () =>
          path.endsWith('/detail')
            ? inpatientBillingDetail(facility, params.get('admissionId') ?? '')
            : inpatientBillingRows(facility),
      );
    }
    case 'billing/options': {
      const facility = scope(session, facilityRecord, 'D24', 'billing');
      const day = checkedDay(params.get('day'));
      const encounters = await db.encounters
        .where('facilityId')
        .equals(facility.id)
        .filter(
          (encounter) =>
            !!encounter.signedAt &&
            new Date(encounter.startedAt + 19_800_000).toISOString().slice(0, 10) === day,
        )
        .toArray();
      const invoices = await db.invoices
        .where('encounterId')
        .anyOf(encounters.map((row) => row.id))
        .toArray();
      const invoiced = new Set(
        invoices.filter(isConsultationInvoice).map((invoice) => invoice.encounterId),
      );
      const pending = encounters.filter((row) => !invoiced.has(row.id));
      const patients = await db.patients.bulkGet(pending.map((row) => row.patientId));
      return {
        services,
        encounters: pending.flatMap((row, i) =>
          patients[i]?.tenantId === facility.tenantId
            ? [{ id: row.id, name: patients[i]?.name, patientId: row.patientId }]
            : [],
        ),
      };
    }
    default:
      throw new ApiError(404, 'Resource not found.');
  }
}

async function patientVisits(facilityId: string, patientId: string) {
  const rows = await db.appointments
    .where('facilityId')
    .equals(facilityId)
    .filter((row) => row.patientId === patientId)
    .toArray();
  rows.sort((a, b) => (b.day + b.time).localeCompare(a.day + a.time));
  const recent = rows.slice(0, 10);
  const clinicians = await db.practitioners.bulkGet(recent.map((row) => row.practitionerId));
  return recent.map(({ id, day, time, status }, index) => ({
    id,
    day,
    time,
    status,
    clinician: clinicians[index]?.name ?? 'Clinician unavailable',
  }));
}
