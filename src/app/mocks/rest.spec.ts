import '@angular/compiler';
import 'fake-indexeddb/auto';
import { HttpHeaders, HttpRequest } from '@angular/common/http';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import {
  dayInIndia,
  invoiceTotal,
  shiftDay,
  type AppointmentPage,
  type DashboardData,
  type InvoiceRow,
  type Session,
} from '../domain/operations';
import type { SchedulingDay } from '../domain/scheduling';
import type { BookingContext, ClinicalContinuity } from '../domain/continuity';
import type { PatientPortal } from '../domain/portal';
import type { CareDirectory } from '../domain/public-care';
import type { FamilyAccessEntry, FamilyCare } from '../domain/family-access';
import type {
  DocumentDetail,
  DocumentSummary,
  PatientDocuments,
} from '../domain/patient-documents';
import { documentFixtures } from './document-fixtures';
import type { DischargeDocument, DischargePlan, InpatientBillingDetail } from '../domain/discharge';
import type { GovernanceData, QualityView } from '../domain/governance';
import type { WardAssignmentOptions, WardDetail, WardWorklistRow } from '../domain/ward-care';
import type { ImagingOrder, ImagingRow } from '../domain/radiology';
import type { BiomedicalData } from '../domain/biomedical';
import type { WorkforceData } from '../domain/workforce';
import type { SupportData } from '../domain/support';
import type { TransportData } from '../domain/transport';
import type { ContactPreferences, CrmData, MarketingData } from '../domain/engagement';
import type { AnalyticsReport, AutomationData } from '../domain/intelligence';
import type { BloodBankView } from '../domain/blood-bank';
import type { PharmacyData } from '../domain/pharmacy';
import type { FinanceData } from '../domain/finance';
import type { InsuranceRow } from '../domain/insurance';
import type { InventoryData, ProcurementData } from '../domain/procurement';
import { criticalCareWard, type AcuteView } from '../domain/acute-care';
import { accountNames } from './accounts';
import { db, initialize } from './database';
import { handle } from './rest';
import { seed } from './seed';
import type {
  IntegrationDashboard,
  PatientSharing,
  RequestSummary,
  SharedReport,
} from '../domain/interoperability';

beforeAll(async () => {
  vi.stubGlobal('location', { origin: 'http://127.0.0.1:4317' });
  await initialize();
}, 60_000);

function get(path: string, session?: Session, facility?: string) {
  return handle(new HttpRequest('GET', '/api/v1/' + path, { headers: headers(session, facility) }));
}

function post(path: string, body: Record<string, string>, session?: Session, facility?: string) {
  return handle(
    new HttpRequest('POST', '/api/v1/' + path, body, { headers: headers(session, facility) }),
  );
}

function patch(
  path: string,
  body: Record<string, string | number | boolean>,
  session: Session,
  facility?: string,
) {
  return handle(
    new HttpRequest('PATCH', '/api/v1/' + path, body, { headers: headers(session, facility) }),
  );
}

function headers(session?: Session, facility?: string) {
  let values = new HttpHeaders();
  if (session) values = values.set('Authorization', 'Bearer ' + session.token);
  if (facility) values = values.set('X-Facility-Id', facility);
  return values;
}

const login = (account: string) =>
  post('session', { account, password: 'Pass@2027' }) as Promise<Session>;

it('accepts the new shared password and rejects the previous one for every built-in account', async () => {
  for (const account of Object.keys(accountNames)) {
    await expect(
      post('session', { account, password: 'TrueCare-Local-2026' }),
    ).rejects.toMatchObject({
      status: 401,
    });
    const session = await login(account);
    expect(session.account).toBe(account);
    await db.sessions.delete(session.token);
  }
});

describe('patient self-registration', () => {
  const password = 'Synthetic-Dawn-28';
  const central = { facilityId: 'mer-central', invitation: 'H4K9-M7Q2-V6N3' };
  const sunrise = { facilityId: 'sunrise', invitation: 'B7Q4-N2H8-P5R3' };
  const register = (body: Record<string, string>) =>
    post('public/registrations', { password, ...body }) as Promise<Session>;
  const signIn = (account: string, supplied = password) =>
    post('session', { account, password: supplied }) as Promise<Session>;

  async function removeRegistration(account: string, invitation: string) {
    const enrolled = await db.patientAccounts.get(account);
    if (enrolled) {
      await db.patients.delete(enrolled.patientId);
      await db.patientAccounts.delete(account);
      await db.events
        .filter(
          (event) => event.entityId === enrolled.patientId && event.actor === 'self-registration',
        )
        .delete();
    }
    await db.sessions.filter((session) => session.account === account).delete();
    await db.patientInvitations.update(invitation, { claimedAt: undefined });
  }

  it('creates a separate patient account at the invitation facility and restores access with its own password', async () => {
    const account = 'arisun5';
    await expect(register({ ...sunrise, account, password: 'short' })).rejects.toMatchObject({
      status: 422,
    });
    await expect(
      register({ ...sunrise, account, facilityId: central.facilityId }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(register({ ...sunrise, account: 'reception' })).rejects.toMatchObject({
      status: 409,
    });
    try {
      const session = await register({ ...sunrise, account, patientId: 'TC-MERIDIAN-01001' });
      expect(session).toMatchObject({
        account,
        patientId: 'TC-SUNRISE-21002',
        facilityIds: ['sunrise'],
        workspaces: ['D12'],
        writes: ['portal'],
      });
      const accountRow = (await db.patientAccounts.get(account))!;
      expect(accountRow.salt).toHaveLength(16);
      expect(accountRow.verifier).toMatch(/^[a-f0-9]{64}$/);
      expect(accountRow).not.toHaveProperty('password');
      const event = await db.events
        .where('facilityId')
        .equals(sunrise.facilityId)
        .filter((row) => row.type === 'PatientRegistered' && row.entityId === session.patientId)
        .first();
      expect(event?.actor).toBe('self-registration');
      expect(Object.keys(event!).sort()).toEqual([
        'actor',
        'entityId',
        'facilityId',
        'id',
        'occurredAt',
        'type',
      ]);
      await expect(signIn(account, 'Pass@2027')).rejects.toMatchObject({ status: 401 });
      await expect(signIn(account)).resolves.toMatchObject({ patientId: session.patientId });
      await expect(get('portal', session, 'mer-central')).rejects.toMatchObject({ status: 403 });
      await expect(get('patients', session, 'sunrise')).rejects.toMatchObject({ status: 403 });
      const portal = (await get(
        'portal?patientId=TC-MERIDIAN-01001',
        session,
        'sunrise',
      )) as PatientPortal;
      expect(portal.patient.id).toBe(session.patientId);
      expect(portal.appointments).toEqual([]);
      await expect(get('portal/family-access', session, 'sunrise')).resolves.toEqual([]);
      await expect(register({ ...sunrise, account: 'replay5' })).rejects.toMatchObject({
        status: 409,
      });
      await expect(register({ ...central, account })).rejects.toMatchObject({ status: 409 });
      expect((await db.patientInvitations.get(central.invitation))?.claimedAt).toBeUndefined();
    } finally {
      await removeRegistration(account, sunrise.invitation);
    }
  });

  it('rejects a disabled facility and claims each invitation only once under concurrent requests', async () => {
    const [first, second] = ['firstclaim1', 'secondclaim2'];
    const old = (await db.facilities.get(central.facilityId))!;
    try {
      await db.facilities.update(central.facilityId, { publicDiscovery: false });
      await expect(register({ ...central, account: first })).rejects.toMatchObject({ status: 404 });
      expect((await db.patientInvitations.get(central.invitation))?.claimedAt).toBeUndefined();
      await db.facilities.put(old);
      const claims = await Promise.allSettled(
        [first, second].map((account) => register({ ...central, account })),
      );
      const winner = claims.find((claim) => claim.status === 'fulfilled')?.value;
      expect(claims.find((claim) => claim.status === 'rejected')?.reason).toMatchObject({
        status: 409,
      });
      expect(winner?.patientId).toBe('TC-MERIDIAN-21002');
      expect(await db.patientAccounts.where('patientId').equals(winner!.patientId!).count()).toBe(
        1,
      );
      await db.facilities.update(central.facilityId, { active: false });
      await expect(get('portal', winner, central.facilityId)).rejects.toMatchObject({
        status: 403,
      });
      await expect(get('session', winner)).resolves.toMatchObject({ facilityIds: [] });
    } finally {
      await db.facilities.put(old);
      await removeRegistration(first, central.invitation);
      await removeRegistration(second, central.invitation);
    }
  });
});

describe('public access and arrival', () => {
  const facility = 'mer-central';
  const branch = 'mer-north';
  const day = dayInIndia();
  const practitionerId = 'mer-central-DR-6';
  const directory = () => get('public/directory') as Promise<CareDirectory>;
  const slots = (at = facility, practitioner = practitionerId) =>
    get(
      'public/availability?' +
        new URLSearchParams({ facility: at, practitionerId: practitioner, day }),
    ) as Promise<string[]>;
  const checkIn = (pass: string, at = facility) =>
    post('public/kiosk/check-in', { pass }, undefined, at);

  it('lists only published fields, then requires a scoped patient session and a current free slot to book', async () => {
    const [patient, staff, admin] = await Promise.all(
      ['patient', 'reception', 'platform'].map(login),
    );
    const data = await directory();
    expect(data.facilities.map(({ id }) => id).sort()).toEqual([facility, branch, 'sunrise']);
    expect(Object.keys(data.facilities[0]).sort()).toEqual(['city', 'id', 'kiosk', 'name']);
    expect(Object.keys(data.clinicians[0]).sort()).toEqual([
      'facilityId',
      'id',
      'name',
      'specialty',
    ]);
    expect(
      data.clinicians.every((row) => data.facilities.some((site) => site.id === row.facilityId)),
    ).toBe(true);
    await expect(slots('horizon', 'horizon-DR-1')).rejects.toMatchObject({ status: 404 });
    await expect(slots(branch)).rejects.toMatchObject({ status: 404 });
    const [time, later] = await slots();
    const booking = { practitionerId, day, time };
    await expect(post('public/appointments', booking, undefined, facility)).rejects.toMatchObject({
      status: 401,
    });
    await expect(post('public/appointments', booking, staff, facility)).rejects.toMatchObject({
      status: 403,
    });
    await expect(
      post(
        'public/appointments',
        { ...booking, practitionerId: 'mer-north-DR-1' },
        patient,
        branch,
      ),
    ).rejects.toMatchObject({ status: 403 });
    const { id, pass } = (await post(
      'public/appointments',
      { ...booking, patientId: 'TC-MERIDIAN-01002' },
      patient,
      facility,
    )) as { id: string; pass: string };
    const original = (await db.facilities.get(facility))!;
    const access = {
      facilityId: facility,
      version: String(original.configurationVersion),
      discovery: 'false',
      kiosk: 'true',
    };
    try {
      expect(await db.appointments.get(id)).toMatchObject({
        patientId: 'TC-MERIDIAN-01001',
        time,
        pass,
        facilityId: facility,
      });
      expect(await slots()).not.toContain(time);
      await expect(post('public/appointments', booking, patient, facility)).rejects.toMatchObject({
        status: 409,
      });
      await expect(patch('platform/public-access', access, staff)).rejects.toMatchObject({
        status: 403,
      });
      await patch('platform/public-access', access, admin);
      await expect(patch('platform/public-access', access, admin)).rejects.toMatchObject({
        status: 409,
      });
      expect((await directory()).facilities.map(({ id }) => id)).not.toContain(facility);
      await expect(slots()).rejects.toMatchObject({ status: 404 });
      await expect(
        post('public/appointments', { ...booking, time: later }, patient, facility),
      ).rejects.toMatchObject({ status: 404 });
      await expect(get('public/kiosk?facility=' + facility)).resolves.toMatchObject({
        id: facility,
      });
    } finally {
      await db.appointments.delete(id);
      await db.facilities.put(original);
    }
  });

  it('checks pass date, facility and entitlement, then allocates a single token across kiosk and reception', async () => {
    const [patient, staff] = await Promise.all(['patient', 'reception'].map(login));
    const [time] = await slots();
    const book = (when: string, bookedTime: string) =>
      post(
        'portal/appointments',
        { day: when, time: bookedTime, practitionerId },
        patient,
        facility,
      ) as Promise<{ id: string; pass: string }>;
    const tomorrow = shiftDay(day, 1);
    const [nextTime] = (await get(
      'public/availability?' + new URLSearchParams({ facility, practitionerId, day: tomorrow }),
    )) as string[];
    const today = await book(day, time);
    const future = await book(tomorrow, nextTime);
    const north = {
      ...(await db.appointments.get(today.id))!,
      id: crypto.randomUUID(),
      facilityId: branch,
      practitionerId: 'mer-north-DR-1',
      pass: crypto.randomUUID(),
    };
    await db.appointments.add(north);
    const original = (await db.facilities.get(facility))!;
    try {
      await expect(get('public/kiosk?facility=' + branch)).rejects.toMatchObject({ status: 404 });
      await expect(checkIn(today.pass, branch)).rejects.toMatchObject({ status: 404 });
      await expect(checkIn(north.pass)).rejects.toMatchObject({ status: 404 });
      await expect(checkIn(future.pass)).rejects.toMatchObject({ status: 422 });
      await expect(checkIn('invalid')).rejects.toMatchObject({ status: 422 });
      await db.facilities.update(facility, { active: false });
      await expect(checkIn(today.pass)).rejects.toMatchObject({ status: 404 });
      await db.facilities.put(original);
      const race = await Promise.allSettled([checkIn(today.pass), checkIn(today.pass)]);
      const issued = race.find((result) => result.status === 'fulfilled');
      const rejected = race.find((result) => result.status === 'rejected');
      expect(issued?.value).toEqual({ number: expect.any(Number) });
      expect(rejected?.reason).toMatchObject({ status: 409 });
      await expect(
        post('queue/check-in', { pass: today.pass }, staff, facility),
      ).rejects.toMatchObject({ status: 409 });
      const tickets = await db.tickets.where('appointmentId').equals(today.id).toArray();
      expect(tickets).toHaveLength(1);
      expect(issued?.value).toEqual({ number: tickets[0].number });
      expect((await db.appointments.get(today.id))?.status).toBe('Checked in');
    } finally {
      await db.facilities.put(original);
      await db.tickets.where('appointmentId').equals(today.id).delete();
      await db.appointments.bulkDelete([today.id, future.id, north.id]);
    }
  });
});

describe('patient family profiles', () => {
  const facility = 'mer-central';
  const directory = (session: Session) =>
    get('portal/family-access', session, facility) as Promise<FamilyAccessEntry[]>;
  const grant = (
    owner: Session,
    entry: FamilyAccessEntry,
    appointments: boolean,
    documents: boolean,
  ) =>
    patch(
      'portal/family-access',
      {
        action: 'grant',
        relationshipId: entry.id,
        version: entry.version,
        appointments,
        documents,
        hours: 24,
      },
      owner,
      facility,
    );
  const revoke = (owner: Session, entry: FamilyAccessEntry) =>
    patch(
      'portal/family-access',
      { action: 'revoke', relationshipId: entry.id, version: entry.version },
      owner,
      facility,
    );

  it('keeps both patient identities separate and checks document grants, versions and expiry', async () => {
    const [owner, caregiver, staff] = await Promise.all(
      ['family', 'patient', 'reception'].map(login),
    );
    const [entry] = await directory(owner);
    expect(entry).toMatchObject({
      name: 'Ananya Sharma',
      direction: 'granted',
      status: 'Inactive',
    });
    expect((await directory(caregiver))[0]).toMatchObject({
      name: 'Rajesh Patel',
      direction: 'received',
    });
    const key = 'relationshipId=' + entry.id;
    const carePath = 'portal/family?' + key;
    const { patient: relative } = (await get('portal', owner, facility)) as PatientPortal;
    const { patient: self } = (await get(
      'portal?patientId=' + relative.id,
      caregiver,
      facility,
    )) as PatientPortal;
    expect(self.id).not.toBe(relative.id);
    await expect(get(carePath, caregiver, facility)).rejects.toMatchObject({ status: 403 });
    await expect(get(carePath, caregiver, 'mer-north')).rejects.toMatchObject({ status: 403 });
    await expect(directory(staff)).rejects.toMatchObject({ status: 403 });
    await expect(grant(caregiver, entry, true, true)).rejects.toMatchObject({ status: 403 });
    await expect(grant(owner, entry, false, false)).rejects.toMatchObject({ status: 422 });

    const sample = documentFixtures['synthetic-referral-v1'].sample;
    const { id: documentId } = (await post(
      'portal/documents',
      { format: sample.format, data: sample.data },
      owner,
      facility,
    )) as { id: string };
    try {
      await grant(owner, entry, false, true);
      await expect(grant(owner, entry, true, true)).rejects.toMatchObject({ status: 409 });
      const care = (await get(carePath, caregiver, facility)) as FamilyCare;
      expect(care.appointments).toEqual([]);
      expect(care.clinicians).toEqual([]);
      expect(care.documents).toMatchObject([{ id: documentId, version: 1 }]);
      await expect(
        get('portal/family/availability?' + key, caregiver, facility),
      ).rejects.toMatchObject({ status: 403 });
      await expect(get(carePath, owner, facility)).rejects.toMatchObject({ status: 403 });
      const detail = 'portal/family/documents/detail?' + key + '&documentId=' + documentId;
      await expect(get(detail + '&version=9', caregiver, facility)).rejects.toMatchObject({
        status: 404,
      });
      await expect(get(detail + '&version=1', caregiver, facility)).resolves.toMatchObject({
        title: sample.title,
      });
      await expect(
        get('portal/documents/detail?documentId=' + documentId + '&version=1', caregiver, facility),
      ).rejects.toMatchObject({ status: 404 });
      await patch('portal/documents/withdraw', { documentId, version: '1' }, owner, facility);
      await expect(get(detail + '&version=1', caregiver, facility)).rejects.toMatchObject({
        status: 404,
      });
      await db.familyRelationships.update(entry.id, { expiresAt: Date.now() - 1 });
      expect((await directory(caregiver))[0].status).toBe('Expired');
      await expect(get(carePath, caregiver, facility)).rejects.toMatchObject({ status: 403 });
    } finally {
      await db.patientDocuments.delete(documentId);
      await db.familyRelationships.update(entry.id, {
        version: entry.version,
        revoked: false,
        expiresAt: undefined,
        permissions: entry.permissions,
      });
    }
  });

  it('keeps arrival passes tied to a live grant and version while preserving the patient pass', async () => {
    const [owner, caregiver, reception] = await Promise.all(
      ['family', 'patient', 'reception'].map(login),
    );
    const [entry] = await directory(owner);
    const relationshipId = entry.id;
    const day = dayInIndia();
    const practitionerId = 'mer-central-DR-6';
    const paths = {
      availability:
        'portal/family/availability?' +
        new URLSearchParams({ day, practitionerId, relationshipId }),
      booking: 'portal/family/appointments',
      pass: 'portal/family/passes',
    };
    const checkIn = (pass: string) => post('queue/check-in', { pass }, reception, facility);
    const appointmentIds: string[] = [];
    try {
      await grant(owner, entry, true, false);
      const [first, second, third, fourth] = (await get(
        paths.availability,
        caregiver,
        facility,
      )) as string[];
      const book = async (time: string) => {
        const { id } = (await post(
          paths.booking,
          { day, practitionerId, time, relationshipId },
          caregiver,
          facility,
        )) as { id: string };
        appointmentIds.push(id);
        return id;
      };
      const issue = async (appointmentId: string) =>
        (
          (await post(paths.pass, { relationshipId, appointmentId }, caregiver, facility)) as {
            pass: string;
          }
        ).pass;
      const firstId = await book(first);
      const secondId = await book(second);
      const thirdId = await book(third);
      const familyCode = await issue(firstId);
      const cancelledGrantCode = await issue(secondId);
      const rescheduledCode = await issue(thirdId);
      await expect(
        post('portal/passes', { appointmentId: firstId }, caregiver, facility),
      ).rejects.toMatchObject({ status: 404 });
      const { pass: ownCode } = (await post(
        'portal/passes',
        { appointmentId: secondId },
        owner,
        facility,
      )) as { pass: string };
      expect(cancelledGrantCode).not.toBe(ownCode);
      const view = (await get(
        'portal/family?relationshipId=' + relationshipId,
        caregiver,
        facility,
      )) as FamilyCare;
      expect(
        view.appointments.filter((row) => appointmentIds.includes(row.appointment.id)),
      ).toHaveLength(3);
      expect(view.appointments[0].appointment).not.toHaveProperty('pass');
      await checkIn(familyCode);
      await expect(checkIn(familyCode)).rejects.toMatchObject({ status: 409 });
      await patch(
        'appointments/reschedule',
        { appointmentId: thirdId, version: '0', day, practitionerId, time: fourth },
        reception,
        facility,
      );
      await expect(checkIn(rescheduledCode)).rejects.toMatchObject({ status: 404 });
      const anotherCode = await issue(thirdId);
      expect(anotherCode).not.toBe(rescheduledCode);
      await db.familyRelationships.update(relationshipId, { expiresAt: Date.now() - 1 });
      await expect(checkIn(anotherCode)).rejects.toMatchObject({ status: 404 });

      await grant(owner, (await directory(owner))[0], true, false);
      const revocable = await issue(secondId);
      await revoke(owner, (await directory(owner))[0]);
      await expect(checkIn(revocable)).rejects.toMatchObject({ status: 404 });
      await expect(issue(secondId)).rejects.toMatchObject({ status: 403 });
      await grant(owner, (await directory(owner))[0], true, false);
      await expect(checkIn(cancelledGrantCode)).rejects.toMatchObject({ status: 404 });
      await expect(checkIn(revocable)).rejects.toMatchObject({ status: 404 });
      await checkIn(ownCode);
      const record = (await db.facilities.get(facility))!;
      try {
        await db.facilities.update(facility, { active: false });
        await expect(directory(caregiver)).rejects.toMatchObject({ status: 403 });
        await expect(issue(thirdId)).rejects.toMatchObject({ status: 403 });
      } finally {
        await db.facilities.put(record);
      }
    } finally {
      await db.tickets.where('appointmentId').anyOf(appointmentIds).delete();
      await db.appointments.bulkDelete(appointmentIds);
      await db.familyPasses
        .where('[relationshipId+appointmentId]')
        .anyOf(appointmentIds.map((id) => [relationshipId, id]))
        .delete();
      await db.familyRelationships.update(entry.id, {
        version: entry.version,
        revoked: false,
        expiresAt: undefined,
        permissions: entry.permissions,
      });
    }
  });
});

describe('facility workforce and equipment', () => {
  const facility = 'mer-central';
  const branch = 'mer-north';

  it('keeps the roster branch-scoped while rejecting competing shifts and stale attendance', async () => {
    const [coordinator, clinician] = await Promise.all(['workforce', 'clinician'].map(login));
    const today = dayInIndia();
    const roster = async (at = facility, day = today) =>
      (await get('workforce?day=' + day, coordinator, at)) as WorkforceData;
    const central = (await roster()).members.find((row) => row.account === 'wardnurse')!;
    const north = (await roster(branch)).members.find((row) => row.account === 'wardnurse')!;
    expect(central.id).not.toBe(north.id);
    await expect(get('workforce', clinician, facility)).rejects.toMatchObject({ status: 403 });
    const fields = {
      membershipId: central.id,
      membershipVersion: String(central.version),
      day: today,
      startsAt: '08:00',
      endsAt: '16:00',
    };
    const create = (changes: Partial<typeof fields> = {}, at = facility) =>
      post('workforce/shifts', { ...fields, ...changes }, coordinator, at);
    await expect(create({ endsAt: '07:30' })).rejects.toMatchObject({ status: 422 });
    await expect(create({}, branch)).rejects.toMatchObject({ status: 404 });
    const results = await Promise.allSettled([create(), create()]);
    expect(results.map((result) => result.status).sort()).toEqual(['fulfilled', 'rejected']);
    const { id: shiftId } = results.find((result) => result.status === 'fulfilled')!.value as {
      id: string;
    };
    await expect(
      create({ membershipId: north.id, membershipVersion: String(north.version) }, branch),
    ).rejects.toMatchObject({ status: 409 });
    expect((await roster(branch)).shifts).not.toContainEqual(
      expect.objectContaining({ id: shiftId }),
    );
    const mark = (action: string, version: string, at = facility, id = shiftId) =>
      patch('workforce/shifts/status', { shiftId: id, action, version }, coordinator, at);
    await expect(mark('check-in', '1', branch)).rejects.toMatchObject({ status: 404 });
    await expect(mark('check-out', '1')).rejects.toMatchObject({ status: 409 });
    await mark('check-in', '1');
    await expect(mark('cancel', '1')).rejects.toMatchObject({ status: 409 });
    await db.memberships.update(central.id, { version: central.version + 1 });
    try {
      expect((await roster()).shifts.find((row) => row.id === shiftId)?.assignmentCurrent).toBe(
        false,
      );
      await expect(create({ startsAt: '16:00', endsAt: '18:00' })).rejects.toMatchObject({
        status: 409,
      });
      await mark('check-out', '2');
      expect((await roster()).shifts).toContainEqual(
        expect.objectContaining({
          id: shiftId,
          status: 'Completed',
          checkedInAt: expect.any(Number),
          checkedOutAt: expect.any(Number),
        }),
      );
    } finally {
      await db.memberships.update(central.id, { version: central.version });
    }
    const tomorrow = shiftDay(today, 1);
    const { id: future } = (await create({ day: tomorrow })) as { id: string };
    await expect(mark('absent', '1', facility, future)).rejects.toMatchObject({ status: 409 });
    await mark('cancel', '1', facility, future);
    expect((await roster(facility, tomorrow)).shifts).toContainEqual(
      expect.objectContaining({ id: future, status: 'Cancelled' }),
    );
  }, 90_000);

  it('registers equipment and frees it on cancellation before maintenance starts', async () => {
    const [engineer, coordinator] = await Promise.all(['biomedical', 'workforce'].map(login));
    const equipment = { tag: 'pump-eval', category: 'Infusion pump', location: 'Outpatient' };
    await expect(get('biomedical', coordinator, facility)).rejects.toMatchObject({ status: 403 });
    const { id: assetId } = (await post('biomedical/equipment', equipment, engineer, facility)) as {
      id: string;
    };
    await expect(
      post('biomedical/equipment', { ...equipment, tag: 'PUMP-EVAL' }, engineer, facility),
    ).rejects.toMatchObject({ status: 409 });
    const { id: orderId } = (await post(
      'biomedical/maintenance',
      { assetId, version: '1', reason: 'Inspection required' },
      engineer,
      facility,
    )) as { id: string };
    const cancel = (at: string) =>
      patch(
        'biomedical/maintenance/status',
        { orderId, version: '1', action: 'cancel' },
        engineer,
        at,
      );
    await expect(cancel(branch)).rejects.toMatchObject({ status: 404 });
    await cancel(facility);
    expect(await db.biomedicalAssets.get(assetId)).toMatchObject({
      status: 'Available',
      tag: 'PUMP-EVAL',
    });
    const data = (await get('biomedical', engineer, facility)) as BiomedicalData;
    expect(data.orders).toContainEqual(
      expect.objectContaining({ id: orderId, status: 'Cancelled' }),
    );
    await db.facilities.update(facility, { active: false });
    try {
      await expect(get('biomedical', engineer, facility)).rejects.toMatchObject({ status: 403 });
      await expect(get('workforce', coordinator, facility)).rejects.toMatchObject({ status: 403 });
    } finally {
      await db.facilities.update(facility, { active: true });
    }
  }, 90_000);
});

describe('radiology', () => {
  it('schedules a clinician’s order once and releases the report only through Radiology review', async () => {
    const facility = 'mer-central';
    const patientId = 'TC-MERIDIAN-01001';
    const practitionerId = 'mer-central-DR-1';
    const [clinician, reception, technician, reviewer, patient, engineer] = await Promise.all(
      ['clinician', 'reception', 'imaging', 'radiologist', 'patient', 'biomedical'].map(login),
    );
    await expect(get('radiology', reception, facility)).rejects.toMatchObject({ status: 403 });
    const otherEncounter = (await db.encounters
      .where('facilityId')
      .equals(facility)
      .filter((row) => row.practitionerId !== practitionerId)
      .first())!;
    await expect(
      get('clinical/imaging-orders?encounterId=' + otherEncounter.id, clinician, facility),
    ).rejects.toMatchObject({ status: 403 });
    const today = dayInIndia();
    const booked = (await post(
      'appointments',
      { patientId, practitionerId, day: today, time: '15:30' },
      reception,
      facility,
    )) as { id: string; pass: string };
    await post('queue/check-in', { pass: booked.pass }, reception, facility);
    await post('queue/call', { appointmentId: booked.id }, reception, facility);
    const { id: encounterId } = (await post(
      'clinical/start',
      { appointmentId: booked.id },
      clinician,
      facility,
    )) as { id: string };
    const fields = { encounterId, study: 'Chest radiograph' };
    await expect(
      post('clinical/imaging-orders', fields, reception, facility),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      post('clinical/imaging-orders', { ...fields, study: 'unknown' }, clinician, facility),
    ).rejects.toMatchObject({ status: 422 });
    const { id: orderId } = (await post(
      'clinical/imaging-orders',
      fields,
      clinician,
      facility,
    )) as { id: string };
    await expect(
      post('clinical/imaging-orders', fields, clinician, facility),
    ).rejects.toMatchObject({ status: 409 });
    const { id: second } = (await post(
      'clinical/imaging-orders',
      { encounterId, study: 'Abdominal ultrasound' },
      clinician,
      facility,
    )) as { id: string };
    const route = 'radiology/orders/status';
    const change = (version: string, action: string, user: Session, extra = {}, at = facility) =>
      patch(route, { orderId, version, action, ...extra }, user, at);
    await expect(
      change('1', 'schedule', technician, { day: today, time: '13:00' }, 'mer-north'),
    ).rejects.toMatchObject({ status: 404 });
    await expect(change('1', 'publish', reviewer)).rejects.toMatchObject({ status: 409 });
    await expect(
      change('1', 'schedule', reviewer, { day: today, time: '13:00' }),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      change('1', 'schedule', technician, { day: shiftDay(today, -1), time: '13:00' }),
    ).rejects.toMatchObject({ status: 422 });
    await expect(
      change('1', 'schedule', technician, { day: today, time: '09:00' }),
    ).rejects.toMatchObject({ status: 409, message: expect.stringContaining('already reserved') });
    const schedule = { action: 'schedule', day: today, time: '13:00', version: '1' };
    await change('1', 'schedule', technician, schedule);
    await expect(
      patch(route, { orderId: second, ...schedule }, technician, facility),
    ).rejects.toMatchObject({ status: 409 });
    await expect(change('1', 'acquire', technician)).rejects.toMatchObject({ status: 409 });
    await change('2', 'schedule', technician, { day: today, time: '13:30' });
    expect(await db.imagingOrders.get(orderId)).toMatchObject({
      scheduledTime: '13:30',
      version: 3,
    });
    const assetId = 'mer-central-imaging-1';
    const openWork = (at = facility, actor = engineer) =>
      post(
        'biomedical/maintenance',
        { assetId, version: '1', reason: 'Fault reported' },
        actor,
        at,
      );
    await expect(openWork(facility, technician)).rejects.toMatchObject({ status: 403 });
    await expect(openWork('mer-north')).rejects.toMatchObject({ status: 404 });
    const opened = await Promise.allSettled([openWork(), openWork()]);
    expect(opened.map((result) => result.status).sort()).toEqual(['fulfilled', 'rejected']);
    const result = opened.find((item) => item.status === 'fulfilled')!;
    const { id: workId } = result.value as { id: string };
    const work = (version: string, action: string, verified = 'false') =>
      patch(
        'biomedical/maintenance/status',
        { orderId: workId, version, action, verified },
        engineer,
        facility,
      );
    const radiology = async () => (await get('radiology', technician, facility)) as ImagingRow[];
    expect(await radiology()).toContainEqual(
      expect.objectContaining({
        order: expect.objectContaining({ id: orderId }),
        equipmentUnavailable: true,
      }),
    );
    const unaffected = (await radiology()).find((row) => row.order.id === second);
    expect(unaffected?.equipmentUnavailable).toBe(false);
    await expect(change('3', 'acquire', technician)).rejects.toMatchObject({ status: 409 });
    await expect(
      change('3', 'schedule', technician, { day: today, time: '14:00' }),
    ).rejects.toMatchObject({ status: 409 });
    await expect(work('1', 'release')).rejects.toMatchObject({ status: 409 });
    await work('1', 'start');
    await expect(work('1', 'verify', 'true')).rejects.toMatchObject({ status: 409 });
    await expect(work('2', 'verify')).rejects.toMatchObject({ status: 422 });
    await work('2', 'verify', 'true');
    await expect(change('3', 'acquire', technician)).rejects.toMatchObject({ status: 409 });
    const maintenance = (await get('biomedical', engineer, facility)) as BiomedicalData;
    expect(maintenance.orders).toContainEqual(
      expect.objectContaining({
        id: workId,
        status: 'Ready for release',
        verifiedBy: 'biomedical',
      }),
    );
    expect(maintenance.equipment.find((item) => item.id === assetId)?.status).toBe('Unavailable');
    await work('3', 'release');
    expect(await db.biomedicalAssets.get(assetId)).toMatchObject({
      status: 'Available',
      version: 3,
    });
    await change('3', 'acquire', technician);
    await expect(
      change('4', 'report', technician, { note: 'Image series documented' }),
    ).rejects.toMatchObject({ status: 403 });
    await change('4', 'report', reviewer, { note: 'Image series documented' });
    const patientReports = async () =>
      ((await get('portal', patient, facility)) as PatientPortal).imagingReports;
    const earlierReports = await patientReports();
    expect(earlierReports.map((row) => row.id)).not.toContain(orderId);
    const orderFor = async (user: Session) =>
      ((await get('radiology', user, facility)) as ImagingRow[]).find(
        (row) => row.order.id === orderId,
      )?.order;
    expect(await orderFor(technician)).not.toHaveProperty('note');
    expect(await orderFor(reviewer)).toMatchObject({
      status: 'Report ready',
      note: 'Image series documented',
    });
    const providerOrders = async () =>
      (await get(
        'clinical/imaging-orders?encounterId=' + encounterId,
        clinician,
        facility,
      )) as ImagingOrder[];
    expect((await providerOrders()).find((row) => row.id === orderId)).not.toHaveProperty('note');
    await change('5', 'publish', reviewer);
    expect(await orderFor(technician)).not.toHaveProperty('note');
    const releasedReports = await patientReports();
    expect(releasedReports.find((row) => row.id === orderId)).toMatchObject({
      id: orderId,
      study: 'Chest radiograph',
      note: 'Image series documented',
    });
    expect(releasedReports.filter((row) => row.id !== orderId)).toEqual(earlierReports);
    expect(await providerOrders()).toContainEqual(
      expect.objectContaining({ id: orderId, status: 'Published', version: 6 }),
    );
    const foreign = ((await get('radiology', reviewer, facility)) as ImagingRow[]).find(
      (row) => row.patient.id !== patientId && row.order.status === 'Report ready',
    )!;
    await patch(
      route,
      { orderId: foreign.order.id, version: String(foreign.order.version), action: 'publish' },
      reviewer,
      facility,
    );
    expect(await patientReports()).toEqual(releasedReports);
    await expect(
      change('6', 'report', reviewer, { note: 'Ordering team review requested' }),
    ).rejects.toMatchObject({ status: 409 });
    await post(
      'clinical/complete',
      { appointmentId: booked.id, observation: 'Observation completed. Follow-up discussed.' },
      clinician,
      facility,
    );
    await expect(
      post(
        'clinical/imaging-orders',
        { encounterId, study: 'Extremity radiograph' },
        clinician,
        facility,
      ),
    ).rejects.toMatchObject({ status: 409 });
  }, 90_000);
});

describe('blood bank', () => {
  it('validates assignment, expiry and review and accounts for one reserved or issued unit', async () => {
    const facility = 'mer-central';
    const patientId = 'TC-MERIDIAN-01198';
    const [physician, otherPhysician, nurse, admissions, officer] = await Promise.all(
      ['wardphysician', 'wardcover', 'wardnurse', 'admissions', 'bloodbank'].map(login),
    );
    const beds = await db.beds
      .where('facilityId')
      .equals(facility)
      .filter((row) => row.status === 'Available')
      .toArray();
    const { id: admissionId } = (await post('admissions', { patientId }, admissions, facility)) as {
      id: string;
    };
    await post(
      'admissions/allocate',
      { admissionId, version: '1', bedId: beds[0].id },
      admissions,
      facility,
    );
    const context = { admissionId, admissionVersion: '2', assignmentVersion: '1' };
    await patch(
      'admissions/care-team',
      { ...context, assignmentVersion: '0', physician: 'wardphysician', nurse: 'wardnurse' },
      admissions,
      facility,
    );
    const requestPath = 'inpatient-physician/blood-requests';
    const fields = { ...context, component: 'Red cells' };
    await expect(post(requestPath, fields, nurse, facility)).rejects.toMatchObject({ status: 403 });
    await expect(post(requestPath, fields, otherPhysician, facility)).rejects.toMatchObject({
      status: 404,
    });
    await expect(
      post(requestPath, { ...fields, component: 'Unknown' }, physician, facility),
    ).rejects.toMatchObject({ status: 422 });
    const { id: requestId } = (await post(requestPath, fields, physician, facility)) as {
      id: string;
    };
    await expect(post(requestPath, fields, physician, facility)).rejects.toMatchObject({
      status: 409,
    });
    await expect(get('blood-bank', nurse, facility)).rejects.toMatchObject({ status: 403 });
    const inventory = async () => (await get('blood-bank', officer, facility)) as BloodBankView;
    expect(
      (await inventory()).requests.find((row) => row.request.id === requestId)?.patient.id,
    ).toBe(patientId);
    const { units } = await inventory();
    const available = units.find(
      (row) => row.component === fields.component && row.status === 'Available',
    )!;
    const expired = units.find(
      (row) => row.component === fields.component && row.status === 'Expired',
    )!;
    const actionPath = 'blood-bank/requests/status';
    const reserve = {
      requestId,
      version: '1',
      action: 'reserve',
      review: 'recorded',
      unitId: available.id,
    };
    await expect(patch(actionPath, reserve, officer, 'mer-north')).rejects.toMatchObject({
      status: 404,
    });
    await expect(
      patch(actionPath, { ...reserve, action: 'issue' }, officer, facility),
    ).rejects.toMatchObject({ status: 409 });
    await expect(
      patch(actionPath, { ...reserve, review: '' }, officer, facility),
    ).rejects.toMatchObject({ status: 422 });
    await expect(
      patch(actionPath, { ...reserve, unitId: expired.id }, officer, facility),
    ).rejects.toMatchObject({ status: 409 });
    const outcomes = await Promise.allSettled([
      patch(actionPath, reserve, officer, facility),
      patch(actionPath, reserve, officer, facility),
    ]);
    expect(outcomes.filter((row) => row.status === 'fulfilled')).toHaveLength(1);
    expect(outcomes).toContainEqual(
      expect.objectContaining({
        status: 'rejected',
        reason: expect.objectContaining({ status: 409 }),
      }),
    );
    expect((await inventory()).units.find((row) => row.id === available.id)).toMatchObject({
      status: 'Reserved',
      requestId,
    });
    const draft = {
      ...context,
      planVersion: '0',
      destination: 'Home',
      course: 'Ward care reviewed',
      followUp: 'Follow-up to be confirmed',
    };
    await post('inpatient-physician/discharge-summary', draft, physician, facility);
    await patch(
      'inpatient-physician/discharge-summary/sign',
      { ...context, planVersion: '1' },
      physician,
      facility,
    );
    const discharge = { admissionId, version: '2' };
    await expect(
      post('admissions/discharge', discharge, admissions, facility),
    ).rejects.toMatchObject({ status: 409, message: expect.stringContaining('blood component') });
    await expect(
      patch(
        requestPath + '/withdraw',
        { ...context, requestId, version: '2' },
        physician,
        facility,
      ),
    ).rejects.toMatchObject({ status: 409 });
    await db.bloodUnits.update(available.id, { expiresOn: shiftDay(dayInIndia(), -1) });
    await expect(
      patch(actionPath, { requestId, version: '2', action: 'issue' }, officer, facility),
    ).rejects.toMatchObject({ status: 409, message: expect.stringContaining('expired') });
    expect(
      (await inventory()).requests.find((row) => row.request.id === requestId)?.reservedUnitExpired,
    ).toBe(true);
    await patch(actionPath, { requestId, version: '2', action: 'cancel' }, officer, facility);
    await db.bloodUnits.update(available.id, { expiresOn: available.expiresOn });
    expect((await inventory()).units.find((row) => row.id === available.id)?.status).toBe(
      'Available',
    );
    const second = (await post(requestPath, fields, physician, facility)) as { id: string };
    await patch(actionPath, { ...reserve, requestId: second.id }, officer, facility);
    await patch(
      actionPath,
      { requestId: second.id, version: '2', action: 'issue' },
      officer,
      facility,
    );
    await expect(
      patch(actionPath, { requestId: second.id, version: '3', action: 'issue' }, officer, facility),
    ).rejects.toMatchObject({ status: 409 });
    expect((await inventory()).units.find((row) => row.id === available.id)).toMatchObject({
      status: 'Issued',
      requestId: second.id,
    });
    const ward = (await get(
      'inpatient-physician/detail?admissionId=' + admissionId,
      physician,
      facility,
    )) as WardDetail;
    expect(ward.bloodRequests).toContainEqual({
      id: second.id,
      component: 'Red cells',
      status: 'Issued',
      version: 3,
    });
    const nurseDetail = (await get(
      'nursing-station/detail?admissionId=' + admissionId,
      nurse,
      facility,
    )) as WardDetail;
    expect(nurseDetail.bloodRequests).toBeUndefined();
    const declined = (await post(
      requestPath,
      { ...fields, component: 'Plasma' },
      physician,
      facility,
    )) as { id: string };
    await patch(
      actionPath,
      { requestId: declined.id, version: '1', action: 'decline' },
      officer,
      facility,
    );
    expect(await db.bloodRequests.get(declined.id)).toMatchObject({
      status: 'Declined',
      reviewedBy: 'bloodbank',
    });
    const third = (await post(
      requestPath,
      { ...fields, component: 'Plasma' },
      physician,
      facility,
    )) as { id: string };
    await patch(
      requestPath + '/withdraw',
      { ...context, requestId: third.id, version: '1' },
      physician,
      facility,
    );
    await post('admissions/discharge', discharge, admissions, facility);
    await post('beds/release', { bedId: beds[0].id }, admissions, facility);
    await db.facilities.update(facility, { inpatient: false });
    try {
      await expect(get('blood-bank', officer, facility)).rejects.toMatchObject({ status: 403 });
      await expect(patch(actionPath, reserve, officer, facility)).rejects.toMatchObject({
        status: 403,
      });
    } finally {
      await db.facilities.update(facility, { inpatient: true });
    }
  }, 90_000);
});

describe('emergency, ICU and theatre', () => {
  const facility = 'mer-central';

  it('records a clinician assessment, hands off one admission and resolves the ICU transfer', async () => {
    const [emergency, admissions, icu, theatre] = await Promise.all([
      login('emergency'),
      login('admissions'),
      login('icu'),
      login('theatre'),
    ]);
    const patientId = 'TC-MERIDIAN-01001';
    await expect(get('emergency', icu, facility)).rejects.toMatchObject({ status: 403 });
    await expect(
      get('emergency/patients?q=' + patientId, admissions, facility),
    ).rejects.toMatchObject({ status: 403 });
    await db.facilities.update(facility, { inpatient: false });
    try {
      for (const [path, user] of [
        ['emergency', emergency],
        ['critical-care', icu],
        ['operation-theatre', theatre],
      ] as const) {
        await expect(get(path, user, facility)).rejects.toMatchObject({ status: 403 });
      }
    } finally {
      await db.facilities.update(facility, { inpatient: true });
    }

    const arrival = { patientId, arrival: 'Facility referral' };
    const { id: caseId } = (await post('emergency/arrivals', arrival, emergency, facility)) as {
      id: string;
    };
    await expect(post('emergency/arrivals', arrival, emergency, facility)).rejects.toMatchObject({
      status: 409,
    });
    const waiting = (await get('emergency', emergency, facility)) as Extract<
      AcuteView,
      { kind: 'emergency' }
    >;
    const pending = waiting.cases.find((row) => row.id === caseId)!;
    expect(pending.status).toBe('Awaiting assessment');
    expect(pending).not.toHaveProperty('priority');
    const identity = { caseId, version: '1' };
    await expect(
      patch('emergency/visits/status', { ...identity, action: 'admit' }, emergency, facility),
    ).rejects.toMatchObject({ status: 409 });
    await expect(
      patch('emergency/visits/status', { ...identity, action: 'assess' }, emergency, facility),
    ).rejects.toMatchObject({ status: 422 });
    await expect(
      patch(
        'emergency/visits/status',
        { ...identity, action: 'assess', priority: 'Urgent' },
        emergency,
        'mer-north',
      ),
    ).rejects.toMatchObject({ status: 404 });
    await patch(
      'emergency/visits/status',
      { ...identity, action: 'assess', priority: 'Urgent' },
      emergency,
      facility,
    );
    const handoff = { caseId, version: '2', action: 'admit' };
    const results = await Promise.allSettled([
      patch('emergency/visits/status', handoff, emergency, facility),
      patch('emergency/visits/status', handoff, emergency, facility),
    ]);
    expect(results.filter((item) => item.status === 'fulfilled')).toHaveLength(1);
    const admissionId = (await db.emergencyCases.get(caseId))!.admissionId!;
    expect(await db.admissions.get(admissionId)).toMatchObject({ patientId, status: 'Requested' });
    const beds = await db.beds
      .where('facilityId')
      .equals(facility)
      .filter((row) => row.status === 'Available')
      .toArray();
    const critical = beds.find((row) => row.ward === criticalCareWard)!;
    const regular = beds.find((row) => row.ward !== criticalCareWard)!;
    await post(
      'admissions/allocate',
      { admissionId, bedId: critical.id, version: '1' },
      admissions,
      facility,
    );
    const criticalContext = { admissionId, version: '2' };
    await expect(
      post(
        'critical-care/reviews',
        { ...criticalContext, focus: 'Bedside review', outcome: 'Review documented' },
        emergency,
        facility,
      ),
    ).rejects.toMatchObject({ status: 403 });
    await post(
      'critical-care/reviews',
      { ...criticalContext, focus: 'Team handoff', outcome: 'Handoff ready' },
      icu,
      facility,
    );
    await post('critical-care/step-downs', criticalContext, icu, facility);
    await expect(
      post('critical-care/step-downs', criticalContext, icu, facility),
    ).rejects.toMatchObject({ status: 409 });
    const census = (await get('critical-care', icu, facility)) as Extract<
      AcuteView,
      { kind: 'critical-care' }
    >;
    expect(census.patients.find((row) => row.admissionId === admissionId)).toMatchObject({
      bed: critical.label,
      stepDownRequestedAt: expect.any(Number),
      reviews: [{ focus: 'Team handoff' }],
    });
    await post(
      'admissions/allocate',
      { admissionId, bedId: regular.id, version: '2' },
      admissions,
      facility,
    );
    expect(await db.icuStepDowns.where('admissionId').equals(admissionId).first()).toMatchObject({
      status: 'Transferred',
    });
    expect(await db.beds.get(critical.id)).toMatchObject({ status: 'Cleaning' });
    await expect(
      post('critical-care/step-downs', { admissionId, version: '3' }, icu, facility),
    ).rejects.toMatchObject({ status: 404 });
    await post('admissions/discharge', { admissionId, version: '3' }, admissions, facility);
    const terminal = (await get('emergency', emergency, facility)) as Extract<
      AcuteView,
      { kind: 'emergency' }
    >;
    expect(terminal.cases.find((row) => row.id === caseId)).toMatchObject({
      priority: 'Urgent',
      assessedBy: 'Dr. Kabir Mehta',
      admissionStatus: 'Discharged',
    });
    await post('beds/release', { bedId: critical.id }, admissions, facility);
    await post('beds/release', { bedId: regular.id }, admissions, facility);
  }, 60_000);

  it('rejects theatre conflicts and invalid transitions and releases discharge after recovery', async () => {
    const [theatre, admissions] = await Promise.all([login('theatre'), login('admissions')]);
    const { id: admissionId } = (await post(
      'admissions',
      { patientId: 'TC-MERIDIAN-01002' },
      admissions,
      facility,
    )) as { id: string };
    const bed = (await db.beds
      .where('facilityId')
      .equals(facility)
      .filter((row) => row.status === 'Available')
      .first())!;
    const day = dayInIndia();
    const booking = {
      admissionId,
      day,
      room: 'Theatre 1',
      category: 'Day procedure',
      startsAt: '08:00',
      endsAt: '09:00',
    };
    await expect(post('operation-theatre/cases', booking, theatre, facility)).rejects.toMatchObject(
      { status: 409 },
    );
    await post(
      'admissions/allocate',
      { admissionId, bedId: bed.id, version: '1' },
      admissions,
      facility,
    );
    const { id: caseId } = (await post('operation-theatre/cases', booking, theatre, facility)) as {
      id: string;
    };
    await expect(post('operation-theatre/cases', booking, theatre, facility)).rejects.toMatchObject(
      { status: 409 },
    );
    await expect(
      post('operation-theatre/cases', { ...booking, room: 'Theatre 2' }, theatre, facility),
    ).rejects.toMatchObject({ status: 409 });
    const { id: second } = (await post(
      'operation-theatre/cases',
      { ...booking, room: 'Theatre 2', startsAt: '09:00', endsAt: '10:00' },
      theatre,
      facility,
    )) as { id: string };
    const update = (id: string, version: string, action: string) =>
      patch('operation-theatre/cases/status', { caseId: id, version, action }, theatre, facility);
    await expect(update(caseId, '1', 'start')).rejects.toMatchObject({ status: 409 });
    await update(caseId, '1', 'ready');
    await expect(update(caseId, '1', 'start')).rejects.toMatchObject({ status: 409 });
    await update(caseId, '2', 'start');
    await update(caseId, '3', 'recovery');
    await update(second, '1', 'ready');
    await expect(update(second, '2', 'start')).rejects.toMatchObject({ status: 409 });
    const discharge = { admissionId, version: '2' };
    await expect(
      post('admissions/discharge', discharge, admissions, facility),
    ).rejects.toMatchObject({
      status: 409,
      message: expect.stringContaining('open theatre cases'),
    });
    expect(await db.beds.get(bed.id)).toMatchObject({ status: 'Occupied' });
    await update(caseId, '4', 'complete');
    await update(second, '2', 'cancel');
    await post('admissions/discharge', discharge, admissions, facility);
    const theatreView = (await get('operation-theatre?day=' + day, theatre, facility)) as Extract<
      AcuteView,
      { kind: 'operation-theatre' }
    >;
    expect(theatreView.cases.find((row) => row.id === caseId)).toMatchObject({
      status: 'Completed',
      version: 5,
    });
    expect(theatreView.cases.find((row) => row.id === second)).toMatchObject({
      status: 'Cancelled',
    });
    expect(theatreView.admissions).not.toContainEqual(expect.objectContaining({ id: admissionId }));
    await post('beds/release', { bedId: bed.id }, admissions, facility);
  }, 60_000);
});

describe('assigned inpatient care', () => {
  const facility = 'mer-central';
  const physicianPath = 'inpatient-physician';
  const nursePath = 'nursing-station';

  it('enforces assignment, facility, role and inpatient entitlement in ward queries', async () => {
    const [physician, nurse, cover, admissions] = await Promise.all([
      login('wardphysician'),
      login('wardnurse'),
      login('wardcover'),
      login('admissions'),
    ]);
    const list = (await get(physicianPath, physician, facility)) as WardWorklistRow[];
    expect(list.length).toBeGreaterThan(0);
    const id = list[0].admission.id;
    const detail = `${physicianPath}/detail?admissionId=${id}`;
    await expect(get(detail, physician, facility)).resolves.toHaveProperty('rounds');
    await expect(get(detail, cover, facility)).rejects.toMatchObject({ status: 404 });
    await expect(get(detail, physician, 'mer-north')).rejects.toMatchObject({ status: 404 });
    await expect(get(detail, nurse, facility)).rejects.toMatchObject({ status: 403 });
    await expect(get(nursePath, admissions, facility)).rejects.toMatchObject({ status: 403 });
    await expect(
      get('admissions/care-team?admissionId=' + id, physician, facility),
    ).rejects.toMatchObject({ status: 403 });
    const available = (await get(
      'admissions/care-team?admissionId=' + id,
      admissions,
      facility,
    )) as WardAssignmentOptions;
    expect(available.physicians.map((row) => row.account)).toContain('wardcover');
    expect(available.nurses.map((row) => row.account)).toContain('wardrelief');
    await db.facilities.update(facility, { inpatient: false });
    try {
      await expect(get(detail, physician, facility)).rejects.toMatchObject({ status: 403 });
      await expect(get(nursePath, nurse, facility)).rejects.toMatchObject({ status: 403 });
      await expect(
        post(`${physicianPath}/rounds`, { admissionId: id }, physician, facility),
      ).rejects.toMatchObject({ status: 403 });
    } finally {
      await db.facilities.update(facility, { inpatient: true });
    }
  });

  it('hands off ordered tasks, prevents discharge while open and keeps completion evidence through reassignment', async () => {
    const [physician, nurse, relief, admissions] = await Promise.all([
      login('wardphysician'),
      login('wardnurse'),
      login('wardrelief'),
      login('admissions'),
    ]);
    const patientId = 'TC-MERIDIAN-01001';
    const bed = (await db.beds
      .where('facilityId')
      .equals(facility)
      .filter((row) => row.status === 'Available')
      .first())!;
    const { id: admissionId } = (await post('admissions', { patientId }, admissions, facility)) as {
      id: string;
    };
    const roles = { physician: 'wardphysician', nurse: 'wardnurse' };
    await expect(
      patch(
        'admissions/care-team',
        { admissionId, admissionVersion: '1', assignmentVersion: '0', ...roles },
        admissions,
        facility,
      ),
    ).rejects.toMatchObject({ status: 409 });
    await post(
      'admissions/allocate',
      { admissionId, version: '1', bedId: bed.id },
      admissions,
      facility,
    );
    const registration = { admissionId, admissionVersion: '2', assignmentVersion: '0', ...roles };
    await expect(
      patch('admissions/care-team', { ...registration, nurse: 'reception' }, admissions, facility),
    ).rejects.toMatchObject({ status: 422 });
    await patch('admissions/care-team', registration, admissions, facility);
    await expect(
      patch('admissions/care-team', registration, admissions, facility),
    ).rejects.toMatchObject({ status: 409 });
    const versions = { admissionId, admissionVersion: '2', assignmentVersion: '1' };
    const readWard = (role: string, session: Session) =>
      get(`${role}/detail?admissionId=${admissionId}`, session, facility) as Promise<WardDetail>;
    await post(
      `${physicianPath}/rounds`,
      { ...versions, focus: 'Post-admission review', summary: 'Reviewed with the ward team' },
      physician,
      facility,
    );
    await expect(readWard(nursePath, relief)).rejects.toMatchObject({ status: 404 });
    const order = { ...versions, kind: 'Record ward observations' };
    await expect(post(`${physicianPath}/orders`, order, nurse, facility)).rejects.toMatchObject({
      status: 403,
    });
    await post(`${physicianPath}/orders`, order, physician, facility);
    await expect(post(`${physicianPath}/orders`, order, physician, facility)).rejects.toMatchObject(
      { status: 409 },
    );
    const pending = await readWard(nursePath, nurse);
    expect(pending.rounds[0]).toMatchObject({ focus: 'Post-admission review' });
    const taskId = pending.orders[0].task.id;
    const command = { ...versions, taskId, taskVersion: '1' };
    const discharge = { admissionId, version: '2' };
    await expect(
      post('admissions/discharge', discharge, admissions, facility),
    ).rejects.toMatchObject({ status: 409 });
    await expect(
      patch(`${nursePath}/tasks/complete`, { ...command, result: 'Recorded' }, nurse, facility),
    ).rejects.toMatchObject({ status: 409 });
    await patch(`${nursePath}/tasks/start`, command, nurse, facility);
    await expect(
      patch(
        `${physicianPath}/orders/cancel`,
        { ...command, taskVersion: '2' },
        physician,
        facility,
      ),
    ).rejects.toMatchObject({ status: 409 });
    await patch(
      'admissions/care-team',
      { ...versions, ...roles, nurse: 'wardrelief' },
      admissions,
      facility,
    );
    await expect(
      patch(
        `${nursePath}/tasks/complete`,
        { ...command, taskVersion: '2', result: 'Recorded' },
        nurse,
        facility,
      ),
    ).rejects.toMatchObject({ status: 404 });
    const current = { ...command, assignmentVersion: '2', taskVersion: '2' };
    await expect(
      patch(`${nursePath}/tasks/complete`, current, relief, facility),
    ).rejects.toMatchObject({ status: 422 });
    const outcomes = await Promise.allSettled([
      patch(
        `${nursePath}/tasks/complete`,
        { ...current, result: 'Physician review requested' },
        relief,
        facility,
      ),
      patch(
        `${nursePath}/tasks/complete`,
        { ...current, result: 'Physician review requested' },
        relief,
        facility,
      ),
    ]);
    expect(outcomes.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(outcomes).toContainEqual(
      expect.objectContaining({
        status: 'rejected',
        reason: expect.objectContaining({ status: 409 }),
      }),
    );
    const complete = await readWard(physicianPath, physician);
    expect(complete.orders[0].task).toMatchObject({
      status: 'Completed',
      version: 3,
      updatedBy: 'Ishani Joshi',
    });
    expect(complete.observations).toMatchObject([
      { taskId, kind: 'Ward observations', result: 'Physician review requested' },
    ]);
    const [patient, cashier] = await Promise.all([login('patient'), login('cashier')]);
    const summaryPath = 'admissions/discharge-summary?admissionId=' + admissionId;
    const billingPath = 'billing/inpatient/detail?admissionId=' + admissionId;
    const invoicePath = 'billing/inpatient/invoices';
    const ownPortal = () => get('portal', patient, facility) as Promise<PatientPortal>;
    const draft = {
      ...versions,
      assignmentVersion: '2',
      planVersion: '0',
      destination: 'Home',
      course: 'Ward care reviewed',
      followUp: 'Arrange outpatient review',
    };
    const savePath = physicianPath + '/discharge-summary';
    await expect(
      post('admissions/discharge', discharge, admissions, facility),
    ).rejects.toMatchObject({ status: 409, message: expect.stringContaining('must sign') });
    await expect(post(savePath, draft, nurse, facility)).rejects.toMatchObject({ status: 403 });
    await expect(
      post(savePath, { ...draft, destination: 'invalid' }, physician, facility),
    ).rejects.toMatchObject({ status: 422 });
    await post(savePath, draft, physician, facility);
    expect((await readWard(physicianPath, physician)).dischargePlan).toMatchObject({
      status: 'Draft',
      version: 1,
    });
    expect((await readWard(nursePath, relief)).dischargePlan).toBeUndefined();
    await expect(get(summaryPath, admissions, facility)).rejects.toMatchObject({ status: 404 });
    const sign = { ...versions, assignmentVersion: '2', planVersion: '1' };
    await expect(
      patch(savePath + '/sign', { ...sign, planVersion: '0' }, physician, facility),
    ).rejects.toMatchObject({ status: 409 });
    await patch(savePath + '/sign', sign, physician, facility);
    await expect(
      post(savePath, { ...draft, planVersion: '2' }, physician, facility),
    ).rejects.toMatchObject({ status: 409 });
    expect((await ownPortal()).dischargeSummaries).not.toContainEqual(
      expect.objectContaining({ admissionId }),
    );
    await expect(get(billingPath, admissions, facility)).rejects.toMatchObject({ status: 403 });
    await expect(get(billingPath, cashier, 'mer-north')).rejects.toMatchObject({ status: 403 });
    await expect(get(billingPath, cashier, facility)).resolves.toMatchObject({
      status: 'Accruing',
    });
    await expect(post(invoicePath, { admissionId }, cashier, facility)).rejects.toMatchObject({
      status: 409,
    });
    await post('admissions/discharge', discharge, admissions, facility);
    const summary = (await get(summaryPath, admissions, facility)) as DischargeDocument;
    expect(summary).toMatchObject({
      admissionId,
      patientId,
      destination: 'Home',
      ward: bed.ward,
      bed: bed.label,
    });
    expect((await ownPortal()).dischargeSummaries).toContainEqual(summary);
    await expect(get(summaryPath, cashier, facility)).rejects.toMatchObject({ status: 403 });
    await expect(get(summaryPath, admissions, 'mer-north')).rejects.toMatchObject({ status: 403 });
    const account = (await get(billingPath, cashier, facility)) as InpatientBillingDetail;
    expect(account).toMatchObject({
      status: 'Ready to invoice',
      coverage: 'Full stay',
      chargeDays: 1,
    });
    expect(account.charges[0]).toMatchObject({ ward: bed.ward, bed: bed.label });
    const issues = await Promise.allSettled([
      post(invoicePath, { admissionId }, cashier, facility),
      post(invoicePath, { admissionId }, cashier, facility),
    ]);
    expect(issues.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(issues).toContainEqual(
      expect.objectContaining({
        status: 'rejected',
        reason: expect.objectContaining({ status: 409 }),
      }),
    );
    const invoice = (await db.invoices.where('admissionId').equals(admissionId).first())!;
    expect(invoice.encounterId).toBeUndefined();
    expect(invoiceTotal(invoice)).toBe(account.totalMinor);
    await post('billing/payments', { invoiceId: invoice.id }, cashier, facility);
    expect((await ownPortal()).invoices).toContainEqual(
      expect.objectContaining({ id: invoice.id, inpatient: true, balanceMinor: 0 }),
    );
    await db.facilities.update(facility, { inpatient: false });
    try {
      await expect(get('billing/inpatient', cashier, facility)).rejects.toMatchObject({
        status: 403,
      });
      await expect(post(invoicePath, { admissionId }, cashier, facility)).rejects.toMatchObject({
        status: 403,
      });
    } finally {
      await db.facilities.update(facility, { inpatient: true });
    }
    await expect(readWard(physicianPath, physician)).rejects.toMatchObject({ status: 409 });
    await expect(get(physicianPath, physician, facility)).resolves.not.toContainEqual(
      expect.objectContaining({ admission: expect.objectContaining({ id: admissionId }) }),
    );
    expect(await db.wardObservations.where('admissionId').equals(admissionId).count()).toBe(1);
    await post('beds/release', { bedId: bed.id }, admissions, facility);
  }, 60_000);
});

describe('inpatient billing for legacy stays', () => {
  it('requires acknowledgement before issuing a tracked-only invoice', async () => {
    const facility = 'mer-central';
    const [admissions, cashier] = await Promise.all([login('admissions'), login('cashier')]);
    const { id: admissionId } = (await post(
      'admissions',
      { patientId: 'TC-MERIDIAN-01199' },
      admissions,
      facility,
    )) as { id: string };
    const bed = (await db.beds
      .where('facilityId')
      .equals(facility)
      .filter((row) => row.status === 'Available')
      .first())!;
    await post(
      'admissions/allocate',
      { admissionId, version: '1', bedId: bed.id },
      admissions,
      facility,
    );
    await db.admissions.update(admissionId, { version: 3 });
    await db.bedStays.where('admissionId').equals(admissionId).modify({ partial: true });
    await post('admissions/discharge', { admissionId, version: '3' }, admissions, facility);
    const path = 'billing/inpatient/invoices';
    await expect(post(path, { admissionId }, cashier, facility)).rejects.toMatchObject({
      status: 422,
    });
    expect(await db.invoices.where('admissionId').equals(admissionId).count()).toBe(0);
    await post(path, { admissionId, acknowledgePartial: 'true' }, cashier, facility);
    await expect(
      get('billing/inpatient/detail?admissionId=' + admissionId, cashier, facility),
    ).resolves.toMatchObject({ status: 'Invoiced', coverage: 'Tracked segments only' });
    await post('beds/release', { bedId: bed.id }, admissions, facility);
  }, 60_000);
});

describe('consultation continuity', () => {
  const facility = 'mer-central';
  const patientId = 'TC-MERIDIAN-01001';
  const practitionerId = 'mer-central-DR-1';

  it('limits history to assigned care and keeps the returning-clinician hint free of clinical notes', async () => {
    const [clinician, reception, executive] = await Promise.all([
      login('clinician'),
      login('reception'),
      login('executive'),
    ]);
    const lookup = 'appointments/patient-context?patientId=' + patientId;
    const previous = (await get(lookup, reception, facility)) as BookingContext;
    expect(previous.recentClinician).toMatchObject({
      clinician: { id: expect.stringMatching(/^mer-central-DR-/) },
      signedAt: expect.any(Number),
    });
    expect(Object.keys(previous.recentClinician!).sort()).toEqual(['clinician', 'signedAt']);
    await expect(get(lookup, executive, facility)).rejects.toMatchObject({ status: 403 });
    await expect(get(lookup, reception, 'mer-north')).rejects.toMatchObject({ status: 403 });
    await expect(
      get('appointments/patient-context?patientId=TC-SUNRISE-01001', reception, facility),
    ).rejects.toMatchObject({ status: 404 });
    const other = await db.encounters
      .where('facilityId')
      .equals(facility)
      .filter((row) => row.practitionerId !== practitionerId && !!row.signedAt)
      .first();
    await expect(
      get('clinical/patient-context?encounterId=' + other!.id, clinician, facility),
    ).rejects.toMatchObject({ status: 403 });
    const own = await db.encounters
      .where('facilityId')
      .equals(facility)
      .filter((row) => row.practitionerId === practitionerId && !!row.signedAt)
      .first();
    const appointment = (await db.appointments.get(own!.appointmentId))!;
    const desk = (await get(
      `appointments?day=${appointment.day}&q=${appointment.patientId}`,
      reception,
      facility,
    )) as AppointmentPage;
    const visible = desk.items.find((row) => row.appointment.id === appointment.id);
    expect(visible).toBeDefined();
    expect(visible).not.toHaveProperty('encounter');
    await expect(
      get('clinical/patient-context?encounterId=' + own!.id, reception, facility),
    ).rejects.toMatchObject({ status: 403 });
    const context = (await get(
      'clinical/patient-context?encounterId=' + own!.id,
      clinician,
      facility,
    )) as ClinicalContinuity;
    expect(context.history.length).toBeLessThanOrEqual(12);
    for (const row of context.history) {
      expect(row.id).not.toBe(own!.id);
      expect(await db.encounters.get(row.id)).toMatchObject({
        facilityId: facility,
        patientId: own!.patientId,
        signedAt: expect.any(Number),
      });
    }
  });

  it('requests a follow-up after signing, claims it once across roles and reopens it after cancellation', async () => {
    const [clinician, reception, patient] = await Promise.all([
      login('clinician'),
      login('reception'),
      login('patient'),
    ]);
    const today = dayInIndia();
    const booking = (await post(
      'appointments',
      { patientId, practitionerId, day: today, time: '16:15' },
      reception,
      facility,
    )) as { id: string; pass: string };
    await post('queue/check-in', { pass: booking.pass }, reception, facility);
    await post('queue/call', { appointmentId: booking.id }, reception, facility);
    const { id: encounterId } = (await post(
      'clinical/start',
      { appointmentId: booking.id },
      clinician,
      facility,
    )) as { id: string };
    const startsOn = shiftDay(today, 7);
    const endsOn = shiftDay(today, 10);
    const fields = { encounterId, startsOn, endsOn, purpose: 'Review care plan' };
    await expect(post('clinical/follow-ups', fields, clinician, facility)).rejects.toMatchObject({
      status: 409,
    });
    await post(
      'clinical/complete',
      { appointmentId: booking.id, observation: 'Observation completed. Follow-up discussed.' },
      clinician,
      facility,
    );
    await expect(
      post('clinical/follow-ups', { ...fields, endsOn: today }, clinician, facility),
    ).rejects.toMatchObject({ status: 422 });
    const first = (await post('clinical/follow-ups', fields, clinician, facility)) as {
      id: string;
    };
    await expect(post('clinical/follow-ups', fields, clinician, facility)).rejects.toMatchObject({
      status: 409,
    });
    await expect(
      patch(
        'clinical/follow-ups/withdraw',
        { followUpId: first.id, version: '0' },
        clinician,
        facility,
      ),
    ).rejects.toMatchObject({ status: 409 });
    await patch(
      'clinical/follow-ups/withdraw',
      { followUpId: first.id, version: '1' },
      clinician,
      facility,
    );
    const { id: followUpId } = (await post('clinical/follow-ups', fields, clinician, facility)) as {
      id: string;
    };
    const lookup = 'appointments/patient-context?patientId=' + patientId;
    const context = (await get(lookup, reception, facility)) as BookingContext;
    expect(context.recentClinician?.clinician.id).toBe(practitionerId);
    expect(context.followUps.find((item) => item.id === followUpId)).not.toHaveProperty('purpose');
    expect(
      ((await get('portal', patient, facility)) as PatientPortal).followUps.find(
        (item) => item.id === followUpId,
      ),
    ).toMatchObject({ status: 'To book', purpose: fields.purpose });
    const claim = { followUpId, version: '1', day: startsOn, time: '09:00' };
    await expect(
      post('portal/follow-ups/book', { ...claim, day: shiftDay(startsOn, -1) }, patient, facility),
    ).rejects.toMatchObject({ status: 422 });
    const results = await Promise.allSettled([
      post('portal/follow-ups/book', claim, patient, facility),
      post('appointments/follow-ups/book', { ...claim, patientId }, reception, facility),
    ]);
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(results).toContainEqual(
      expect.objectContaining({
        status: 'rejected',
        reason: expect.objectContaining({ status: 409 }),
      }),
    );
    const linked = (await db.followUps.get(followUpId))!;
    const appointment = (await db.appointments.get(linked.appointmentId!))!;
    expect(appointment).toMatchObject({
      followUpId,
      day: startsOn,
      time: '09:00',
      patientId,
      practitionerId,
    });
    await expect(
      patch(
        'appointments/reschedule',
        {
          appointmentId: appointment.id,
          version: '0',
          practitionerId,
          day: shiftDay(endsOn, 1),
          time: '09:15',
        },
        reception,
        facility,
      ),
    ).rejects.toMatchObject({ status: 422 });
    await patch(
      'appointments/reschedule',
      { appointmentId: appointment.id, version: '0', practitionerId, day: endsOn, time: '09:15' },
      reception,
      facility,
    );
    expect(
      ((await get('portal', patient, facility)) as PatientPortal).followUps.find(
        (row) => row.id === followUpId,
      ),
    ).toMatchObject({ status: 'Booked', visit: { day: endsOn, time: '09:15' } });
    await patch(
      'appointments/cancel',
      { appointmentId: appointment.id, version: '1' },
      reception,
      facility,
    );
    const reopened = (
      (await get(
        'appointments/patient-context?patientId=' + patientId,
        reception,
        facility,
      )) as BookingContext
    ).followUps.find((row) => row.id === followUpId)!;
    expect(reopened).toMatchObject({ status: 'To book', version: 3 });
    expect(await db.appointments.get(appointment.id)).toMatchObject({
      status: 'Cancelled',
      followUpId,
    });
    await expect(post('portal/follow-ups/book', claim, patient, facility)).rejects.toMatchObject({
      status: 409,
    });
  }, 60_000);

  it('keeps another patient’s follow-up off the portal and denies identifier replay', async () => {
    const [clinician, patient] = await Promise.all([login('clinician'), login('patient')]);
    const encounter = await db.encounters
      .where('facilityId')
      .equals(facility)
      .filter(
        (row) =>
          row.patientId !== patientId && row.practitionerId === practitionerId && !!row.signedAt,
      )
      .first();
    const day = shiftDay(dayInIndia(), 5);
    const { id } = (await post(
      'clinical/follow-ups',
      { encounterId: encounter!.id, startsOn: day, endsOn: day, purpose: 'Review progress' },
      clinician,
      facility,
    )) as { id: string };
    expect(
      ((await get('portal', patient, facility)) as PatientPortal).followUps.map((row) => row.id),
    ).not.toContain(id);
    await expect(
      post(
        'portal/follow-ups/book',
        { followUpId: id, version: '1', day, time: '09:00' },
        patient,
        facility,
      ),
    ).rejects.toMatchObject({ status: 404 });
  });
});

describe('facility governance', () => {
  const facility = 'mer-central';

  it('scopes review and referral and closes a de-identified case through a versioned lifecycle', async () => {
    const director = await login('medicaldirector');
    const coordinator = await login('quality');
    const executive = await login('executive');
    const worklist = 'clinical-governance?day=' + dayInIndia();
    await expect(get(worklist, executive, facility)).rejects.toMatchObject({ status: 403 });
    await expect(get(worklist, director, 'mer-north')).rejects.toMatchObject({ status: 403 });
    await expect(get('quality', director, facility)).rejects.toMatchObject({ status: 403 });
    const governance = (await get(worklist, director, facility)) as GovernanceData;
    expect(governance.pendingReviews).toBeGreaterThan(0);
    const item = governance.items.find((row) => !row.review)!;
    const referral = { reportId: item.id, action: 'refer', version: String(item.version) };
    await expect(
      post('clinical-governance/reviews', referral, coordinator, facility),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      post('clinical-governance/reviews', { ...referral, version: '0' }, director, facility),
    ).rejects.toMatchObject({ status: 409 });
    await post('clinical-governance/reviews', referral, director, facility);
    await expect(
      post('clinical-governance/reviews', referral, director, facility),
    ).rejects.toMatchObject({ status: 409 });

    const register = (await get('quality', coordinator, facility)) as QualityView[];
    const matches = register.filter((row) => row.origin === 'Clinical referral');
    expect(matches).toHaveLength(1);
    const qualityCase = matches[0];
    expect(JSON.stringify(qualityCase)).not.toContain(item.accession);
    expect(JSON.stringify(qualityCase)).not.toContain(item.id);
    const command = { caseId: qualityCase.id, version: '1', action: 'claim' };
    await expect(
      patch('quality/cases/status', { ...command, action: 'resolve' }, coordinator, facility),
    ).rejects.toMatchObject({ status: 409 });
    await patch('quality/cases/status', command, coordinator, facility);
    await expect(
      patch('quality/cases/status', command, coordinator, facility),
    ).rejects.toMatchObject({ status: 409 });
    const resolution = { ...command, version: '2', action: 'resolve' };
    await expect(
      patch('quality/cases/status', resolution, coordinator, facility),
    ).rejects.toMatchObject({ status: 422 });
    await patch(
      'quality/cases/status',
      { ...resolution, disposition: 'Follow-up scheduled' },
      coordinator,
      facility,
    );
    const refreshed = (await get('quality', coordinator, facility)) as QualityView[];
    const resolved = refreshed.find((row) => row.id === qualityCase.id)!;
    expect(resolved.timeline.map((entry) => entry.status)).toEqual([
      'Open',
      'Investigating',
      'Resolved',
    ]);
    expect(resolved.timeline.at(-1)?.disposition).toBe('Follow-up scheduled');
    const reviewed = (await get(worklist, director, facility)) as GovernanceData;
    expect(reviewed.items.find((row) => row.id === item.id)).toMatchObject({
      review: 'Referred',
      caseStatus: 'Resolved',
    });
  });
});

describe('consent and interoperability', () => {
  const facility = 'mer-central';
  const connector = 'mer-referral-records';

  async function issue(patient: Session, connectorId = connector) {
    return post('portal/matching-code', { connectorId }, patient, facility) as Promise<{
      code: string;
    }>;
  }

  function request(recipient: Session, code: string) {
    return post(
      'record-requests',
      { code, purpose: 'Continuation of care' },
      recipient,
    ) as Promise<{ id: string }>;
  }

  function access(recipient: Session, requestId: string) {
    return post('record-requests/retrieve', { requestId }, recipient) as Promise<{
      report: SharedReport;
    }>;
  }

  function decision(
    patient: Session,
    requestId: string,
    action: string,
    version: string,
    reportId = '',
  ) {
    return patch(
      'portal/sharing',
      { requestId, version, action, hours: '24', reportId },
      patient,
      facility,
    );
  }

  it('isolates connector configuration and rejects stale lifecycle commands', async () => {
    const admin = await login('integration');
    const patient = await login('patient');
    const recipient = await login('partnercare');
    await expect(get('integrations', recipient)).rejects.toMatchObject({ status: 403 });
    await expect(get('record-requests', admin)).rejects.toMatchObject({ status: 403 });
    await expect(get('portal/sharing', patient, 'mer-north')).rejects.toMatchObject({
      status: 403,
    });
    const { id } = (await post(
      'integrations/connectors',
      {
        facilityId: facility,
        name: 'Alternate referral records',
        standard: 'HL7 FHIR',
        recipientAccount: 'partnercare',
      },
      admin,
    )) as { id: string };
    await expect(issue(patient, id)).rejects.toMatchObject({ status: 404 });
    await expect(
      patch('integrations/connectors', { connectorId: id, action: 'enable', version: '1' }, admin),
    ).rejects.toMatchObject({ status: 409 });
    await patch(
      'integrations/connectors',
      { connectorId: id, action: 'validate', version: '1' },
      admin,
    );
    await expect(
      patch('integrations/connectors', { connectorId: id, action: 'enable', version: '1' }, admin),
    ).rejects.toMatchObject({ status: 409 });
    await patch(
      'integrations/connectors',
      { connectorId: id, action: 'enable', version: '2' },
      admin,
    );
    await expect(issue(patient, id)).resolves.toHaveProperty('code');
    await patch(
      'integrations/connectors',
      { connectorId: id, action: 'pause', version: '3' },
      admin,
    );
    await expect(issue(patient, id)).rejects.toMatchObject({ status: 404 });
  });

  it('matches one recipient, releases only the approved report version, and audits revocation', async () => {
    const patient = await login('patient');
    const recipient = await login('partnercare');
    const other = await login('partnerlab');
    const admin = await login('integration');
    const { code } = await issue(patient);
    await expect(request(other, code)).rejects.toMatchObject({ status: 404 });
    const attempts = await Promise.allSettled([request(recipient, code), request(recipient, code)]);
    expect(attempts.map((result) => result.status).sort()).toEqual(['fulfilled', 'rejected']);
    const confirmed = attempts.find((item) => item.status === 'fulfilled')!;
    const id = confirmed.value.id;
    await expect(access(recipient, id)).rejects.toMatchObject({
      status: 403,
      message: expect.stringContaining('Consent required'),
    });
    await expect(access(other, id)).rejects.toMatchObject({ status: 404 });
    await expect(access(admin, id)).rejects.toMatchObject({ status: 403 });
    const feed = (await get('portal/sharing', patient, facility)) as PatientSharing;
    const own = feed.reports[0]!;
    const otherReport = await db.labOrders
      .filter((item) => item.status === 'Published' && item.patientId !== 'TC-MERIDIAN-01001')
      .first();
    await expect(decision(patient, id, 'grant', '1', otherReport!.id)).rejects.toMatchObject({
      status: 422,
    });
    await decision(patient, id, 'grant', '1', own.id);
    const released = await access(recipient, id);
    expect(released.report).toMatchObject({
      test: own.test,
      accession: own.accession,
      source: 'Meridian Medical Centre',
    });
    expect(released.report).not.toHaveProperty('patientId');
    const requests = (await get('record-requests', recipient)) as RequestSummary[];
    expect(requests.find((item) => item.id === id)).not.toHaveProperty('reportId');
    await expect(decision(patient, id, 'revoke', '1')).rejects.toMatchObject({ status: 409 });
    await decision(patient, id, 'revoke', '2');
    await expect(access(recipient, id)).rejects.toMatchObject({
      status: 403,
      message: expect.stringContaining('Revoked'),
    });
    const logs = (await get('integrations', admin)) as IntegrationDashboard;
    expect(logs.audit.map((entry) => entry.outcome)).toEqual(
      expect.arrayContaining(['Consent required', 'Released', 'Revoked']),
    );
    expect(logs.audit.every((entry) => !('patientId' in entry) && !('requestId' in entry))).toBe(
      true,
    );
  });

  it('denies expired codes, expired grants and reports whose provenance changed', async () => {
    const patient = await login('patient');
    const recipient = await login('partnercare');
    const expired = await issue(patient);
    await db.matchingCodes.update(expired.code, { expiresAt: Date.now() - 1 });
    await expect(request(recipient, expired.code)).rejects.toMatchObject({ status: 404 });
    const record = await request(recipient, (await issue(patient)).code);
    const feed = (await get('portal/sharing', patient, facility)) as PatientSharing;
    const selected = (await db.labOrders.get(feed.reports[0]!.id))!;
    await decision(patient, record.id, 'grant', '1', selected.id);
    expect(await db.consentGrants.get(record.id)).toMatchObject({
      revoked: false,
      record: { kind: 'Laboratory report', id: selected.id, version: selected.version },
    });
    expect(await db.recordRequests.get(record.id)).not.toHaveProperty('reportId');
    await db.labOrders.update(selected.id, { version: selected.version + 1 });
    try {
      await expect(access(recipient, record.id)).rejects.toMatchObject({
        status: 403,
        message: expect.stringContaining('Source mismatch'),
      });
    } finally {
      await db.labOrders.update(selected.id, { version: selected.version });
    }
    await db.consentGrants.update(record.id, { expiresAt: Date.now() - 1 });
    await expect(access(recipient, record.id)).rejects.toMatchObject({
      status: 403,
      message: expect.stringContaining('Expired'),
    });
    const rows = (await get('record-requests', recipient)) as RequestSummary[];
    expect(rows.find((row) => row.id === record.id)?.status).toBe('Expired');
    expect(await db.exchangeAudit.where('requestId').equals(record.id).count()).toBe(2);
  });

  it('shares only the selected published imaging version and audits a changed source', async () => {
    const [patient, recipient, other] = await Promise.all(
      ['patient', 'partnercare', 'partnerlab'].map(login),
    );
    const patientId = patient.patientId!;
    const encounter = await db.encounters
      .filter((row) => row.facilityId === facility && row.patientId === patientId)
      .first();
    const order: ImagingOrder = {
      id: 'exchange-imaging-source',
      facilityId: facility,
      patientId,
      encounterId: encounter!.id,
      study: 'Chest radiograph',
      status: 'Report ready',
      version: 4,
      orderedAt: Date.now(),
      changedAt: Date.now(),
      note: 'Image series documented',
      reviewer: 'radiologist',
    };
    const foreign = {
      ...order,
      id: 'exchange-imaging-other-patient',
      patientId: 'TC-MERIDIAN-01002',
      status: 'Published' as const,
      publishedAt: Date.now(),
    };
    await db.imagingOrders.bulkAdd([order, foreign]);
    try {
      const { id: requestId } = await request(recipient, (await issue(patient)).code);
      const feed = () => get('portal/sharing', patient, facility) as Promise<PatientSharing>;
      const grant = (source = order.id, recordVersion?: string) =>
        patch(
          'portal/sharing',
          {
            requestId,
            version: '1',
            action: 'grant',
            hours: '24',
            reportId: source,
            recordKind: 'Imaging report',
            ...(recordVersion ? { recordVersion } : {}),
          },
          patient,
          facility,
        );
      expect((await feed()).imagingReports.map((row) => row.id)).not.toContain(order.id);
      await expect(grant(order.id, '4')).rejects.toMatchObject({ status: 422 });
      await db.imagingOrders.update(order.id, {
        status: 'Published',
        version: 5,
        publishedAt: Date.now(),
      });
      expect((await feed()).imagingReports).toContainEqual(
        expect.objectContaining({ id: order.id, version: 5 }),
      );
      await expect(grant(foreign.id, '4')).rejects.toMatchObject({ status: 422 });
      await expect(grant()).rejects.toMatchObject({ status: 422 });
      await expect(grant(order.id, '4')).rejects.toMatchObject({ status: 409 });
      await grant(order.id, '5');
      expect((await db.consentGrants.get(requestId))?.record).toEqual({
        kind: 'Imaging report',
        id: order.id,
        version: 5,
      });
      await expect(access(other, requestId)).rejects.toMatchObject({ status: 404 });
      const { report } = await access(recipient, requestId);
      expect(report).toMatchObject({
        kind: 'Imaging report',
        study: order.study,
        note: order.note,
        reviewer: 'Dr. Tara Iyer',
        source: 'Meridian Medical Centre',
      });
      expect(Object.keys(report).sort()).toEqual([
        'expiresAt',
        'kind',
        'note',
        'publishedAt',
        'reviewer',
        'source',
        'study',
      ]);
      await db.imagingOrders.update(order.id, { version: 6 });
      await expect(access(recipient, requestId)).rejects.toMatchObject({
        status: 403,
        message: expect.stringContaining('Source mismatch'),
      });
      expect(await get('record-requests', recipient)).toContainEqual(
        expect.objectContaining({
          id: requestId,
          recordKind: 'Imaging report',
          status: 'Unavailable',
        }),
      );
      expect(await db.exchangeAudit.where('requestId').equals(requestId).toArray()).toContainEqual(
        expect.objectContaining({ outcome: 'Source mismatch' }),
      );
    } finally {
      await db.imagingOrders.bulkDelete([order.id, foreign.id]);
    }
  });

  it('shares a signed discharge summary after discharge and rejects broken admission provenance', async () => {
    const [patient, recipient] = await Promise.all(['patient', 'partnercare'].map(login));
    const admittedAt = Date.now() - 86_400_000;
    const releasedAt = Date.now();
    const admissionId = 'exchange-discharge-source';
    const plan: DischargePlan = {
      admissionId,
      facilityId: facility,
      patientId: patient.patientId!,
      version: 2,
      updatedAt: releasedAt - 2_000,
      updatedBy: 'wardphysician',
      signedAt: releasedAt - 1_000,
      signedBy: 'wardphysician',
      course: 'Ward care reviewed',
      destination: 'Home',
      followUp: 'Arrange outpatient review',
    };
    await db.admissions.add({
      id: admissionId,
      facilityId: facility,
      patientId: plan.patientId,
      admittedAt,
      requestedAt: admittedAt,
      bedId: 'contract-bed',
      status: 'Admitted',
      version: 1,
    });
    await db.dischargePlans.add(plan);
    try {
      const { id: requestId } = await request(recipient, (await issue(patient)).code);
      const feed = () => get('portal/sharing', patient, facility) as Promise<PatientSharing>;
      const grant = (recordVersion: string) =>
        patch(
          'portal/sharing',
          {
            requestId,
            version: '1',
            action: 'grant',
            recordVersion,
            recordKind: 'Discharge summary',
            reportId: admissionId,
            hours: '168',
          },
          patient,
          facility,
        );
      expect((await feed()).dischargeSummaries.map((row) => row.admissionId)).not.toContain(
        admissionId,
      );
      await expect(grant('2')).rejects.toMatchObject({ status: 422 });
      await db.dischargePlans.update(admissionId, {
        version: 3,
        release: {
          admittedAt,
          releasedAt,
          patientName: 'Ananya Sharma',
          facilityName: 'Meridian Medical Centre',
          bed: 'Private bed label',
          ward: 'Private ward label',
        },
      });
      await expect(grant('3')).rejects.toMatchObject({ status: 422 });
      await db.admissions.update(admissionId, {
        status: 'Discharged',
        dischargedAt: releasedAt,
        version: 2,
      });
      expect((await feed()).dischargeSummaries).toContainEqual({
        admissionId,
        version: 3,
        releasedAt,
      });
      await expect(grant('2')).rejects.toMatchObject({ status: 409 });
      await grant('3');
      expect((await db.consentGrants.get(requestId))?.record).toEqual({
        kind: 'Discharge summary',
        id: admissionId,
        version: 3,
      });
      const { report } = await access(recipient, requestId);
      expect(report).toMatchObject({
        kind: 'Discharge summary',
        admittedAt,
        releasedAt,
        signedBy: 'Dr. Mira Desai',
        course: plan.course,
        destination: plan.destination,
        followUp: plan.followUp,
      });
      for (const field of ['patientId', 'patientName', 'admissionId', 'ward', 'bed'])
        expect(report).not.toHaveProperty(field);
      await db.admissions.update(admissionId, { dischargedAt: releasedAt + 1 });
      await expect(access(recipient, requestId)).rejects.toMatchObject({
        status: 403,
        message: expect.stringContaining('Source mismatch'),
      });
      expect(await get('record-requests', recipient)).toContainEqual(
        expect.objectContaining({
          id: requestId,
          recordKind: 'Discharge summary',
          status: 'Unavailable',
        }),
      );
    } finally {
      await db.dischargePlans.delete(admissionId);
      await db.admissions.delete(admissionId);
    }
  });
});

describe('evaluation REST contract', () => {
  it('requires a valid unexpired session and rejects disabled entitlements or another tenant', async () => {
    await expect(get('overview')).rejects.toMatchObject({ status: 401 });
    await expect(
      post('session', { account: 'executive', password: 'wrong' }),
    ).rejects.toMatchObject({ status: 401 });
    const user = await login('sunrise');
    await expect(get('beds', user, 'sunrise')).rejects.toMatchObject({ status: 403 });
    await expect(get('appointments', user, 'mer-central')).rejects.toMatchObject({ status: 403 });
    await expect(get('clinical', user, 'sunrise')).rejects.toMatchObject({ status: 403 });
    await db.sessions.update(user.token, { expiresAt: Date.now() - 1 });
    await expect(get('appointments', user, 'sunrise')).rejects.toMatchObject({ status: 401 });
  }, 20_000);

  it('serializes conflicts and rejects replay, cross-tenant patient IDs and appointment pass disclosure', async () => {
    const user = await login('reception');
    const day = dayInIndia();
    const detail = {
      patientId: 'TC-MERIDIAN-01001',
      practitionerId: 'mer-central-DR-1',
      time: '15:45',
      day,
    };
    await expect(
      post('appointments', { ...detail, patientId: 'TC-SUNRISE-01001' }, user, 'mer-central'),
    ).rejects.toMatchObject({ status: 404 });
    const bookings = await Promise.allSettled([
      post('appointments', detail, user, 'mer-central'),
      post('appointments', detail, user, 'mer-central'),
    ]);
    expect(bookings.map((result) => result.status).sort()).toEqual(['fulfilled', 'rejected']);
    const saved = bookings.find(
      (result) => result.status === 'fulfilled',
    ) as PromiseFulfilledResult<{ id: string; pass: string }>;
    const list = (await get(
      'appointments?q=TC-MERIDIAN-01001',
      user,
      'mer-central',
    )) as AppointmentPage;
    expect(
      list.items.find((row) => row.appointment.id === saved.value.id)?.appointment,
    ).not.toHaveProperty('pass');
    await post('queue/check-in', { pass: saved.value.pass }, user, 'mer-central');
    await expect(
      post('queue/check-in', { pass: saved.value.pass }, user, 'mer-central'),
    ).rejects.toMatchObject({ status: 409 });
    const executive = await login('executive');
    await expect(
      post('queue/call', { appointmentId: saved.value.id }, executive, 'mer-central'),
    ).rejects.toMatchObject({ status: 403 });
  });

  it('records at most one payment on an outstanding invoice under concurrent requests', async () => {
    const user = await login('cashier');
    const payments = await db.payments.toArray();
    const paid = new Set(payments.map((row) => row.invoiceId));
    const invoice = (await db.invoices.where('facilityId').equals('mer-central').toArray()).find(
      (row) => !paid.has(row.id),
    )!;
    const results = await Promise.allSettled([
      post('billing/payments', { invoiceId: invoice.id }, user, 'mer-central'),
      post('billing/payments', { invoiceId: invoice.id }, user, 'mer-central'),
    ]);
    expect(results.map((result) => result.status).sort()).toEqual(['fulfilled', 'rejected']);
    const entries = await db.payments.where('invoiceId').equals(invoice.id).toArray();
    expect(entries).toHaveLength(1);
    expect(entries[0].amountMinor).toBe(invoiceTotal(invoice));
  });

  it('prevents simultaneous bed allocations and preserves the ward status through discharge', async () => {
    const user = await login('admissions');
    const facility = 'mer-central';
    const first = (await post(
      'admissions',
      { patientId: 'TC-MERIDIAN-01199' },
      user,
      facility,
    )) as { id: string };
    const second = (await post(
      'admissions',
      { patientId: 'TC-MERIDIAN-01200' },
      user,
      facility,
    )) as { id: string };
    const bed = (await db.beds
      .where('facilityId')
      .equals(facility)
      .filter((row) => row.status === 'Available')
      .first())!;
    const results = await Promise.allSettled(
      [first, second].map(({ id }) =>
        post(
          'admissions/allocate',
          { admissionId: id, version: '1', bedId: bed.id },
          user,
          facility,
        ),
      ),
    );
    expect(results.map((result) => result.status).sort()).toEqual(['fulfilled', 'rejected']);
    const allocated = (await db.admissions
      .where('bedId')
      .equals(bed.id)
      .filter((row) => row.status === 'Admitted')
      .first())!;
    expect([first.id, second.id]).toContain(allocated.id);
    await expect(
      post('admissions/discharge', { admissionId: allocated.id, version: '1' }, user, facility),
    ).rejects.toMatchObject({ status: 409 });
    await post('admissions/discharge', { admissionId: allocated.id, version: '2' }, user, facility);
    expect((await db.beds.get(bed.id))?.status).toBe('Cleaning');
    await post('beds/release', { bedId: bed.id }, user, facility);
    expect((await db.beds.get(bed.id))?.status).toBe('Available');
  });

  it('releases only the patient’s published reports and restricts the laboratory authorisation stage', async () => {
    const facility = 'mer-central';
    const technician = await login('lab');
    const reviewer = await login('labreview');
    const patient = await login('patient');
    const order = (await db.labOrders
      .where('facilityId')
      .equals(facility)
      .filter((row) => row.status === 'Entered')
      .first())!;
    const body = { orderId: order.id, version: String(order.version) };
    await expect(post('laboratory/advance', body, technician, facility)).rejects.toMatchObject({
      status: 403,
    });
    await post('laboratory/advance', body, reviewer, facility);
    await expect(post('laboratory/advance', body, reviewer, facility)).rejects.toMatchObject({
      status: 409,
    });
    await post(
      'laboratory/advance',
      { ...body, version: String(order.version + 1) },
      reviewer,
      facility,
    );
    const portal = (await get(
      'portal',
      patient,
      facility,
    )) as import('../domain/portal').PatientPortal;
    expect(portal.patient.id).toBe('TC-MERIDIAN-01001');
    expect(
      portal.records.every(
        (row) => row.status === 'Published' && row.patientId === portal.patient.id,
      ),
    ).toBe(true);
    await expect(
      post('portal/passes', { appointmentId: 'mer-central-A-0-2' }, patient, facility),
    ).rejects.toMatchObject({ status: 404 });
  });

  it('exposes token numbers and clinical departments on approved signage without identity fields', async () => {
    const feed = (await get(
      'queue-display?facility=mer-central',
    )) as import('../domain/operations').QueueDisplayData;
    expect(feed.calling.length).toBeGreaterThan(0);
    expect(
      feed.calling.every((token) => Object.keys(token).sort().join(',') === 'number,specialty'),
    ).toBe(true);
    await expect(get('queue-display?facility=sunrise')).rejects.toMatchObject({ status: 404 });
  });
});

describe('fixture contract', () => {
  it('generates deterministic tenant identities and linked outpatient records', () => {
    const date = '2026-11-26';
    const dataset = seed(date, true);
    expect(seed(date, true)).toEqual(dataset);
    const patients = new Map(dataset.patients.map((row) => [row.id, row]));
    const appointments = new Map(dataset.appointments.map((row) => [row.id, row]));
    const encounters = new Map(dataset.encounters.map((row) => [row.id, row]));
    const invoices = new Map(dataset.invoices.map((row) => [row.id, row]));
    expect(dataset.appointments.every((row) => patients.has(row.patientId))).toBe(true);
    expect(
      dataset.encounters.every(
        (row) => appointments.get(row.appointmentId)?.patientId === row.patientId,
      ),
    ).toBe(true);
    expect(
      dataset.invoices.every(
        (row) =>
          row.encounterId !== undefined &&
          encounters.get(row.encounterId)?.patientId === row.patientId,
      ),
    ).toBe(true);
    expect(dataset.payments.every((row) => invoices.has(row.invoiceId))).toBe(true);
  });
});

describe('platform authorization and entitlements', () => {
  it('authorizes incident transitions and returns only platform event metadata', async () => {
    const operations = await login('operations');
    const admin = await login('platform');
    await expect(get('platform-operations', admin)).rejects.toMatchObject({ status: 403 });
    const created = (await post(
      'platform-operations/incidents',
      {
        title: 'Investigate delayed workflow refresh',
        service: 'Queue display',
        priority: 'High',
      },
      operations,
    )) as { id: string };
    const transition = (version: string) =>
      handle(
        new HttpRequest(
          'PATCH',
          '/api/v1/platform-operations/incidents',
          { id: created.id, version },
          { headers: headers(operations) },
        ),
      );
    await transition('1');
    await expect(transition('1')).rejects.toMatchObject({ status: 409 });
    await transition('2');
    await expect(transition('3')).rejects.toMatchObject({ status: 409 });
    const overview = (await get(
      'platform-operations',
      operations,
    )) as import('../domain/platform-operations').PlatformOperationsData;
    expect(overview.incidents).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: created.id, status: 'Resolved' })]),
    );
    expect(overview.activity.some((field) => field.type === 'IncidentResolved')).toBe(true);
    expect(JSON.stringify(overview.activity)).not.toContain('entityId');
  });
  it('keeps subscription administration and network metrics inside their assigned scopes', async () => {
    const success = await login('success');
    const network = await login('network');
    const executive = await login('executive');
    await expect(get('platform', success)).rejects.toMatchObject({ status: 403 });
    await expect(get('network', executive, 'mer-central')).rejects.toMatchObject({ status: 403 });
    await expect(get('network', network, 'sunrise')).rejects.toMatchObject({ status: 403 });
    const comparisons = (await get('network', network, 'mer-central')) as {
      facility: { id: string };
    }[];
    expect(comparisons.map((row) => row.facility.id).sort()).toEqual(['mer-central', 'mer-north']);
    expect(JSON.stringify(comparisons)).not.toContain('patientId');
    const update = (body: Record<string, string>) =>
      handle(
        new HttpRequest('PATCH', '/api/v1/subscriptions', body, { headers: headers(success) }),
      );
    await expect(
      update({ organisationId: 'meridian', action: 'plan', version: '0', plan: 'Clinic' }),
    ).rejects.toMatchObject({ status: 409 });
    await update({ organisationId: 'meridian', action: 'review', version: '0' });
    await expect(
      update({ organisationId: 'meridian', action: 'plan', version: '0', plan: 'Hospital' }),
    ).rejects.toMatchObject({ status: 409 });
    await expect(get('subscriptions', success)).resolves.toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          organisation: expect.objectContaining({
            id: 'meridian',
            subscriptionVersion: 1,
            reviewedOn: dayInIndia(),
          }),
        }),
      ]),
    );
  });
  it('reprojects named access on existing sessions and confines each role to its facility', async () => {
    const admin = await login('platform');
    const reception = await login('reception');
    const organization = (await post(
      'platform/organizations',
      { name: 'Windward Clinic', plan: 'Clinic' },
      admin,
    )) as { id: string };
    const facility = (await post(
      'platform/facilities',
      { tenantId: organization.id, name: 'Windward South', city: 'Pune' },
      admin,
    )) as { id: string };
    const configure = (operation: string, body: Record<string, string>) =>
      handle(
        new HttpRequest(
          'PATCH',
          '/api/v1/platform/' + operation,
          { facilityId: facility.id, ...body },
          { headers: headers(admin) },
        ),
      );
    const grant = { account: 'reception', role: 'cashier', active: 'true', version: '0' };
    await expect(configure('membership', { ...grant, account: 'patient' })).rejects.toMatchObject({
      status: 422,
    });
    await configure('membership', grant);
    await expect(get('billing', reception, facility.id)).rejects.toMatchObject({ status: 403 });
    await configure('activation', { active: 'true', version: '1' });
    await expect(get('billing', reception, facility.id)).resolves.toEqual([]);
    await expect(get('billing', reception, 'mer-central')).rejects.toMatchObject({ status: 403 });
    await expect(get('patients', reception, facility.id)).rejects.toMatchObject({ status: 403 });
    await expect(get('patients', reception, 'mer-central')).resolves.toHaveProperty('patients');
    await expect(configure('membership', { ...grant, active: 'false' })).rejects.toMatchObject({
      status: 409,
    });
    await configure('membership', { ...grant, active: 'false', version: '1' });
    await expect(get('billing', reception, facility.id)).rejects.toMatchObject({ status: 403 });
    await expect(
      post('billing/payments', { invoiceId: 'irrelevant' }, reception, facility.id),
    ).rejects.toMatchObject({ status: 403 });
  });
  it('provisions an organisation and a facility without sharing clinical access', async () => {
    const admin = await login('platform');
    const staff = await login('reception');
    await expect(get('platform', staff)).rejects.toMatchObject({ status: 403 });
    await expect(get('appointments', admin, 'mer-central')).rejects.toMatchObject({ status: 403 });
    const organisation = (await post(
      'platform/organizations',
      { name: 'Juniper Healthcare', plan: 'Hospital' },
      admin,
    )) as { id: string };
    const facility = (await post(
      'platform/facilities',
      { tenantId: organisation.id, name: 'Juniper East Hospital', city: 'Pune' },
      admin,
    )) as { id: string };
    await expect(get('patients', staff, facility.id)).rejects.toMatchObject({ status: 403 });
    await expect(
      post('platform/organizations', { name: 'juniper healthcare', plan: 'Hospital' }, admin),
    ).rejects.toMatchObject({ status: 409 });
  });

  it('enforces the live configuration record and rejects stale versions or ineligible plans', async () => {
    const admin = await login('platform');
    const staff = await login('executive');
    const context = 'mer-central';
    const setup = (id: string, version: string, inpatient: string) =>
      handle(
        new HttpRequest(
          'PATCH',
          '/api/v1/platform/entitlements',
          { facilityId: id, version, inpatient },
          { headers: headers(admin) },
        ),
      );
    await expect(setup('sunrise', '1', 'true')).rejects.toMatchObject({ status: 409 });
    await expect(get('beds', staff, context)).resolves.toHaveProperty('beds');
    await setup(context, '1', 'false');
    await expect(get('beds', staff, context)).rejects.toMatchObject({ status: 403 });
    await expect(setup(context, '1', 'true')).rejects.toMatchObject({ status: 409 });
    await setup(context, '2', 'true');
    await expect(get('beds', staff, context)).resolves.toHaveProperty('beds');
  });
});

describe('scheduling and queue transitions', () => {
  it('enforces schedule blocks on staff, portal and waitlist booking with scoped release', async () => {
    const [reception, executive, patient, clinician] = await Promise.all([
      login('reception'),
      login('executive'),
      login('patient'),
      login('clinician'),
    ]);
    const facility = 'mer-central';
    const day = shiftDay(dayInIndia(), 2);
    const entryFields = { patientId: 'TC-MERIDIAN-01001', practitionerId: 'mer-central-DR-1', day };
    const blockFields = {
      practitionerId: entryFields.practitionerId,
      day,
      start: '09:00',
      end: '09:15',
      reason: 'Clinician leave',
    };
    const appointmentFields = { ...entryFields, time: '09:00' };
    const view = (session: Session, selectedFacility = facility) =>
      get('scheduling?day=' + day, session, selectedFacility) as Promise<SchedulingDay>;
    const query = `?day=${day}&practitionerId=${entryFields.practitionerId}`;
    await expect(view(clinician)).rejects.toMatchObject({ status: 403 });
    await expect(view(reception, 'mer-north')).rejects.toMatchObject({ status: 403 });
    await expect(
      post('scheduling/exceptions', blockFields, reception, facility),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      post('scheduling/waitlist', entryFields, executive, facility),
    ).rejects.toMatchObject({ status: 403 });
    const { id: entryId } = (await post(
      'scheduling/waitlist',
      entryFields,
      reception,
      facility,
    )) as { id: string };
    await expect(
      post('scheduling/waitlist', entryFields, reception, facility),
    ).rejects.toMatchObject({ status: 409 });
    await expect(
      post('scheduling/exceptions', { ...blockFields, end: '09:07' }, executive, facility),
    ).rejects.toMatchObject({ status: 422 });
    const { id: exceptionId } = (await post(
      'scheduling/exceptions',
      blockFields,
      executive,
      facility,
    )) as { id: string };
    await expect(
      post('scheduling/exceptions', { ...blockFields, end: '09:30' }, executive, facility),
    ).rejects.toMatchObject({ status: 409 });
    await expect(
      get('appointments/availability' + query, reception, facility),
    ).resolves.not.toContain('09:00');
    await expect(get('portal/availability' + query, patient, facility)).resolves.not.toContain(
      '09:00',
    );
    await expect(get('portal/availability' + query, reception, facility)).rejects.toMatchObject({
      status: 403,
    });
    await expect(
      post('appointments', appointmentFields, reception, facility),
    ).rejects.toMatchObject({ status: 409 });
    await expect(
      post('portal/appointments', appointmentFields, patient, facility),
    ).rejects.toMatchObject({ status: 409 });
    const confirmed = (await post(
      'appointments',
      { ...entryFields, patientId: 'TC-MERIDIAN-01002', time: '09:15' },
      reception,
      facility,
    )) as { id: string };
    await expect(
      patch(
        'appointments/reschedule',
        { ...appointmentFields, appointmentId: confirmed.id, version: '0' },
        reception,
        facility,
      ),
    ).rejects.toMatchObject({ status: 409 });
    const booking = { entryId, version: '1', action: 'book', time: '09:00' };
    await expect(
      patch('scheduling/waitlist/status', booking, reception, facility),
    ).rejects.toMatchObject({ status: 409 });
    await expect(
      patch('scheduling/exceptions/release', { exceptionId }, executive, 'mer-north'),
    ).rejects.toMatchObject({ status: 404 });
    await patch('scheduling/exceptions/release', { exceptionId }, executive, facility);
    await expect(
      patch('scheduling/exceptions/release', { exceptionId }, executive, facility),
    ).rejects.toMatchObject({ status: 409 });
    const active = (await view(reception)).waitlist.find((row) => row.id === entryId)!;
    expect(active.availableTimes).toContain('09:00');
    expect(active.availableTimes).not.toContain('09:15');
    const commands = await Promise.allSettled([
      patch('scheduling/waitlist/status', booking, reception, facility),
      patch('scheduling/waitlist/status', booking, reception, facility),
    ]);
    expect(commands.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(commands).toContainEqual(
      expect.objectContaining({
        status: 'rejected',
        reason: expect.objectContaining({ status: 409 }),
      }),
    );
    const appointment = await db.appointments
      .where('[facilityId+practitionerId+day+time]')
      .equals([facility, entryFields.practitionerId, day, '09:00'])
      .toArray();
    expect(appointment).toHaveLength(1);
    expect(appointment[0]).toMatchObject({
      patientId: entryFields.patientId,
      status: 'Booked',
      pass: expect.any(String),
    });
    await expect(
      post('scheduling/exceptions', blockFields, executive, facility),
    ).rejects.toMatchObject({
      status: 409,
      message: expect.stringContaining('existing appointment'),
    });
    expect((await view(executive)).waitlist.find((row) => row.id === entryId)).toMatchObject({
      status: 'Booked',
      version: 2,
      bookedTime: '09:00',
    });
  });

  it('retains waitlist withdrawal history, denies expired requests and permits another request', async () => {
    const user = await login('reception');
    const facility = 'mer-central';
    const day = shiftDay(dayInIndia(), 3);
    const fields = { patientId: 'TC-MERIDIAN-01002', practitionerId: 'mer-central-DR-2', day };
    const { id } = (await post('scheduling/waitlist', fields, user, facility)) as { id: string };
    await patch(
      'scheduling/waitlist/status',
      { entryId: id, version: '1', action: 'withdraw' },
      user,
      facility,
    );
    const { id: nextId } = (await post('scheduling/waitlist', fields, user, facility)) as {
      id: string;
    };
    expect(nextId).not.toBe(id);
    const view = (await get('scheduling?day=' + day, user, facility)) as SchedulingDay;
    expect(view.waitlist.find((row) => row.id === id)?.status).toBe('Withdrawn');
    const yesterday = shiftDay(dayInIndia(), -1);
    await db.waitlist.update(nextId, { day: yesterday });
    const prior = (await get('scheduling?day=' + yesterday, user, facility)) as SchedulingDay;
    expect(prior.waitlist.find((row) => row.id === nextId)).toMatchObject({
      status: 'Expired',
      availableTimes: [],
    });
    await expect(
      patch(
        'scheduling/waitlist/status',
        { entryId: nextId, version: '1', action: 'book', time: '10:00' },
        user,
        facility,
      ),
    ).rejects.toMatchObject({ status: 409 });
  });

  it('rotates appointment passes, rejects stale changes, and releases cancelled slots', async () => {
    const user = await login('reception');
    const facility = 'mer-central';
    const day = dayInIndia();
    const details = {
      patientId: 'TC-MERIDIAN-01004',
      practitionerId: 'mer-central-DR-1',
      day,
      time: '16:45',
    };
    const appointment = (await post('appointments', details, user, facility)) as {
      id: string;
      pass: string;
    };
    const edit = (operation: string, body: Record<string, string>) =>
      handle(
        new HttpRequest(
          'PATCH',
          '/api/v1/appointments/' + operation,
          { appointmentId: appointment.id, ...body },
          { headers: headers(user, facility) },
        ),
      );
    const updated = (await edit('reschedule', { ...details, time: '16:30', version: '0' })) as {
      id: string;
      pass: string;
    };
    expect(updated.id).toBe(appointment.id);
    expect(updated.pass).not.toBe(appointment.pass);
    await expect(
      post('queue/check-in', { pass: appointment.pass }, user, facility),
    ).rejects.toMatchObject({ status: 404 });
    await expect(edit('cancel', { version: '0' })).rejects.toMatchObject({ status: 409 });
    await edit('cancel', { version: '1' });
    await expect(
      post('queue/check-in', { pass: updated.pass }, user, facility),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      get('appointments/availability?practitionerId=mer-central-DR-1&day=' + day, user, facility),
    ).resolves.toEqual(expect.arrayContaining(['16:30', '16:45']));
  });
});

describe('medication authorization and dispensing', () => {
  it('keeps drafts off the dispensing queue and posts exactly one charge and stock movement', async () => {
    const desk = await login('reception');
    const clinician = await login('clinician');
    const pharmacist = await login('pharmacy');
    const cashier = await login('cashier');
    const facility = 'mer-central';
    const booking = (await post(
      'appointments',
      {
        patientId: 'TC-MERIDIAN-01005',
        practitionerId: 'mer-central-DR-1',
        day: dayInIndia(),
        time: '15:15',
      },
      desk,
      facility,
    )) as { id: string; pass: string };
    await post('queue/check-in', { pass: booking.pass }, desk, facility);
    await post('queue/call', { appointmentId: booking.id }, desk, facility);
    const encounter = (await post(
      'clinical/start',
      { appointmentId: booking.id },
      clinician,
      facility,
    )) as { id: string };
    const draft = (await post(
      'clinical/prescriptions',
      { encounterId: encounter.id, productId: 'hydration', quantity: '3' },
      clinician,
      facility,
    )) as { id: string };
    const feed = (await get(
      'pharmacy',
      pharmacist,
      facility,
    )) as import('../domain/pharmacy').PharmacyData;
    expect(feed.prescriptions.some((row) => row.prescription.id === draft.id)).toBe(false);
    await expect(
      post(
        'pharmacy/dispense',
        { prescriptionId: draft.id, lotId: 'mer-central-hydration-1' },
        pharmacist,
        facility,
      ),
    ).rejects.toMatchObject({ status: 409 });
    await post('clinical/prescriptions/sign', { prescriptionId: draft.id }, clinician, facility);
    await expect(
      post(
        'pharmacy/dispense',
        { prescriptionId: draft.id, lotId: 'mer-central-hydration-2' },
        pharmacist,
        facility,
      ),
    ).rejects.toMatchObject({ status: 409 });
    const lotId = 'mer-central-hydration-1';
    const stock = (await db.stockLots.get(lotId))!.onHand;
    const dispense = () =>
      post('pharmacy/dispense', { prescriptionId: draft.id, lotId }, pharmacist, facility);
    const requests = await Promise.allSettled([dispense(), dispense()]);
    expect(requests.map((result) => result.status).sort()).toEqual(['fulfilled', 'rejected']);
    expect((await db.stockLots.get(lotId))?.onHand).toBe(stock - 3);
    expect(await db.stockMovements.where('prescriptionId').equals(draft.id).count()).toBe(1);
    expect(await db.invoices.where('prescriptionId').equals(draft.id).count()).toBe(1);
    await post(
      'clinical/complete',
      { appointmentId: booking.id, observation: 'History reviewed and findings documented.' },
      clinician,
      facility,
    );
    await post(
      'billing/invoices',
      { encounterId: encounter.id, service: 'Outpatient consultation' },
      cashier,
      facility,
    );
    expect(await db.invoices.where('encounterId').equals(encounter.id).count()).toBe(2);
  });

  it('receives batches once per reference and serializes supplier returns against on-hand stock', async () => {
    const facility = 'mer-central';
    const [pharmacist, cashier] = await Promise.all([login('pharmacy'), login('cashier')]);
    const receive = 'pharmacy/stock/receipts';
    const supplierReturn = 'pharmacy/stock/supplier-returns';
    const record = {
      productId: 'dressing',
      batch: 'demo-r42',
      expiresOn: shiftDay(dayInIndia(), 70),
      quantity: '3',
      reference: 'grn-9001',
    };
    await expect(post(receive, record, cashier, facility)).rejects.toMatchObject({ status: 403 });
    await expect(
      post(receive, { ...record, quantity: '3.5' }, pharmacist, facility),
    ).rejects.toMatchObject({ status: 422 });
    await expect(
      post(receive, { ...record, expiresOn: shiftDay(dayInIndia(), -1) }, pharmacist, facility),
    ).rejects.toMatchObject({ status: 422 });
    const outcomes = await Promise.allSettled([
      post(receive, record, pharmacist, facility),
      post(receive, { ...record, reference: 'GRN-9001' }, pharmacist, facility),
    ]);
    expect(outcomes.map((item) => item.status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(outcomes).toContainEqual(
      expect.objectContaining({
        status: 'rejected',
        reason: expect.objectContaining({ status: 409 }),
      }),
    );
    await expect(
      post(
        receive,
        { ...record, reference: 'GRN-9002', expiresOn: shiftDay(record.expiresOn, 1) },
        pharmacist,
        facility,
      ),
    ).rejects.toMatchObject({ status: 409 });
    await post(
      receive,
      { ...record, reference: 'GRN-9002', batch: 'DEMO-R42', quantity: '2' },
      pharmacist,
      facility,
    );
    const feed = async () => (await get('pharmacy', pharmacist, facility)) as PharmacyData;
    const lot = (await feed()).lots.find((item) => item.batch === 'DEMO-R42')!;
    expect(lot).toMatchObject({ onHand: 5, quarantined: 0 });
    const correction = {
      lotId: lot.id,
      quantity: '4',
      reference: 'SR-8001',
      reason: 'Supplier recall',
    };
    await expect(
      post(supplierReturn, { ...correction, lotId: 'mer-north-dressing-1' }, pharmacist, facility),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      post(supplierReturn, { ...correction, reason: 'Other' }, pharmacist, facility),
    ).rejects.toMatchObject({ status: 422 });
    const returns = await Promise.allSettled([
      post(supplierReturn, correction, pharmacist, facility),
      post(supplierReturn, { ...correction, reference: 'SR-8002' }, pharmacist, facility),
    ]);
    expect(returns.map((item) => item.status).sort()).toEqual(['fulfilled', 'rejected']);
    const view = await feed();
    expect(view.lots.filter((row) => row.batch === lot.batch)).toMatchObject([
      { id: lot.id, onHand: 1 },
    ]);
    const ledger = view.activity
      .filter((row) => row.movement.lotId === lot.id)
      .map((row) => row.movement);
    expect(ledger).toHaveLength(3);
    expect(ledger).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: 'Received', quantity: 3, reference: 'GRN-9001' }),
        expect.objectContaining({ kind: 'Received', quantity: 2, reference: 'GRN-9002' }),
        expect.objectContaining({ kind: 'Supplier return', quantity: -4 }),
      ]),
    );
    await db.facilities.update(facility, { active: false });
    try {
      await expect(get('pharmacy', pharmacist, facility)).rejects.toMatchObject({ status: 403 });
      await expect(post(receive, record, pharmacist, facility)).rejects.toMatchObject({
        status: 403,
      });
    } finally {
      await db.facilities.update(facility, { active: true });
    }
  }, 90_000);

  it('quarantines patient returns and credits only the outstanding medication charge', async () => {
    const facility = 'mer-central';
    const patientId = 'TC-MERIDIAN-01001';
    const practitionerId = 'mer-central-DR-1';
    const [desk, clinician, pharmacist, cashier, patient] = await Promise.all(
      ['reception', 'clinician', 'pharmacy', 'cashier', 'patient'].map(login),
    );
    const day = dayInIndia();
    const times = (await get(
      'appointments/availability?practitionerId=' +
        practitionerId +
        '&day=' +
        day +
        '&patientId=' +
        patientId,
      desk,
      facility,
    )) as string[];
    const visit = (await post(
      'appointments',
      { patientId, practitionerId, day, time: times.at(-1)! },
      desk,
      facility,
    )) as { id: string; pass: string };
    await post('queue/check-in', { pass: visit.pass }, desk, facility);
    await post('queue/call', { appointmentId: visit.id }, desk, facility);
    const { id: encounterId } = (await post(
      'clinical/start',
      { appointmentId: visit.id },
      clinician,
      facility,
    )) as { id: string };
    const { id: prescriptionId } = (await post(
      'clinical/prescriptions',
      { encounterId, productId: 'hydration', quantity: '3' },
      clinician,
      facility,
    )) as { id: string };
    await post('clinical/prescriptions/sign', { prescriptionId }, clinician, facility);
    const path = 'pharmacy/medication-returns';
    const fields = {
      prescriptionId,
      quantity: '1',
      reference: 'PR-7001',
      reason: 'Unused medication returned',
    };
    await expect(post(path, fields, pharmacist, facility)).rejects.toMatchObject({ status: 409 });
    const lotId = 'mer-central-hydration-1';
    await post('pharmacy/dispense', { prescriptionId, lotId }, pharmacist, facility);
    const invoice = (await db.invoices.where('prescriptionId').equals(prescriptionId).first())!;
    const cashierInvoice = async () =>
      ((await get('billing?day=' + day, cashier, facility)) as InvoiceRow[]).find(
        (row) => row.invoice.id === invoice.id,
      );
    expect(await cashierInvoice()).toMatchObject({ totalMinor: 9600, balanceMinor: 9600 });
    const lotBefore = (await db.stockLots.get(lotId))!.onHand;
    await expect(
      post(path, { ...fields, quantity: '4' }, pharmacist, facility),
    ).rejects.toMatchObject({ status: 409 });
    await post(path, fields, pharmacist, facility);
    await expect(post(path, fields, pharmacist, facility)).rejects.toMatchObject({ status: 409 });
    expect(await cashierInvoice()).toMatchObject({
      totalMinor: 9600,
      balanceMinor: 6400,
      creditedMinor: 3200,
      reviewMinor: 0,
    });
    const portal = async () => (await get('portal', patient, facility)) as PatientPortal;
    expect((await portal()).medications).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: prescriptionId, quantity: 3, returnedQuantity: 1 }),
      ]),
    );
    await post('billing/payments', { invoiceId: invoice.id }, cashier, facility);
    expect(await db.payments.where('invoiceId').equals(invoice.id).first()).toMatchObject({
      amountMinor: 6400,
    });
    const second = { ...fields, quantity: '2', reference: 'PR-7002' };
    const attempts = await Promise.allSettled([
      post(path, second, pharmacist, facility),
      post(path, { ...second, reference: 'PR-7003' }, pharmacist, facility),
    ]);
    expect(attempts.map((item) => item.status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(await cashierInvoice()).toMatchObject({
      balanceMinor: 0,
      creditedMinor: 3200,
      reviewMinor: 6400,
    });
    const view = (await get('pharmacy', pharmacist, facility)) as PharmacyData;
    expect(view.lots.find((lot) => lot.id === lotId)).toMatchObject({
      onHand: lotBefore,
      quarantined: 3,
    });
    expect(
      view.prescriptions.find((row) => row.prescription.id === prescriptionId)?.returnedQuantity,
    ).toBe(3);
    expect((await portal()).invoices.find((row) => row.id === invoice.id)).toMatchObject({
      balanceMinor: 0,
      reviewMinor: 6400,
    });
    expect(await db.invoices.get(invoice.id)).toEqual(invoice);
    const officer = await login('finance');
    const financePath = 'finance?day=' + day;
    const before = (await get(financePath, officer, facility)) as FinanceData;
    const review = before.reviews.find(
      (row) => row.reference === 'PR-7002' || row.reference === 'PR-7003',
    )!;
    const decision = { movementId: review.id, outcome: 'Record local refund' };
    await expect(post('finance/refund-reviews', decision, cashier, facility)).rejects.toMatchObject(
      { status: 403 },
    );
    await expect(
      post('finance/refund-reviews', decision, officer, 'mer-north'),
    ).rejects.toMatchObject({ status: 404 });
    const refunds = await Promise.allSettled([
      post('finance/refund-reviews', decision, officer, facility),
      post('finance/refund-reviews', decision, officer, facility),
    ]);
    expect(refunds.map((row) => row.status).sort()).toEqual(['fulfilled', 'rejected']);
    const after = (await get(financePath, officer, facility)) as FinanceData;
    expect(after.summary.refundedMinor - before.summary.refundedMinor).toBe(6400);
    expect(after.summary.netMinor).toBe(before.summary.netMinor - 6400);
    const executive = await login('executive');
    expect(
      ((await get('overview?day=' + day, executive, facility)) as DashboardData).metrics
        .revenueMinor,
    ).toBe(after.summary.netMinor);
    expect(await cashierInvoice()).toMatchObject({
      balanceMinor: 0,
      reviewMinor: 0,
      refundedMinor: 6400,
    });
    expect((await portal()).invoices.find((row) => row.id === invoice.id)).toMatchObject({
      balanceMinor: 0,
      reviewMinor: 0,
      refundedMinor: 6400,
    });
    await expect(
      post('billing/payments', { invoiceId: invoice.id }, cashier, facility),
    ).rejects.toMatchObject({ status: 409 });
  }, 90_000);
});

describe('insurance and daily reconciliation', () => {
  it('guards claim stages, posts the approved portion once, and locks a matched collection day', async () => {
    const facility = 'mer-central';
    const day = dayInIndia();
    const [coordinator, finance, cashier] = await Promise.all(
      ['claims', 'finance', 'cashier'].map(login),
    );
    const seenPatients = new Set<string>();
    const encounters = await db.encounters
      .where('facilityId')
      .equals(facility)
      .filter((row) => {
        if (!row.signedAt || seenPatients.has(row.patientId)) return false;
        seenPatients.add(row.patientId);
        return true;
      })
      .limit(2)
      .toArray();
    const ids = ['contract-insured-invoice', 'contract-uncollected-invoice'];
    await db.invoices.bulkAdd(
      encounters.map((encounter, index) => ({
        id: ids[index],
        facilityId: facility,
        patientId: encounter.patientId,
        encounterId: encounter.id,
        day,
        lines: [
          { description: 'Insurance evaluation consultation', unitMinor: 57_000, quantity: 1 },
        ],
      })),
    );
    const [invoiceId, otherInvoiceId] = ids;
    await expect(get('finance?day=' + day, coordinator, facility)).rejects.toMatchObject({
      status: 403,
    });
    await expect(get('insurance?day=' + day, finance, facility)).rejects.toMatchObject({
      status: 403,
    });
    const policy = {
      invoiceId,
      payer: 'Meridian Health Cover',
      policy: 'TEST-2026',
      startsOn: day,
      expiresOn: shiftDay(day, 45),
    };
    await expect(
      post('insurance/coverage', { ...policy, startsOn: shiftDay(day, 1) }, coordinator, facility),
    ).rejects.toMatchObject({ status: 422 });
    const { id: coverageId } = (await post(
      'insurance/coverage',
      policy,
      coordinator,
      facility,
    )) as { id: string };
    await expect(
      post('insurance/coverage', { ...policy, policy: 'test-2026' }, coordinator, facility),
    ).rejects.toMatchObject({ status: 409 });
    await expect(
      post('insurance/claims', { invoiceId: otherInvoiceId, coverageId }, coordinator, facility),
    ).rejects.toMatchObject({ status: 404 });
    const { id: claimId } = (await post(
      'insurance/claims',
      { invoiceId, coverageId },
      coordinator,
      facility,
    )) as { id: string };
    await expect(
      post('insurance/claims', { invoiceId, coverageId }, coordinator, facility),
    ).rejects.toMatchObject({ status: 409 });
    await expect(post('billing/payments', { invoiceId }, cashier, facility)).rejects.toMatchObject({
      status: 409,
      message: expect.stringContaining('on hold'),
    });
    const update = (
      version: string,
      action: string,
      data: Record<string, string> = {},
      at = facility,
    ) => patch('insurance/claims/status', { claimId, version, action, ...data }, coordinator, at);
    await expect(
      update('1', 'authorise', { approvedMinor: '40000' }, 'mer-north'),
    ).rejects.toMatchObject({ status: 404 });
    await expect(update('1', 'submit')).rejects.toMatchObject({ status: 409 });
    await expect(update('1', 'authorise', { approvedMinor: '58000' })).rejects.toMatchObject({
      status: 422,
    });
    await update('1', 'authorise', { approvedMinor: '40000' });
    await expect(update('1', 'prepare')).rejects.toMatchObject({ status: 409 });
    await update('2', 'prepare');
    await update('3', 'submit');
    const settled = await Promise.allSettled([update('4', 'settle'), update('4', 'settle')]);
    expect(settled.map((row) => row.status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(await db.payments.where('claimId').equals(claimId).count()).toBe(1);
    const cases = (await get('insurance?day=' + day, coordinator, facility)) as InsuranceRow[];
    expect(cases.find((row) => row.invoiceId === invoiceId)).toMatchObject({
      balanceMinor: 17_000,
      claim: { status: 'Settled' },
    });
    await post('billing/payments', { invoiceId }, cashier, facility);
    const payments = await db.payments.where('invoiceId').equals(invoiceId).toArray();
    expect(payments.map((row) => row.amountMinor).sort((a, b) => a - b)).toEqual([17_000, 40_000]);
    const view = (await get('finance?day=' + day, finance, facility)) as FinanceData;
    expect(view.summary.payerMinor).toBe(40_000);
    expect(view.summary.netMinor).toBe(
      view.summary.patientMinor + view.summary.payerMinor - view.summary.refundedMinor,
    );
    const close = { day, countedMinor: String(view.summary.netMinor) };
    await expect(
      post(
        'finance/closes',
        { ...close, countedMinor: String(view.summary.netMinor + 1) },
        finance,
        facility,
      ),
    ).rejects.toMatchObject({ status: 409 });
    await post('finance/closes', close, finance, facility);
    await expect(post('finance/closes', close, finance, facility)).rejects.toMatchObject({
      status: 409,
    });
    await expect(
      post('billing/payments', { invoiceId: otherInvoiceId }, cashier, facility),
    ).rejects.toMatchObject({
      status: 409,
      message: expect.stringContaining('Collections are closed'),
    });
    expect(
      ((await get('finance?day=' + day, finance, facility)) as FinanceData).close,
    ).toMatchObject({ day, countedMinor: view.summary.netMinor });
  }, 90_000);
});

describe('inventory and procurement', () => {
  const facility = 'mer-central';

  it('approves, orders and receives into one ledger with scoped and versioned stock updates', async () => {
    const [stores, buyer, pharmacist, cashier] = await Promise.all(
      ['stores', 'procurement', 'pharmacy', 'cashier'].map(login),
    );
    const request = { productId: 'hydration', quantity: '10', purpose: 'Low stock' };
    const expiry = shiftDay(dayInIndia(), 100);
    const purchase = 'procurement/orders';
    const decision = 'procurement/requisitions/status';
    const receive = 'inventory/goods-receipts';
    const inventory = async () => (await get('inventory', stores, facility)) as InventoryData;
    await expect(get('inventory', cashier, facility)).rejects.toMatchObject({ status: 403 });
    await expect(get('procurement', stores, facility)).rejects.toMatchObject({ status: 403 });
    await expect(
      post('inventory/requisitions', { ...request, quantity: '0' }, stores, facility),
    ).rejects.toMatchObject({ status: 422 });
    const { id: requisitionId } = (await post(
      'inventory/requisitions',
      request,
      stores,
      facility,
    )) as { id: string };
    const approval = { requisitionId, version: '1', decision: 'approve' };
    const order = { requisitionId, version: '2', supplierId: 'mer-central-supplier-1' };
    await expect(post(purchase, { ...order, version: '1' }, buyer, facility)).rejects.toMatchObject(
      { status: 409 },
    );
    await expect(patch(decision, approval, stores, facility)).rejects.toMatchObject({
      status: 403,
    });
    await expect(patch(decision, approval, buyer, 'mer-north')).rejects.toMatchObject({
      status: 404,
    });
    await patch(decision, approval, buyer, facility);
    await expect(
      post(purchase, { ...order, supplierId: 'mer-north-supplier-1' }, buyer, facility),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      post(purchase, { ...order, supplierId: 'mer-central-supplier-2' }, buyer, facility),
    ).rejects.toMatchObject({ status: 422 });
    const orders = await Promise.allSettled([
      post(purchase, order, buyer, facility),
      post(purchase, order, buyer, facility),
    ]);
    expect(orders.map((row) => row.status).sort()).toEqual(['fulfilled', 'rejected']);
    const stored = (await db.purchaseOrders.where('requisitionId').equals(requisitionId).first())!;
    expect(stored).toMatchObject({ status: 'Ordered', quantity: 10, unitMinor: 2100 });
    expect((await inventory()).orders.find((row) => row.id === stored.id)).not.toHaveProperty(
      'unitMinor',
    );
    const delivery = {
      purchaseOrderId: stored.id,
      version: '1',
      batch: 'OP-RECEIVE-1',
      expiresOn: expiry,
      quantity: '6',
      reference: 'GRN-PROC-101',
    };
    await expect(post(receive, delivery, buyer, facility)).rejects.toMatchObject({ status: 403 });
    await expect(post(receive, delivery, stores, 'mer-north')).rejects.toMatchObject({
      status: 404,
    });
    await expect(
      post(receive, { ...delivery, quantity: '11' }, stores, facility),
    ).rejects.toMatchObject({ status: 409 });
    await expect(
      post(receive, { ...delivery, expiresOn: shiftDay(dayInIndia(), -1) }, stores, facility),
    ).rejects.toMatchObject({ status: 422 });
    await post(receive, delivery, stores, facility);
    expect(await db.purchaseOrders.get(stored.id)).toMatchObject({
      status: 'Partially received',
      receivedQuantity: 6,
      version: 2,
    });
    await expect(
      patch(
        'procurement/orders/cancel',
        { purchaseOrderId: stored.id, version: '2' },
        buyer,
        facility,
      ),
    ).rejects.toMatchObject({ status: 409 });
    await expect(
      post(
        receive,
        { ...delivery, version: '2', quantity: '4', reference: 'grn-proc-101' },
        stores,
        facility,
      ),
    ).rejects.toMatchObject({ status: 409, message: expect.stringContaining('reference') });
    const final = { ...delivery, version: '2', quantity: '4', reference: 'GRN-PROC-102' };
    await expect(
      post(receive, { ...final, expiresOn: shiftDay(expiry, 1) }, stores, facility),
    ).rejects.toMatchObject({ status: 409 });
    const deliveries = await Promise.allSettled([
      post(receive, final, stores, facility),
      post(receive, final, stores, facility),
    ]);
    expect(deliveries.map((row) => row.status).sort()).toEqual(['fulfilled', 'rejected']);
    const view = await inventory();
    const lot = view.lots.find((row) => row.batch === delivery.batch)!;
    expect(lot.onHand).toBe(10);
    const receipts = view.orders.find((row) => row.id === stored.id);
    expect(receipts).toMatchObject({ status: 'Received', receivedQuantity: 10 });
    expect(receipts?.receipts).toHaveLength(2);
    expect(receipts?.receipts.every((row) => row.lotId === lot.id)).toBe(true);
    const count = {
      lotId: lot.id,
      expectedOnHand: '10',
      countedOnHand: '8',
      reference: 'CNT-PROC-101',
      reason: 'Cycle count',
    };
    await post('inventory/counts', count, stores, facility);
    await expect(
      post('inventory/counts', { ...count, reference: 'CNT-PROC-102' }, stores, facility),
    ).rejects.toMatchObject({ status: 409, message: expect.stringContaining('Stock changed') });
    const pharmacy = (await get('pharmacy', pharmacist, facility)) as PharmacyData;
    expect(pharmacy.lots.find((row) => row.id === lot.id)).toMatchObject({
      onHand: 8,
      quarantined: 0,
    });
    const moves = pharmacy.activity
      .filter((row) => row.batch === lot.batch)
      .map((row) => row.movement);
    expect(moves).toHaveLength(3);
    expect(moves).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: 'Received', purchaseOrderId: stored.id, quantity: 6 }),
        expect.objectContaining({ kind: 'Received', purchaseOrderId: stored.id, quantity: 4 }),
        expect.objectContaining({ kind: 'Count adjustment', countedOnHand: 8, quantity: -2 }),
      ]),
    );
    const outside = (await get('procurement', buyer, 'mer-north')) as ProcurementData;
    expect(outside.orders).not.toContainEqual(expect.objectContaining({ id: stored.id }));
  }, 90_000);

  it('honours withdrawn and rejected requests and blocks receiving on a cancelled order', async () => {
    const [stores, buyer] = await Promise.all(['stores', 'procurement'].map(login));
    const request = { productId: 'saline', quantity: '4', purpose: 'Routine replenishment' };
    const create = async () =>
      ((await post('inventory/requisitions', request, stores, facility)) as { id: string }).id;
    const withdrawn = await create();
    await patch(
      'inventory/requisitions/withdraw',
      { requisitionId: withdrawn, version: '1' },
      stores,
      facility,
    );
    const approve = (id: string, decision = 'approve') =>
      patch(
        'procurement/requisitions/status',
        { requisitionId: id, version: '1', decision },
        buyer,
        facility,
      );
    await expect(approve(withdrawn)).rejects.toMatchObject({ status: 409 });
    const rejected = await create();
    await approve(rejected, 'reject');
    const purchase = (id: string) =>
      post(
        'procurement/orders',
        { requisitionId: id, version: '2', supplierId: 'mer-central-supplier-2' },
        buyer,
        facility,
      );
    await expect(purchase(rejected)).rejects.toMatchObject({ status: 409 });
    const approved = await create();
    await approve(approved);
    const { id: purchaseOrderId } = (await purchase(approved)) as { id: string };
    await patch('procurement/orders/cancel', { purchaseOrderId, version: '1' }, buyer, facility);
    await expect(
      post(
        'inventory/goods-receipts',
        { purchaseOrderId, version: '2', quantity: '1' },
        stores,
        facility,
      ),
    ).rejects.toMatchObject({ status: 409 });
    expect(await db.goodsReceipts.where('purchaseOrderId').equals(purchaseOrderId).count()).toBe(0);
    await db.facilities.update(facility, { active: false });
    try {
      await expect(get('inventory', stores, facility)).rejects.toMatchObject({ status: 403 });
      await expect(get('procurement', buyer, facility)).rejects.toMatchObject({ status: 403 });
    } finally {
      await db.facilities.update(facility, { active: true });
    }
  }, 90_000);
});

describe('hospital support and transport', () => {
  const facility = 'mer-central';
  const branch = 'mer-north';

  it('keeps housekeeping and bed availability consistent and completes scoped support requests', async () => {
    const [support, admissions, dispatcher] = await Promise.all(
      ['support', 'admissions', 'transport'].map(login),
    );
    const worklist = async (at = facility) =>
      (await get('hospital-support', support, at)) as SupportData;
    await expect(get('hospital-support', dispatcher, facility)).rejects.toMatchObject({
      status: 403,
    });
    const overview = await worklist();
    const first = overview.tasks.find(
      (row) => row.service === 'Housekeeping' && row.status === 'Queued',
    )!;
    const bedId = first.service === 'Housekeeping' ? first.bedId : '';
    const change = (taskId: string, version: string, action: string, at = facility) =>
      patch('hospital-support/tasks/status', { taskId, version, action }, support, at);
    await expect(change(first.id, '1', 'start', branch)).rejects.toMatchObject({ status: 404 });
    expect((await worklist(branch)).tasks.some((row) => row.id === first.id)).toBe(false);
    await expect(change(first.id, String(first.version), 'complete')).rejects.toMatchObject({
      status: 409,
    });
    await expect(change(first.id, String(first.version), 'cancel')).rejects.toMatchObject({
      status: 409,
    });
    const started = await Promise.allSettled(
      ['start', 'start'].map((action) => change(first.id, String(first.version), action)),
    );
    expect(started.map((result) => result.status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(await db.beds.get(bedId)).toMatchObject({ status: 'Cleaning' });
    await change(first.id, String(first.version + 1), 'complete');
    expect(await db.beds.get(bedId)).toMatchObject({ status: 'Available' });
    expect(await db.supportTasks.get(first.id)).toMatchObject({
      status: 'Completed',
      changedBy: 'support',
    });
    await expect(post('beds/release', { bedId }, admissions, facility)).rejects.toMatchObject({
      status: 409,
    });

    const legacy = (await worklist()).tasks.find(
      (row) => row.service === 'Housekeeping' && row.status === 'Queued',
    )!;
    if (legacy.service !== 'Housekeeping') throw new Error('Expected a housekeeping fixture.');
    await post('beds/release', { bedId: legacy.bedId }, admissions, facility);
    expect(await db.supportTasks.get(legacy.id)).toMatchObject({
      status: 'Completed',
      changedBy: 'admissions',
    });
    const fields = {
      service: 'CSSD',
      request: 'Sterile set delivery',
      location: overview.locations[0],
    };
    const create = (changes = {}) =>
      post('hospital-support/tasks', { ...fields, ...changes }, support, facility);
    await expect(create({ location: 'Foreign ward' })).rejects.toMatchObject({ status: 422 });
    await expect(create({ service: 'Dietary' })).rejects.toMatchObject({ status: 422 });
    const { id: taskId } = (await create()) as { id: string };
    await change(taskId, '1', 'start');
    await expect(change(taskId, '1', 'complete')).rejects.toMatchObject({ status: 409 });
    await expect(change(taskId, '2', 'cancel')).rejects.toMatchObject({ status: 409 });
    await change(taskId, '2', 'complete');
    expect((await worklist()).tasks).toContainEqual(
      expect.objectContaining({ id: taskId, status: 'Completed' }),
    );
  }, 90_000);

  it('validates pickup and unit allocation, records handoff and enforces facility capability', async () => {
    const [dispatch, admissions, support] = await Promise.all(
      ['transport', 'admissions', 'support'].map(login),
    );
    const worklist = async (at = facility) =>
      (await get('patient-transport', dispatch, at)) as TransportData;
    await expect(get('patient-transport', support, facility)).rejects.toMatchObject({
      status: 403,
    });
    const usedPatients = new Set(
      (await db.admissions.where('facilityId').equals(facility).toArray()).map(
        (row) => row.patientId,
      ),
    );
    const patients = await db.patients
      .where('tenantId')
      .equals('meridian')
      .filter((row) => !usedPatients.has(row.id))
      .limit(2)
      .toArray();
    const beds = await db.beds
      .where('facilityId')
      .equals(facility)
      .filter((row) => row.status === 'Available')
      .limit(3)
      .toArray();
    async function admit(patientId: string, bedId: string) {
      const { id } = (await post('admissions', { patientId }, admissions, facility)) as {
        id: string;
      };
      await post(
        'admissions/allocate',
        { admissionId: id, bedId, version: '1' },
        admissions,
        facility,
      );
      return id;
    }
    const first = await admit(patients[0].id, beds[0].id);
    const second = await admit(patients[1].id, beds[1].id);
    const options = await worklist();
    expect(options.admissions).toContainEqual(
      expect.objectContaining({ admissionId: first, version: 2 }),
    );
    const request = (admissionId: string, changes = {}, at = facility) =>
      post(
        'patient-transport/trips',
        {
          admissionId,
          admissionVersion: '2',
          kind: 'Ambulance transfer',
          destination: 'External facility',
          ...changes,
        },
        dispatch,
        at,
      );
    await expect(request(first, {}, branch)).rejects.toMatchObject({ status: 404 });
    await expect(request(first, { admissionVersion: '1' })).rejects.toMatchObject({ status: 409 });
    await expect(request(first, { destination: 'Diagnostics' })).rejects.toMatchObject({
      status: 422,
    });
    const requests = await Promise.allSettled([request(first), request(first)]);
    expect(requests.map((result) => result.status).sort()).toEqual(['fulfilled', 'rejected']);
    const { id: tripId } = requests.find((result) => result.status === 'fulfilled')!.value as {
      id: string;
    };
    const { id: secondTrip } = (await request(second)) as { id: string };
    const update = (id: string, version: string, action: string, unitId = '', at = facility) =>
      patch(
        'patient-transport/trips/status',
        { tripId: id, version, action, unitId },
        dispatch,
        at,
      );
    const vehicle = 'mer-central-ambulance-1';
    await expect(update(tripId, '1', 'pickup')).rejects.toMatchObject({ status: 409 });
    await expect(update(tripId, '1', 'dispatch', 'mer-north-ambulance-1')).rejects.toMatchObject({
      status: 422,
    });
    await expect(update(tripId, '1', 'dispatch', 'mer-central-porter-1')).rejects.toMatchObject({
      status: 422,
    });
    await update(tripId, '1', 'dispatch', vehicle);
    await expect(update(secondTrip, '1', 'dispatch', vehicle)).rejects.toMatchObject({
      status: 409,
    });
    expect((await worklist()).units.find((unit) => unit.id === vehicle)?.available).toBe(false);
    expect((await worklist(branch)).trips.some((row) => row.id === tripId)).toBe(false);
    await expect(update(tripId, '2', 'pickup', '', branch)).rejects.toMatchObject({ status: 404 });
    await update(tripId, '2', 'pickup');
    await expect(update(tripId, '3', 'cancel')).rejects.toMatchObject({ status: 409 });
    const discharge = () =>
      post('admissions/discharge', { admissionId: first, version: '2' }, admissions, facility);
    await expect(discharge()).rejects.toMatchObject({
      status: 409,
      message: expect.stringContaining('active transport'),
    });
    await update(tripId, '3', 'complete');
    await discharge();
    expect((await worklist()).units.find((unit) => unit.id === vehicle)?.available).toBe(true);

    await update(secondTrip, '1', 'dispatch', vehicle);
    await post(
      'admissions/allocate',
      { admissionId: second, bedId: beds[2].id, version: '2' },
      admissions,
      facility,
    );
    const queued = (await get('hospital-support', support, facility)) as SupportData;
    expect(queued.tasks).toContainEqual(
      expect.objectContaining({ bedId: beds[1].id, status: 'Queued' }),
    );
    expect((await worklist()).trips).toContainEqual(
      expect.objectContaining({ id: secondTrip, pickupCurrent: false }),
    );
    await expect(update(secondTrip, '2', 'pickup')).rejects.toMatchObject({
      status: 409,
      message: expect.stringContaining('pickup changed'),
    });
    await update(secondTrip, '2', 'cancel');
    expect((await worklist()).units.find((unit) => unit.id === vehicle)?.available).toBe(true);

    await db.facilities.update(facility, { inpatient: false });
    try {
      await expect(worklist()).rejects.toMatchObject({ status: 403 });
      await expect(get('hospital-support', support, facility)).rejects.toMatchObject({
        status: 403,
      });
      await expect(request(second)).rejects.toMatchObject({ status: 403 });
    } finally {
      await db.facilities.update(facility, { inpatient: true });
    }
  }, 90_000);
});

describe('CRM and engagement', () => {
  const facility = 'mer-central';
  const branch = 'mer-north';
  const patientId = 'TC-MERIDIAN-01001';

  it('converts an assigned enquiry into a scoped appointment and recalculates on cancellation', async () => {
    const [crm, agent, marketing, reception, patient] = await Promise.all(
      ['crm', 'crmagent', 'marketing', 'reception', 'patient'].map(login),
    );
    const fields = { patientId, source: 'Referral', specialty: 'General Medicine' };
    const create = (changes = {}, actor = crm) =>
      post('crm/enquiries', { ...fields, ...changes }, actor, facility);
    await expect(create({}, agent)).rejects.toMatchObject({ status: 403 });
    await expect(create({ patientId: 'TC-CITYCARE-01001' })).rejects.toMatchObject({ status: 404 });
    await expect(get('crm/patients?q=an', agent, facility)).rejects.toMatchObject({ status: 403 });
    expect(await get('crm/patients?q=' + patientId, crm, facility)).toMatchObject([
      { id: patientId },
    ]);
    await expect(get('crm', marketing, facility)).rejects.toMatchObject({ status: 403 });
    const results = await Promise.allSettled([create(), create()]);
    expect(results.map((row) => row.status).sort()).toEqual(['fulfilled', 'rejected']);
    const { id: enquiryId } = results.find((row) => row.status === 'fulfilled')!.value as {
      id: string;
    };
    const list = async (actor = agent, at = facility) => (await get('crm', actor, at)) as CrmData;
    const update = (
      version: string,
      action: string,
      extra: Record<string, string> = {},
      actor = agent,
      at = facility,
    ) => patch('crm/enquiries/status', { enquiryId, version, action, ...extra }, actor, at);
    expect((await list()).enquiries).toEqual([]);
    await expect(update('1', 'contact', { outcome: 'Reached' })).rejects.toMatchObject({
      status: 404,
    });
    const day = shiftDay(dayInIndia(), 2);
    await expect(
      update('1', 'assign', { assignee: 'reception', followUpOn: day }, crm),
    ).rejects.toMatchObject({ status: 422 });
    await update('1', 'assign', { assignee: 'crmagent', followUpOn: day }, crm);
    expect((await list(agent, branch)).enquiries).toEqual([]);
    await expect(update('2', 'assign', { assignee: 'crm', followUpOn: day })).rejects.toMatchObject(
      { status: 403 },
    );
    await expect(update('2', 'contact', { outcome: 'Reached' }, crm)).rejects.toMatchObject({
      status: 403,
    });
    const booking = { day, time: '13:00', practitionerId: 'mer-central-DR-1' };
    await update('2', 'contact', { outcome: 'No answer' });
    await expect(update('3', 'book', booking)).rejects.toMatchObject({ status: 409 });
    await update('3', 'contact', { outcome: 'Reached' });
    await expect(update('3', 'close', { reason: 'Patient declined' })).rejects.toMatchObject({
      status: 409,
    });
    const path =
      'crm/availability?enquiryId=' +
      enquiryId +
      '&practitionerId=' +
      booking.practitionerId +
      '&day=' +
      day;
    await expect(get(path, agent, facility)).resolves.toContain('13:00');
    await expect(get(path, crm, facility)).rejects.toMatchObject({ status: 403 });
    await expect(
      update('4', 'book', { ...booking, practitionerId: 'mer-central-DR-2' }),
    ).rejects.toMatchObject({ status: 422 });
    await expect(update('4', 'book', booking)).resolves.toEqual({ id: enquiryId });
    const converted = (await list()).enquiries[0];
    expect(converted).toMatchObject({
      status: 'Booked',
      booking: { day, time: '13:00', status: 'Booked' },
    });
    expect(converted.booking).not.toHaveProperty('pass');
    const appointmentId = converted.booking!.id;
    expect(await db.appointments.get(appointmentId)).toMatchObject({
      patientId,
      facilityId: facility,
    });
    expect(((await get('portal', patient, facility)) as PatientPortal).appointments).toContainEqual(
      expect.objectContaining({ appointment: expect.objectContaining({ id: appointmentId }) }),
    );
    const conversions = async () =>
      ((await get('marketing', marketing, facility)) as MarketingData).conversions;
    expect(await conversions()).toContainEqual({ source: 'Referral', enquiries: 1, bookings: 1 });
    await patch('appointments/cancel', { appointmentId, version: '0' }, reception, facility);
    expect((await list()).enquiries[0]).toMatchObject({
      status: 'Contacted',
      booking: { status: 'Cancelled' },
    });
    expect(await conversions()).toContainEqual({ source: 'Referral', enquiries: 1, bookings: 0 });
    await expect(create()).rejects.toMatchObject({ status: 409 });
    await update('5', 'close', { reason: 'Patient declined' });
    expect((await list()).enquiries[0].status).toBe('Closed');
  }, 90_000);

  it('requires current patient opt-in and isolates campaign data and entitlement', async () => {
    const [marketing, patient, admin, crm] = await Promise.all(
      ['marketing', 'patient', 'platform', 'crm'].map(login),
    );
    const read = async (at = facility) => (await get('marketing', marketing, at)) as MarketingData;
    const prefs = async () =>
      (await get('portal/contact-preferences', patient, facility)) as ContactPreferences;
    const preference = (version: string, email: string, actor = patient) =>
      patch('portal/contact-preferences', { version, email, sms: 'false' }, actor, facility);
    expect(await prefs()).toEqual({ email: false, sms: false, version: 0 });
    await expect(preference('0', 'true', marketing)).rejects.toMatchObject({ status: 403 });
    await expect(get('marketing', crm, facility)).rejects.toMatchObject({ status: 403 });
    const { id: campaignId } = (await post(
      'marketing/campaigns',
      { template: 'Health education', channel: 'Email' },
      marketing,
      facility,
    )) as { id: string };
    const change = (version = '1', action = 'simulate', at = facility) =>
      patch('marketing/campaigns/status', { campaignId, version, action }, marketing, at);
    expect((await read()).audience).toEqual({ Email: 0, SMS: 0 });
    await expect(change()).rejects.toMatchObject({ status: 409 });
    await preference('0', 'true');
    expect((await read()).audience).toEqual({ Email: 1, SMS: 0 });
    expect((await read(branch)).audience).toEqual({ Email: 0, SMS: 0 });
    expect(JSON.stringify(await read())).not.toContain(patientId);
    await expect(change('1', 'simulate', branch)).rejects.toMatchObject({ status: 404 });
    await expect(preference('0', 'false')).rejects.toMatchObject({ status: 409 });
    await preference('1', 'false');
    await expect(change()).rejects.toMatchObject({ status: 409 });
    await preference('2', 'true');
    const runs = await Promise.allSettled([change(), change()]);
    expect(runs.map((row) => row.status).sort()).toEqual(['fulfilled', 'rejected']);
    const data = await read();
    expect(data.campaigns).toContainEqual(
      expect.objectContaining({ id: campaignId, status: 'Simulated', simulatedCount: 1 }),
    );
    expect((await read(branch)).campaigns).toEqual([]);

    const site = (await db.facilities.get(facility))!;
    await patch(
      'platform/engagement',
      { facilityId: facility, version: String(site.configurationVersion), engagement: 'false' },
      admin,
    );
    try {
      await expect(read()).rejects.toMatchObject({ status: 403 });
      await expect(get('crm', crm, facility)).rejects.toMatchObject({ status: 403 });
      await expect(change('2')).rejects.toMatchObject({ status: 403 });
      await preference('3', 'false');
      expect(await prefs()).toMatchObject({ email: false });
    } finally {
      const current = (await db.facilities.get(facility))!;
      await patch(
        'platform/engagement',
        { facilityId: facility, version: String(current.configurationVersion), engagement: 'true' },
        admin,
      );
    }
    expect((await read()).campaigns[0].simulatedCount).toBe(1);
    expect((await read()).audience.Email).toBe(0);
  }, 90_000);
});

describe('enterprise intelligence', () => {
  const facility = 'mer-central';
  const branch = 'mer-north';

  it('aggregates a bounded report window with verified facility and tenant relationships', async () => {
    const [analyst, receptionist] = await Promise.all(['analyst', 'reception'].map(login));
    const day = shiftDay(dayInIndia(), -70);
    const previous = shiftDay(day, -1);
    const original = {
      facilityId: facility,
      patientId: 'TC-MERIDIAN-01001',
      practitionerId: 'mer-central-DR-1',
      time: '09:00',
      channel: 'Scheduled' as const,
    };
    await db.appointments.bulkAdd([
      { ...original, id: 'analytics-completed', day, status: 'Completed' },
      { ...original, id: 'analytics-cancelled', day, status: 'Cancelled' },
      { ...original, id: 'analytics-walkin', day: previous, channel: 'Walk-in', status: 'Booked' },
      {
        ...original,
        id: 'analytics-foreign-patient',
        day,
        patientId: 'TC-CITYCARE-01001',
        status: 'Booked',
      },
      {
        ...original,
        id: 'analytics-branch',
        day,
        facilityId: branch,
        practitionerId: 'mer-north-DR-1',
        status: 'Booked',
      },
    ]);
    await db.tickets.add({
      id: 'analytics-queue',
      facilityId: facility,
      appointmentId: 'analytics-completed',
      number: 1,
      arrivedAt: 120000,
      calledAt: 420000,
      lastCalledAt: 540000,
      status: 'Completed',
    });
    const line = { description: 'Synthetic consultation', unitMinor: 12000, quantity: 1 };
    await db.invoices.bulkAdd([
      {
        id: 'analytics-invoice',
        facilityId: facility,
        encounterId: 'analytics-encounter',
        patientId: original.patientId,
        day,
        lines: [line],
      },
      {
        id: 'analytics-foreign-invoice',
        facilityId: branch,
        encounterId: 'analytics-branch-encounter',
        patientId: original.patientId,
        day,
        lines: [line],
      },
    ]);
    await db.payments.bulkAdd([
      { id: 'analytics-payment', invoiceId: 'analytics-invoice', day, amountMinor: 12000 },
      {
        id: 'analytics-other-payment',
        invoiceId: 'analytics-foreign-invoice',
        day,
        amountMinor: 12000,
      },
    ]);
    await db.refundDecisions.add({
      movementId: 'analytics-refund',
      invoiceId: 'analytics-invoice',
      facilityId: facility,
      outcome: 'Record local refund',
      amountMinor: 1500,
      day,
      decidedAt: 1,
      actor: 'finance',
    });
    const query = 'analytics?window=7&end=' + day;
    await expect(get(query, receptionist, facility)).rejects.toMatchObject({ status: 403 });
    await expect(get(query, analyst, 'city-main')).rejects.toMatchObject({ status: 403 });
    await expect(get('analytics?window=8', analyst, facility)).rejects.toMatchObject({
      status: 422,
    });
    await expect(
      get('analytics?end=' + shiftDay(dayInIndia(), 1), analyst, facility),
    ).rejects.toMatchObject({ status: 422 });
    const report = (await get(query, analyst, facility)) as AnalyticsReport;
    expect(report.days).toHaveLength(7);
    expect(report.days.at(-1)).toEqual({
      day,
      scheduled: 1,
      walkIn: 0,
      completed: 1,
      cancelled: 1,
      waitSamples: 1,
      waitMilliseconds: 300000,
      netMinor: 10500,
      postingCount: 2,
    });
    expect(report.days.at(-2)).toMatchObject({ day: previous, scheduled: 0, walkIn: 1 });
    expect(report.specialties).toContainEqual({
      specialty: 'General Medicine',
      scheduled: 1,
      walkIn: 1,
      completed: 1,
    });
    expect(JSON.stringify(report)).not.toContain(original.patientId);
    expect(((await get(query, analyst, branch)) as AnalyticsReport).days.at(-1)).toMatchObject({
      scheduled: 1,
      completed: 0,
      cancelled: 0,
      netMinor: 12000,
      waitSamples: 0,
    });
    expect(
      (
        (await get(
          'analytics?window=30&end=' + shiftDay(day, -2),
          analyst,
          facility,
        )) as AnalyticsReport
      ).days,
    ).toHaveLength(30);
  }, 90_000);

  it('requires a facility policy, limits generation and gives review to the assigned clinician', async () => {
    const [supervisor, clinician, analyst] = await Promise.all(
      ['automation', 'clinician', 'analyst'].map(login),
    );
    const view = async (actor = clinician, at = facility) =>
      (await get('automation', actor, at)) as AutomationData;
    const set = (version: string, enabled: string, dailyLimit = '1', actor = supervisor) =>
      patch('automation/policy', { version, enabled, dailyLimit }, actor, facility);
    const request = (encounterId: string, actor = clinician) =>
      post('automation/drafts', { encounterId }, actor, facility);
    const state = await view();
    const [first, another] = state.sources;
    expect(state.policy).toEqual({ enabled: false, version: 0, dailyLimit: 5 });
    expect(first).toBeDefined();
    expect(another).toBeDefined();
    await expect(view(analyst)).rejects.toMatchObject({ status: 403 });
    await expect(request(first.encounterId)).rejects.toMatchObject({ status: 403 });
    await expect(set('0', 'true', '1', clinician)).rejects.toMatchObject({ status: 403 });
    await expect(set('0', 'true', '2')).rejects.toMatchObject({ status: 422 });
    await set('0', 'true');
    await expect(set('0', 'false')).rejects.toMatchObject({ status: 409 });
    const source = await db.encounters.get(first.encounterId);
    const foreign = (await db.encounters
      .where('facilityId')
      .equals(facility)
      .filter((row) => row.signedAt !== undefined && row.practitionerId !== 'mer-central-DR-1')
      .first())!;
    await expect(request(foreign.id)).rejects.toMatchObject({ status: 403 });
    await expect(request(first.encounterId, supervisor)).rejects.toMatchObject({ status: 403 });
    const duplicate = await Promise.allSettled([
      request(first.encounterId),
      request(first.encounterId),
    ]);
    expect(duplicate.map((item) => item.status).sort()).toEqual(['fulfilled', 'rejected']);
    const { id: draftId } = duplicate.find((item) => item.status === 'fulfilled')!.value as {
      id: string;
    };
    await expect(request(another.encounterId)).rejects.toMatchObject({
      status: 409,
      message: expect.stringContaining('daily draft limit'),
    });
    const review = (id: string, version: string, action: string, extra = {}, actor = clinician) =>
      patch(
        'automation/drafts/status',
        { draftId: id, version, action, ...extra },
        actor,
        facility,
      );
    const redacted = await view(supervisor);
    expect(redacted.drafts).toEqual([]);
    expect(redacted.sources).toEqual([]);
    expect(redacted.activity).toContainEqual(
      expect.objectContaining({ id: draftId, status: 'Pending review' }),
    );
    expect(JSON.stringify(redacted)).not.toContain(first.encounterId);
    expect((await view(supervisor, branch)).activity).toEqual([]);
    await expect(review(draftId, '1', 'approve', {}, supervisor)).rejects.toMatchObject({
      status: 403,
    });
    await expect(review(draftId, '1', 'edit', { format: 'Foreign format' })).rejects.toMatchObject({
      status: 422,
    });
    await review(draftId, '1', 'reject');
    expect((await view()).drafts[0].status).toBe('Rejected');
    await set('1', 'true', '3');
    const { id: next } = (await request(first.encounterId)) as { id: string };
    await review(next, '1', 'edit', { format: 'Administrative handoff' });
    await expect(review(next, '1', 'approve')).rejects.toMatchObject({ status: 409 });
    await set('2', 'false', '3');
    await review(next, '2', 'approve');
    await expect(review(next, '3', 'reject')).rejects.toMatchObject({ status: 409 });
    expect((await view()).drafts).toContainEqual(
      expect.objectContaining({
        id: next,
        status: 'Approved',
        text: expect.stringContaining('Refer to the signed encounter'),
      }),
    );
    expect((await view(supervisor)).usage).toEqual({
      today: 2,
      pending: 0,
      rejected: 1,
      approved: 1,
    });
    expect(await db.encounters.get(first.encounterId)).toEqual(source);
  }, 90_000);
});

describe('synthetic patient documents', () => {
  const facility = 'mer-central';
  const patientId = 'TC-MERIDIAN-01001';

  it('accepts only the sample bytes, presents provenance and withdraws a recipient’s exact document version', async () => {
    const [patient, staff, recipient, otherRecipient] = await Promise.all(
      ['patient', 'clinician', 'partnercare', 'partnerlab'].map(login),
    );
    const documents = async () =>
      (await get('portal/documents', patient, facility)) as PatientDocuments;
    const { sample } = documentFixtures['synthetic-referral-v1'];
    const upload = (data = sample.data, format = sample.format, actor = patient) =>
      post('portal/documents', { data, format }, actor, facility);
    await expect(get('portal/documents', patient, 'mer-north')).rejects.toMatchObject({
      status: 403,
    });
    await expect(get('portal/documents', staff, facility)).rejects.toMatchObject({ status: 403 });
    await expect(upload(sample.data, 'PDF', staff)).rejects.toMatchObject({ status: 403 });
    await expect(upload(sample.data + 'A')).rejects.toMatchObject({ status: 422 });
    await expect(upload(sample.data, 'TXT')).rejects.toMatchObject({ status: 422 });
    expect((await documents()).samples).toContainEqual(sample);
    const attempted = await Promise.allSettled([upload(), upload()]);
    expect(attempted.map((result) => result.status).sort()).toEqual(['fulfilled', 'rejected']);
    const { id } = attempted.find((item) => item.status === 'fulfilled')!.value as { id: string };
    const record = (await documents()).documents.find((row) => row.id === id)!;
    expect(record).toMatchObject({
      title: 'Sample referral',
      origin: 'Patient upload',
      format: 'PDF',
      status: 'Available',
    });
    const preview = (version = '1', actor = patient) =>
      get('portal/documents/detail?documentId=' + id + '&version=' + version, actor, facility);
    await expect(preview('2')).rejects.toMatchObject({ status: 404 });
    await expect(preview('1', recipient)).rejects.toMatchObject({ status: 403 });
    expect(((await preview()) as DocumentDetail).file.data).toBe(sample.data);
    expect(await db.patientDocuments.get(id)).not.toHaveProperty('data');
    const textSample = documentFixtures['synthetic-visit-preparation-v1'].sample;
    const { id: txt } = (await upload(textSample.data, 'TXT')) as { id: string };
    expect(
      await get('portal/documents/detail?documentId=' + txt + '&version=1', patient, facility),
    ).toMatchObject({
      format: 'TXT',
      file: { filename: textSample.filename, data: textSample.data },
    });

    const { code } = (await post(
      'portal/matching-code',
      { connectorId: 'mer-referral-records' },
      patient,
      facility,
    )) as { code: string };
    const { id: requestId } = (await post(
      'record-requests',
      { code, purpose: 'Specialist review' },
      recipient,
    )) as { id: string };
    const retrieve = (actor = recipient) => post('record-requests/retrieve', { requestId }, actor);
    const decide = (recordKind: string) =>
      patch(
        'portal/sharing',
        { requestId, version: '1', action: 'grant', hours: '24', reportId: id, recordKind },
        patient,
        facility,
      );
    await expect(retrieve()).rejects.toMatchObject({ status: 403 });
    await expect(decide('Laboratory report')).rejects.toMatchObject({ status: 422 });
    await decide('Patient document');
    expect((await db.consentGrants.get(requestId))?.record).toEqual({
      kind: 'Patient document',
      id,
      version: 1,
    });
    const result = (await retrieve()) as { report: object };
    expect(result.report).toMatchObject({
      kind: 'Patient document',
      title: 'Sample referral',
      origin: 'Patient upload',
      format: 'PDF',
    });
    expect(result.report).not.toHaveProperty('file');
    expect(result.report).not.toHaveProperty('patientId');
    await expect(retrieve(otherRecipient)).rejects.toMatchObject({ status: 404 });
    const withdraw = (version: string) =>
      patch('portal/documents/withdraw', { documentId: id, version }, patient, facility);
    await expect(withdraw('2')).rejects.toMatchObject({ status: 409 });
    await withdraw('1');
    await expect(preview()).rejects.toMatchObject({ status: 404 });
    await expect(retrieve()).rejects.toMatchObject({
      status: 403,
      message: expect.stringContaining('Source mismatch'),
    });
    expect(await get('record-requests', recipient)).toContainEqual(
      expect.objectContaining({
        id: requestId,
        status: 'Unavailable',
        recordKind: 'Patient document',
      }),
    );
    expect(await db.exchangeAudit.where('requestId').equals(requestId).toArray()).toContainEqual(
      expect.objectContaining({ outcome: 'Source mismatch' }),
    );
    expect((await documents()).documents).toContainEqual(
      expect.objectContaining({ id, status: 'Withdrawn', version: 2 }),
    );
    const replacement = (await upload()) as { id: string };
    expect(replacement.id).not.toBe(id);
    await expect(retrieve()).rejects.toMatchObject({ status: 403 });
  }, 90_000);

  it('releases an assigned signed attendance note and restricts withdrawal to its clinical source', async () => {
    const [patient, clinician, reception] = await Promise.all(
      ['patient', 'clinician', 'reception'].map(login),
    );
    const day = shiftDay(dayInIndia(), -70);
    const appointmentId = 'document-contract-appointment';
    const encounterId = 'document-contract-encounter';
    const practitionerId = 'mer-central-DR-1';
    await db.appointments.add({
      id: appointmentId,
      facilityId: facility,
      patientId,
      practitionerId,
      day,
      time: '15:00',
      channel: 'Scheduled',
      status: 'In consultation',
    });
    await db.encounters.add({
      id: encounterId,
      facilityId: facility,
      appointmentId,
      patientId,
      practitionerId,
      startedAt: 1,
    });
    const release = (id = encounterId, actor = clinician) =>
      post('clinical/documents', { encounterId: id }, actor, facility);
    await expect(release(encounterId, reception)).rejects.toMatchObject({ status: 403 });
    await expect(release()).rejects.toMatchObject({ status: 409 });
    const other = (await db.encounters
      .where('facilityId')
      .equals(facility)
      .filter((row) => row.practitionerId !== practitionerId)
      .first())!;
    await expect(release(other.id)).rejects.toMatchObject({ status: 403 });
    await db.appointments.update(appointmentId, { status: 'Completed' });
    await db.encounters.update(encounterId, { signedAt: 2 });
    const { id } = (await release()) as { id: string };
    await expect(release()).rejects.toMatchObject({ status: 409 });
    const clinical = async () =>
      (await get(
        'clinical/documents?encounterId=' + encounterId,
        clinician,
        facility,
      )) as DocumentSummary[];
    expect(await clinical()).toContainEqual(
      expect.objectContaining({ id, origin: 'Facility release', status: 'Available' }),
    );
    const detail = () =>
      get(
        'portal/documents/detail?documentId=' + id + '&version=1',
        patient,
        facility,
      ) as Promise<DocumentDetail>;
    expect((await detail()).body).toContain('Visit completed on ' + day + ' at 15:00 IST.');
    const fields = { documentId: id, version: '1' };
    await expect(
      patch('portal/documents/withdraw', fields, patient, facility),
    ).rejects.toMatchObject({ status: 404 });
    await patch('clinical/documents/withdraw', fields, clinician, facility);
    await expect(detail()).rejects.toMatchObject({ status: 404 });
    expect(await clinical()).toContainEqual(expect.objectContaining({ id, status: 'Withdrawn' }));
    expect(await db.encounters.get(encounterId)).toMatchObject({ signedAt: 2, patientId });
  }, 90_000);
});
