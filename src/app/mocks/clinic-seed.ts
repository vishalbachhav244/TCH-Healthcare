import type { FollowUpRequest } from '../domain/continuity';
import type { VisitBrief } from '../domain/clinical-day';
import type { HealthHistoryRecord, HealthHistoryOption } from '../domain/health-history';
import { shiftDay, type Appointment, type Encounter, type Ticket } from '../domain/operations';
import type { OutpatientChart } from '../domain/outpatient-chart';
import { patientFacility } from './accounts';
import { createPatient } from './seed';

const doctor = patientFacility + '-DR-1';
const nurse = 'Sr. Latha Joseph';

interface Case {
  patient: number;
  waited: number;
  history: HealthHistoryOption['code'][];
  intake: Omit<VisitBrief, 'appointmentId' | 'takenBy' | 'takenAt'>;
  past: { daysAgo: number; concern: string; assessment: string; plan: string }[];
  /** Systolic, diastolic, pulse and weight at each past visit, oldest first. */
  earlier: [number, number, number, number][];
}

const cases: Case[] = [
  {
    patient: 311,
    waited: 34,
    history: ['penicillin'],
    intake: {
      reason: 'Fever and sore throat',
      since: '3 days',
      symptoms: ['Fever', 'Sore throat', 'Body ache', 'Poor appetite'],
      nurseNote: 'Took paracetamol at 07:30. Drinking fluids. No breathing difficulty.',
      reportedMedicines: ['Paracetamol 500 mg when needed'],
      vitals: {
        temperature: 38.4,
        pulse: 104,
        systolic: 118,
        diastolic: 76,
        oxygen: 97,
        weight: 61,
      },
    },
    past: [
      {
        daysAgo: 210,
        concern: 'Seasonal cough',
        assessment: 'Upper airway irritation, chest clear.',
        plan: 'Steam inhalation and fluids.',
      },
    ],
    earlier: [[116, 74, 82, 60]],
  },
  {
    patient: 322,
    waited: 26,
    history: ['hypertension'],
    intake: {
      reason: 'Blood pressure review',
      since: 'Routine, 3 months',
      symptoms: ['Morning headache', 'Occasional dizziness'],
      nurseNote: 'Missed medicine on two days last week. Home readings brought on paper.',
      reportedMedicines: ['Amlodipine 5 mg once daily'],
      vitals: {
        temperature: 36.7,
        pulse: 82,
        systolic: 154,
        diastolic: 96,
        oxygen: 98,
        weight: 78,
      },
    },
    past: [
      {
        daysAgo: 188,
        concern: 'Raised readings at a health camp',
        assessment: 'Blood pressure above target on two readings.',
        plan: 'Reduce salt, walk daily, record readings at home.',
      },
      {
        daysAgo: 76,
        concern: 'Blood pressure review',
        assessment: 'Improving, not yet at target.',
        plan: 'Continue medicine. Review in three months.',
      },
    ],
    earlier: [
      [162, 100, 88, 81],
      [144, 90, 80, 79],
    ],
  },
  {
    patient: 333,
    waited: 19,
    history: ['type-2-diabetes', 'hypertension'],
    intake: {
      reason: 'Diabetes follow-up',
      since: 'Routine, 3 months',
      symptoms: ['Tiredness', 'Tingling in feet at night'],
      nurseNote: 'Fasting today. Foot check requested by patient.',
      reportedMedicines: ['Metformin 500 mg twice daily', 'Telmisartan 40 mg once daily'],
      vitals: {
        temperature: 36.5,
        pulse: 76,
        systolic: 136,
        diastolic: 84,
        oxygen: 98,
        weight: 83,
      },
    },
    past: [
      {
        daysAgo: 275,
        concern: 'Diabetes follow-up',
        assessment: 'Sugar control fair.',
        plan: 'Diet advice and repeat tests.',
      },
      {
        daysAgo: 74,
        concern: 'Diabetes follow-up',
        assessment: 'Better control, weight reducing.',
        plan: 'Continue medicines. Eye check due.',
      },
    ],
    earlier: [
      [142, 88, 80, 88],
      [138, 86, 78, 85],
    ],
  },
  {
    patient: 344,
    waited: 11,
    history: ['asthma', 'latex'],
    intake: {
      reason: 'Wheezing at night',
      since: '5 days',
      symptoms: ['Wheeze', 'Night cough', 'Chest tightness'],
      nurseNote: 'Using reliever inhaler three times a day. Speaking in full sentences.',
      reportedMedicines: ['Salbutamol inhaler when needed'],
      vitals: {
        temperature: 36.9,
        pulse: 96,
        systolic: 122,
        diastolic: 78,
        oxygen: 94,
        weight: 56,
      },
    },
    past: [
      {
        daysAgo: 140,
        concern: 'Asthma review',
        assessment: 'Well controlled.',
        plan: 'Reliever as needed. Avoid dust exposure.',
      },
    ],
    earlier: [[118, 76, 78, 55]],
  },
  {
    patient: 355,
    waited: 4,
    history: [],
    intake: {
      reason: 'Lower back pain',
      since: '2 weeks',
      symptoms: ['Pain on bending', 'Morning stiffness'],
      nurseNote: 'Desk job. No fall or injury reported. Walking normally.',
      reportedMedicines: [],
      vitals: {
        temperature: 36.6,
        pulse: 74,
        systolic: 124,
        diastolic: 80,
        oxygen: 99,
        weight: 72,
      },
    },
    past: [],
    earlier: [],
  },
];

const demoIntake: Case['intake'] = {
  reason: 'Review of home sugar readings',
  since: '2 weeks',
  symptoms: ['Thirst', 'Dry eyes'],
  nurseNote: 'Brought home glucose readings. Eye drops help in the evening.',
  reportedMedicines: ['Lubricating eye drops'],
  vitals: { temperature: 36.6, pulse: 72, systolic: 118, diastolic: 76, oxygen: 98, weight: 66 },
};

/** Patients waiting for the demo clinician today, with their intake and earlier visits. */
export function clinicDay(day: string, now: number) {
  const appointments: Appointment[] = [];
  const tickets: Ticket[] = [];
  const encounters: Encounter[] = [];
  const healthHistory: HealthHistoryRecord[] = [];
  const charts: OutpatientChart[] = [];
  const briefs: VisitBrief[] = [];
  const followUps: FollowUpRequest[] = [];
  const brief = (appointmentId: string, intake: Case['intake'], minutes: number) =>
    briefs.push({ ...intake, appointmentId, takenBy: nurse, takenAt: now - minutes * 60_000 });
  // The first appointment of the day belongs to the demo patient, who checks in with a pass.
  brief(patientFacility + '-A-0-1', demoIntake, 2);
  cases.forEach((entry, index) => {
    const patientId = createPatient('meridian', entry.patient).id;
    const id = `${patientFacility}-CLINIC-${index + 1}`;
    const base = { facilityId: patientFacility, patientId, practitionerId: doctor };
    appointments.push({
      ...base,
      id,
      day,
      time: `11:${String(index * 10).padStart(2, '0')}`,
      channel: index % 2 ? 'Walk-in' : 'Scheduled',
      status: 'Checked in',
    });
    tickets.push({
      id: id + '-Q',
      facilityId: patientFacility,
      appointmentId: id,
      number: 201 + index,
      arrivedAt: now - entry.waited * 60_000,
      status: 'Waiting',
    });
    brief(id, entry.intake, Math.max(1, entry.waited - 3));
    entry.past.forEach((visit, i) => {
      const on = shiftDay(day, -visit.daysAgo);
      const at = Date.parse(on + 'T10:00:00+05:30');
      const visitId = `${id}-P${i + 1}`;
      appointments.push({
        ...base,
        id: visitId,
        day: on,
        time: '10:00',
        channel: 'Scheduled',
        status: 'Completed',
      });
      encounters.push({
        ...base,
        id: visitId + '-E',
        appointmentId: visitId,
        startedAt: at,
        signedAt: at + 900_000,
        observation: 'History reviewed and findings documented.',
      });
      const [systolic, diastolic, pulse] = entry.earlier[i];
      charts.push({
        encounterId: visitId + '-E',
        facilityId: patientFacility,
        version: 1,
        savedAt: at + 600_000,
        notes: { chiefConcern: visit.concern, assessment: visit.assessment, plan: visit.plan },
        vitals: { systolic, diastolic, pulse, temperature: 36.6 },
      });
      if (i === entry.past.length - 1 && index > 0 && index < 4)
        followUps.push({
          id: visitId + '-F',
          facilityId: patientFacility,
          patientId,
          encounterId: visitId + '-E',
          practitionerId: doctor,
          // One is already past its window so the list shows what overdue looks like.
          startsOn: shiftDay(day, index === 3 ? -20 : -2),
          endsOn: shiftDay(day, index === 3 ? -6 : 12),
          purpose: index === 2 ? 'Review test results' : 'Review progress',
          createdAt: at,
          version: 1,
        });
      if (i === 0)
        entry.history.forEach((code) =>
          healthHistory.push({
            id: `${visitId}-${code}`,
            facilityId: patientFacility,
            patientId,
            encounterId: visitId + '-E',
            code,
            recordedAt: at,
          }),
        );
    });
  });
  [3, 2, 4, 1, 3].forEach((count, i) => {
    for (let n = 0; n < count; n++)
      appointments.push({
        id: `${patientFacility}-CLINIC-N${i + 2}-${n + 1}`,
        facilityId: patientFacility,
        patientId: createPatient('meridian', cases[(i + n) % cases.length].patient).id,
        practitionerId: doctor,
        day: shiftDay(day, i + 2),
        time: `16:${String(n * 15).padStart(2, '0')}`,
        channel: 'Scheduled',
        status: 'Booked',
      });
  });
  return { appointments, tickets, encounters, healthHistory, charts, briefs, followUps };
}
