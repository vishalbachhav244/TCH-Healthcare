import type { VisitBrief } from '../domain/clinical-day';
import type { HealthHistoryOption, HealthHistoryRecord } from '../domain/health-history';
import { shiftDay, type Appointment, type Encounter, type Ticket } from '../domain/operations';
import type { OutpatientChart } from '../domain/outpatient-chart';
import type { Prescription } from '../domain/pharmacy';
import { examplePatientId, patientFacility } from './accounts';

const doctor = patientFacility + '-DR-1';
const nurse = 'Sr. Latha Joseph';

interface Profile {
  history: HealthHistoryOption['code'][];
  medicines: string[];
  reason: string;
  since: string;
  symptoms: string[];
  nurseNote: string;
  assessment: string;
  plan: string;
  /** Temperature, pulse, systolic, diastolic, oxygen. */
  vitals: [number, number, number, number, number];
}

const profiles: Profile[] = [
  {
    history: [],
    medicines: ['Paracetamol 500 mg when needed'],
    reason: 'Fever and body ache',
    since: '2 days',
    symptoms: ['Fever', 'Body ache', 'Headache'],
    nurseNote: 'Eating less than usual. No breathing difficulty.',
    assessment: 'Likely viral fever. Chest clear.',
    plan: 'Fluids and rest. Return if fever lasts beyond three days.',
    vitals: [38.1, 98, 116, 74, 98],
  },
  {
    history: ['hypertension'],
    medicines: ['Amlodipine 5 mg once daily'],
    reason: 'Blood pressure review',
    since: 'Routine, 3 months',
    symptoms: ['Morning headache'],
    nurseNote: 'Home readings brought on paper.',
    assessment: 'Blood pressure improving, slightly above target.',
    plan: 'Continue medicine. Less salt. Review in one month.',
    vitals: [36.6, 80, 142, 90, 98],
  },
  {
    history: ['type-2-diabetes'],
    medicines: ['Metformin 500 mg twice daily'],
    reason: 'Diabetes follow-up',
    since: 'Routine, 3 months',
    symptoms: ['Tiredness', 'Thirst'],
    nurseNote: 'Fasting sample given before the visit.',
    assessment: 'Sugar control fair.',
    plan: 'Continue medicine. Diet advice. Repeat tests in three months.',
    vitals: [36.5, 76, 132, 82, 98],
  },
  {
    history: ['asthma'],
    medicines: ['Salbutamol inhaler when needed'],
    reason: 'Cough and wheeze',
    since: '4 days',
    symptoms: ['Cough', 'Wheeze'],
    nurseNote: 'Reliever used twice today. Speaking in full sentences.',
    assessment: 'Mild asthma flare, likely after a cold.',
    plan: 'Reliever as needed. Return if breathing worsens.',
    vitals: [36.9, 90, 120, 78, 95],
  },
  {
    history: ['penicillin'],
    medicines: [],
    reason: 'Sore throat',
    since: '3 days',
    symptoms: ['Sore throat', 'Pain on swallowing'],
    nurseNote: 'Reports a penicillin allergy.',
    assessment: 'Throat red, no pus. Likely viral.',
    plan: 'Warm gargles and fluids. Review if not better.',
    vitals: [37.4, 84, 118, 76, 98],
  },
  {
    history: [],
    medicines: [],
    reason: 'Lower back pain',
    since: '10 days',
    symptoms: ['Pain on bending', 'Stiffness'],
    nurseNote: 'No fall reported. Walking normally.',
    assessment: 'Muscle strain. No warning signs.',
    plan: 'Stay active, stretching, review in two weeks.',
    vitals: [36.6, 72, 122, 78, 99],
  },
  {
    history: ['appendectomy'],
    medicines: ['Antacid after meals'],
    reason: 'Stomach discomfort',
    since: '1 week',
    symptoms: ['Burning', 'Bloating'],
    nurseNote: 'Worse after spicy food. No weight loss reported.',
    assessment: 'Likely acidity.',
    plan: 'Smaller meals, avoid late dinners, review if it continues.',
    vitals: [36.7, 78, 124, 80, 99],
  },
  {
    history: ['latex'],
    medicines: ['Cetirizine 10 mg at night'],
    reason: 'Itchy rash',
    since: '5 days',
    symptoms: ['Itching', 'Redness'],
    nurseNote: 'Rash on both forearms. New detergent this month.',
    assessment: 'Likely contact irritation.',
    plan: 'Avoid the new detergent. Moisturiser. Review if spreading.',
    vitals: [36.5, 74, 116, 74, 99],
  },
];

const profileOf = (patientId: string) =>
  profiles[(Number(patientId.slice(-5)) || 0) % profiles.length];

const reading = (
  [temperature, pulse, systolic, diastolic, oxygen]: Profile['vitals'],
  n: number,
) => ({
  temperature: Math.round((temperature + ((n % 3) - 1) * 0.1) * 10) / 10,
  pulse: pulse + (n % 5) - 2,
  systolic: systolic + (n % 7) - 3,
  diastolic: diastolic + (n % 5) - 2,
  oxygen,
  weight: 52 + (n % 35),
});

/**
 * Detail for the clinician's last fifteen days and bookings for the next fifteen.
 * `existing` are the clinician's appointments and encounters already seeded.
 */
export function clinicHistory(
  today: string,
  existing: { appointments: Appointment[]; encounters: Encounter[] },
  patientIds: string[],
) {
  const appointments: Appointment[] = [];
  const encounters: Encounter[] = [];
  const tickets: Ticket[] = [];
  const charts: OutpatientChart[] = [];
  const briefs: VisitBrief[] = [];
  const healthHistory: HealthHistoryRecord[] = [];
  const prescriptions: Prescription[] = [];
  const at = (day: string, time: string) => Date.parse(`${day}T${time}:00+05:30`);

  const visit = (id: string, patientId: string, day: string, time: string) => {
    const started = at(day, time);
    appointments.push({
      id,
      facilityId: patientFacility,
      patientId,
      practitionerId: doctor,
      day,
      time,
      channel: 'Scheduled',
      status: 'Completed',
      reason: profileOf(patientId).reason,
    });
    const encounter: Encounter = {
      id: id + '-E',
      facilityId: patientFacility,
      appointmentId: id,
      patientId,
      practitionerId: doctor,
      startedAt: started,
      signedAt: started + 600_000,
      observation: 'History reviewed and findings documented.',
    };
    encounters.push(encounter);
    return encounter;
  };
  const write = (encounter: Encounter, n: number, time: string, day: string) => {
    const profile = profileOf(encounter.patientId);
    const vitals = reading(profile.vitals, n);
    charts.push({
      encounterId: encounter.id,
      facilityId: patientFacility,
      version: 1,
      savedAt: encounter.startedAt + 300_000,
      notes: {
        chiefConcern: `${profile.reason}, ${profile.since}`,
        assessment: profile.assessment,
        plan: profile.plan,
      },
      vitals: {
        temperature: vitals.temperature,
        pulse: vitals.pulse,
        systolic: vitals.systolic,
        diastolic: vitals.diastolic,
      },
    });
    briefs.push({
      appointmentId: encounter.appointmentId,
      reason: profile.reason,
      since: profile.since,
      symptoms: profile.symptoms,
      nurseNote: profile.nurseNote,
      reportedMedicines: profile.medicines,
      vitals,
      takenBy: nurse,
      takenAt: at(day, time) - 300_000,
    });
  };

  const eligible = patientIds.filter((id) => id !== examplePatientId);
  // The two oldest days of the window are not in the facility-wide seed.
  [14, 15].forEach((ago) => {
    for (let n = 0; n < 6; n++) {
      const id = `${patientFacility}-PAST${ago}-${n + 1}`;
      const patientId = eligible[(ago * 6 + n) % eligible.length];
      const day = shiftDay(today, -ago);
      const time = `${String(9 + Math.floor(n / 4)).padStart(2, '0')}:${String((n % 4) * 15).padStart(2, '0')}`;
      const encounter = visit(id, patientId, day, time);
      tickets.push({
        id: id + '-Q',
        facilityId: patientFacility,
        appointmentId: id,
        number: n + 1,
        arrivedAt: at(day, time) - 600_000,
        calledAt: at(day, time),
        status: 'Completed',
      });
      write(encounter, n + ago, time, day);
    }
  });

  const appointmentById = new Map(existing.appointments.map((row) => [row.id, row]));
  const from = shiftDay(today, -15);
  const recent = existing.encounters
    .flatMap((encounter) => {
      const row = appointmentById.get(encounter.appointmentId);
      return row &&
        row.status === 'Completed' &&
        row.day >= from &&
        row.day < today &&
        row.patientId !== examplePatientId &&
        !row.id.includes('-CLINIC-')
        ? [{ encounter, row }]
        : [];
    })
    .sort((a, b) => a.row.id.localeCompare(b.row.id));
  recent.forEach(({ encounter, row }, n) => write(encounter, n, row.time, row.day));

  // Earlier visits give each of those patients a history to read.
  const seen = [
    ...new Set([
      ...recent.map((item) => item.row.patientId),
      ...encounters.map((e) => e.patientId),
    ]),
  ];
  seen.forEach((patientId, index) => {
    const visits = index % 3 === 0 ? [74, 38] : [45];
    visits.forEach((ago, i) => {
      const day = shiftDay(today, -(ago - (index % 11)));
      const id = `${patientFacility}-HIST-${index + 1}-${i + 1}`;
      const encounter = visit(id, patientId, day, '10:00');
      write(encounter, index + i * 4, '10:00', day);
      if (i === 0)
        profileOf(patientId).history.forEach((code) =>
          healthHistory.push({
            id: `${id}-${code}`,
            facilityId: patientFacility,
            patientId,
            encounterId: encounter.id,
            code,
            recordedAt: encounter.startedAt,
          }),
        );
    });
  });

  // A couple of prescriptions from yesterday still wait for a signature.
  recent
    .filter((item) => item.row.day === shiftDay(today, -1))
    .slice(0, 2)
    .forEach(({ encounter }, i) =>
      prescriptions.push({
        id: `${encounter.id}-RXD`,
        facilityId: patientFacility,
        encounterId: encounter.id,
        patientId: encounter.patientId,
        practitionerId: doctor,
        productId: i ? 'saline' : 'hydration',
        quantity: i ? 1 : 6,
        status: 'Draft',
        createdAt: encounter.startedAt,
      }),
    );

  // Bookings for the next fifteen days, afternoons only, Sundays off.
  for (let ahead = 1; ahead <= 15; ahead++) {
    const day = shiftDay(today, ahead);
    if (new Date(day + 'T00:00:00Z').getUTCDay() === 0) continue;
    const count = 3 + (ahead % 4);
    for (let n = 0; n < count; n++) {
      const patientId = seen[(ahead * 7 + n) % seen.length];
      appointments.push({
        id: `${patientFacility}-NEXT${ahead}-${n + 1}`,
        facilityId: patientFacility,
        patientId,
        practitionerId: doctor,
        day,
        time: ['15:30', '15:45', '16:00', '16:15', '16:30', '16:45'][n],
        channel: 'Scheduled',
        status: 'Booked',
        reason: profileOf(patientId).reason,
      });
    }
  }
  return { appointments, encounters, tickets, charts, briefs, healthHistory, prescriptions };
}
