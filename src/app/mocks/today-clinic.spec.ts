import '@angular/compiler';
import 'fake-indexeddb/auto';
import { HttpHeaders, HttpRequest } from '@angular/common/http';
import { expect, it, vi } from 'vitest';
import type { ClinicalDay } from '../domain/clinical-day';
import { healthMetrics, type HealthMeasurements } from '../domain/health-measurements';
import { dayInIndia, type Session } from '../domain/operations';
import type { PatientDocuments } from '../domain/patient-documents';
import type { PatientPortal } from '../domain/portal';
import { patientFacility } from './accounts';
import { demoAccountPassword } from './credentials';
import { db, initialize } from './database';
import { handle } from './rest';
import { seedTodayClinic, todayClinicPatients } from './today-clinic';

const login = (account: string) =>
  handle(
    new HttpRequest('POST', '/api/v1/session', { account, password: demoAccountPassword }),
  ) as Promise<Session>;

function get<T>(path: string, session: Session, facility = patientFacility) {
  const headers = new HttpHeaders({
    Authorization: 'Bearer ' + session.token,
    'X-Facility-Id': facility,
  });
  return handle(new HttpRequest('GET', '/api/v1/' + path, { headers })) as Promise<T>;
}

it('seeds ten complete, private patient records linked to the clinician’s current queue', async () => {
  vi.stubGlobal('location', { origin: 'http://127.0.0.1:4317' });
  try {
    await initialize();
    const day = dayInIndia();
    const clinician = await login('clinician');
    const clinic = await get<ClinicalDay>('clinical/day', clinician);
    const cohort = clinic.queue.filter((row) => row.patient.id.startsWith('TC-MERIDIAN-090'));
    expect(cohort).toHaveLength(10);
    expect(new Set(cohort.map((row) => row.ticket?.number)).size).toBe(10);
    for (const row of cohort) {
      expect(row.appointment).toMatchObject({ day, status: 'Checked in' });
      expect(clinic.briefs[row.appointment.id].vitals).toMatchObject({
        temperature: expect.any(Number),
        pulse: expect.any(Number),
        systolic: expect.any(Number),
        diastolic: expect.any(Number),
        oxygen: expect.any(Number),
        weight: expect.any(Number),
      });
    }

    const sessions = await Promise.all(todayClinicPatients.map(({ account }) => login(account)));
    expect(new Set(sessions.map(({ patientId }) => patientId)).size).toBe(10);
    await Promise.all(
      sessions.map(async (session, index) => {
        const sample = todayClinicPatients[index];
        const [portal, trend, documents] = await Promise.all([
          get<PatientPortal>('portal', session),
          get<HealthMeasurements>('portal/measurements', session),
          get<PatientDocuments>('portal/documents', session),
        ]);
        expect(portal.patient).toMatchObject({ id: sample.id, name: sample.name });
        expect(portal.profile).toMatchObject({
          patientId: sample.id,
          email: sample.account + '@meridian.example',
        });
        expect(portal.appointments).toHaveLength(3);
        expect(portal.appointments).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              appointment: expect.objectContaining({ day, patientId: sample.id }),
              ticket: expect.objectContaining({ status: 'Waiting' }),
            }),
          ]),
        );
        expect(
          trend.readings
            .filter((reading) => reading.day === day)
            .map((reading) => reading.metric)
            .sort(),
        ).toEqual(healthMetrics.map(({ id }) => id).sort());
        expect(portal.records).toHaveLength(1);
        expect(portal.imagingReports).toHaveLength(1);
        expect(portal.medications).toHaveLength(1);
        expect(portal.followUps).toHaveLength(1);
        expect(portal.invoices).toHaveLength(2);
        expect(portal.invoices.some((invoice) => invoice.payments.length === 1)).toBe(true);
        expect(documents.documents).toEqual([
          expect.objectContaining({ origin: 'Facility release' }),
        ]);
      }),
    );
    await expect(get('clinical/day', sessions[0])).rejects.toMatchObject({ status: 403 });
    await expect(get('portal/measurements', sessions[0], 'mer-north')).rejects.toMatchObject({
      status: 403,
    });
    await expect(
      get('portal/documents/detail?documentId=MER-TODAY-02-SUMMARY&version=1', sessions[0]),
    ).rejects.toMatchObject({ status: 404 });

    await db.transaction('rw', db.tables, (transaction) =>
      seedTodayClinic(transaction, patientFacility, Date.now() + 86_400_000),
    );
    const saved = await db.appointments.filter((row) => row.id.startsWith('MER-TODAY-')).toArray();
    expect(saved).toHaveLength(30);
    expect(saved.filter((row) => row.day === day)).toHaveLength(10);
  } finally {
    vi.unstubAllGlobals();
  }
}, 120_000);
