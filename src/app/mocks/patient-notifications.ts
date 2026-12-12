import type { EventType } from '../domain/operations';
import type {
  PatientNotification,
  PatientNotificationPreferences,
  PatientNotificationRead,
} from '../domain/patient-notifications';
import { ApiError, patientSubject, requireSession, scope } from './access';
import { db } from './database';
import { releasedImaging } from './radiology';

const scopeTables = [db.facilities, db.sessions, db.patients, db.patientAccounts, db.memberships];

async function notificationScope(token: string, facilityId: string) {
  const session = await requireSession(token);
  const facility = scope(session, await db.facilities.get(facilityId), 'D12', 'portal');
  const patientId = patientSubject(session);
  const patient = await db.patients.get(patientId);
  if (patient?.tenantId !== facility.tenantId)
    throw new ApiError(404, 'Patient profile unavailable.');
  return { facility, patientId };
}

async function savedPreferences(
  facilityId: string,
  patientId: string,
): Promise<PatientNotificationPreferences> {
  const {
    appointments = true,
    reports = true,
    bills = true,
    version = 0,
  } = (await db.patientNotificationPreferences.get([facilityId, patientId])) ?? {};
  return { appointments, reports, bills, version };
}

function preferencesRequest(value: unknown): PatientNotificationPreferences {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new ApiError(422, 'Choose which care updates to show.');
  const { appointments, reports, bills = true, version } = value as Record<string, unknown>;
  if (
    typeof appointments !== 'boolean' ||
    typeof reports !== 'boolean' ||
    typeof bills !== 'boolean' ||
    typeof version !== 'number' ||
    !Number.isSafeInteger(version) ||
    version < 0
  )
    throw new ApiError(422, 'Choose which care updates to show.');
  return { appointments, reports, bills, version };
}

export function notificationPreferences(
  token: string,
  facilityId: string,
  change?: { body: unknown },
) {
  return db.transaction(
    change ? 'rw' : 'r',
    [...scopeTables, db.patientNotificationPreferences],
    async () => {
      const { patientId } = await notificationScope(token, facilityId);
      const current = await savedPreferences(facilityId, patientId);
      if (!change) return current;
      const next = preferencesRequest(change.body);
      if (next.version !== current.version)
        throw new ApiError(
          409,
          'These preferences changed in another tab. Reload saved preferences before continuing.',
        );
      const updated = { ...next, version: current.version + 1 };
      await db.patientNotificationPreferences.put({ facilityId, patientId, ...updated });
      return updated;
    },
  );
}

const sources = {
  AppointmentBooked: ['Appointment booked', 'visits', 'appointments'],
  AppointmentRescheduled: ['Appointment rescheduled', 'visits', 'appointments'],
  AppointmentCancelled: ['Appointment cancelled', 'visits', 'appointments'],
  AppointmentNoShow: ['Appointment marked as missed', 'visits', 'appointments'],
  WaitlistBooked: ['Waitlist appointment booked', 'visits', 'appointments'],
  PatientCheckedIn: ['Checked in for your visit', 'visits', 'appointments'],
  FollowUpBooked: ['Follow-up booked', 'visits', 'appointments'],
  FollowUpRequested: ['Follow-up requested', 'visits', 'followUps'],
  FollowUpWithdrawn: ['Follow-up withdrawn', 'visits', 'followUps'],
  LabResultPublished: ['Laboratory report available', 'records', 'labOrders'],
  ImagingReportPublished: ['Imaging report available', 'records', 'imagingOrders'],
  InvoiceCreated: ['New bill available', 'billing', 'invoices'],
  PaymentRecorded: ['Payment received', 'billing', 'payments'],
} as const satisfies Partial<
  Record<EventType, readonly [string, PatientNotification['target'], string]>
>;

function isNotificationEvent(type: EventType): type is keyof typeof sources {
  return Object.hasOwn(sources, type);
}

function notificationReadRequest(value: unknown): PatientNotificationRead {
  if (value && typeof value === 'object' && 'action' in value) {
    if (value.action === 'read-all' && !('id' in value)) return { action: 'read-all' };
    if (
      value.action === 'read' &&
      'id' in value &&
      typeof value.id === 'string' &&
      /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(value.id)
    )
      return { action: 'read', id: value.id.toLowerCase() };
  }
  throw new ApiError(422, 'Choose a notification or mark all as read.');
}

export function patientNotifications(
  token: string,
  facilityId: string,
  change?: { body: unknown },
): Promise<PatientNotification[]> {
  return db.transaction(
    change ? 'rw' : 'r',
    [
      ...scopeTables,
      db.appointments,
      db.followUps,
      db.labOrders,
      db.imagingOrders,
      db.invoices,
      db.payments,
      db.encounters,
      db.events,
      db.patientNotificationReceipts,
      db.patientNotificationPreferences,
    ],
    async () => {
      const { facility, patientId } = await notificationScope(token, facilityId);
      const update = change ? notificationReadRequest(change.body) : undefined;
      const preferences = await savedPreferences(facilityId, patientId);

      const [appointments, followUps, labOrders, imagingOrders, events, receipts] =
        await Promise.all([
          db.appointments
            .where('facilityId')
            .equals(facilityId)
            .filter((row) => row.patientId === patientId)
            .primaryKeys(),
          db.followUps
            .where('[facilityId+patientId]')
            .equals([facilityId, patientId])
            .primaryKeys(),
          db.labOrders
            .where('patientId')
            .equals(patientId)
            .filter((row) => row.facilityId === facilityId && row.status === 'Published')
            .primaryKeys(),
          releasedImaging(facility, patientId),
          db.events
            .where('facilityId')
            .equals(facilityId)
            .filter((row) => isNotificationEvent(row.type))
            .toArray(),
          db.patientNotificationReceipts
            .where('[facilityId+patientId]')
            .equals([facilityId, patientId])
            .toArray(),
        ]);
      // Only the bills and payments named by an event are looked up, so a large ledger is not scanned.
      const billIds = events
        .filter((row) => row.type === 'InvoiceCreated')
        .map((row) => row.entityId);
      const paymentIds = events
        .filter((row) => row.type === 'PaymentRecorded')
        .map((row) => row.entityId);
      const [bills, paid] = await Promise.all([
        db.invoices.bulkGet(billIds),
        db.payments.bulkGet(paymentIds),
      ]);
      const ownBill = (bill: { facilityId: string; patientId: string } | undefined) =>
        bill?.facilityId === facilityId && bill.patientId === patientId;
      const paidInvoices = await db.invoices.bulkGet(paid.map((row) => row?.invoiceId ?? ''));
      const owned = {
        appointments: new Set(appointments),
        followUps: new Set(followUps),
        labOrders: new Set(labOrders),
        imagingOrders: new Set(imagingOrders.map((order) => order.id)),
        invoices: new Set(billIds.filter((_, index) => ownBill(bills[index]))),
        payments: new Set(paymentIds.filter((_, index) => ownBill(paidInvoices[index]))),
      };
      const read = new Map(receipts.map(({ notificationId, readAt }) => [notificationId, readAt]));
      const notices = events
        .flatMap(({ id, type, entityId, occurredAt }) => {
          if (!isNotificationEvent(type)) return [];
          const [title, target, source] = sources[type];
          const enabled =
            target === 'visits'
              ? preferences.appointments
              : target === 'records'
                ? preferences.reports
                : preferences.bills !== false;
          return enabled && owned[source].has(entityId)
            ? [{ id, title, target, occurredAt, readAt: read.get(id) }]
            : [];
        })
        .sort(
          (left, right) => right.occurredAt - left.occurredAt || left.id.localeCompare(right.id),
        );

      if (update) {
        const selected =
          update.action === 'read' ? notices.filter((row) => row.id === update.id) : notices;
        if (update.action === 'read' && !selected.length)
          throw new ApiError(404, 'Notification unavailable.');
        const readAt = Date.now();
        const unread = selected.filter((row) => row.readAt === undefined);
        await db.patientNotificationReceipts.bulkPut(
          unread.map(({ id: notificationId }) => ({
            facilityId,
            patientId,
            notificationId,
            readAt,
          })),
        );
        for (const row of unread) row.readAt = readAt;
      }
      return notices;
    },
  );
}
