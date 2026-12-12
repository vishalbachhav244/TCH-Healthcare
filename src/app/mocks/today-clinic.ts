import type { Transaction } from 'dexie';
import type { VisitBrief } from '../domain/clinical-day';
import type { FollowUpRequest } from '../domain/continuity';
import type { LabOrder, LabTest } from '../domain/diagnostics';
import type { HealthHistoryOption, HealthHistoryRecord } from '../domain/health-history';
import type { HealthMeasurementRecord } from '../domain/health-measurements';
import type { Addendum, Referral } from '../domain/opd';
import {
  dayInIndia,
  shiftDay,
  type Appointment,
  type DomainEvent,
  type Encounter,
  type Facility,
  type Invoice,
  type Patient,
  type Payment,
  type Practitioner,
  type Ticket,
} from '../domain/operations';
import type { OutpatientChart } from '../domain/outpatient-chart';
import type { PatientDocument } from '../domain/patient-documents';
import type { PatientProfile } from '../domain/patient-profile';
import type { BackgroundRecord } from '../domain/patient-record';
import { products, type Prescription } from '../domain/pharmacy';
import type { ImagingOrder } from '../domain/radiology';
import { syntheticLabPanel, testPrices } from './laboratory-results';

const caseDetails = [
  {
    name: 'Aarohi Balan',
    age: 39,
    reason: 'Review of home blood pressure',
    symptoms: ['Morning headache', 'Tiredness'],
  },
  {
    name: 'Advait Bendre',
    age: 52,
    reason: 'Review of glucose readings',
    symptoms: ['Thirst', 'Tiredness after meals'],
  },
  {
    name: 'Charvi Venkatesh',
    age: 34,
    reason: 'Dry eye follow-up',
    symptoms: ['Dry eyes', 'Eye irritation'],
  },
  {
    name: 'Devansh Hebbar',
    age: 46,
    reason: 'Review of recent laboratory results',
    symptoms: ['Low energy', 'Reduced appetite'],
  },
  {
    name: 'Ira Kulasekar',
    age: 43,
    reason: 'Review of exercise tolerance',
    symptoms: ['Tiredness on stairs', 'Interrupted sleep'],
  },
  {
    name: 'Jai Narvekar',
    age: 58,
    reason: 'Blood pressure and medicines review',
    symptoms: ['Occasional headache', 'Light-headedness'],
  },
  {
    name: 'Mahi Kannan',
    age: 31,
    reason: 'Follow-up after an upper respiratory illness',
    symptoms: ['Nasal congestion', 'Dry cough'],
  },
  {
    name: 'Reyansh Bhatia',
    age: 37,
    reason: 'Review of weight and home readings',
    symptoms: ['Variable appetite', 'Tiredness'],
  },
  {
    name: 'Shreya Raghavan',
    age: 54,
    reason: 'Routine diabetes follow-up',
    symptoms: ['Thirst', 'Dry eyes'],
  },
  {
    name: 'Vedant Gokhale',
    age: 49,
    reason: 'Review of blood pressure and sleep',
    symptoms: ['Interrupted sleep', 'Morning headache'],
  },
] as const;

export const todayClinicPatients = caseDetails.map((details, index) => {
  const number = String(index + 1).padStart(2, '0');
  return { ...details, number, account: 'todaypatient' + number, id: 'TC-MERIDIAN-090' + number };
});

const marker = 'today-clinic-cohort-v1';
const minute = 60_000;
const clinicTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const medicationRoutes = {
  hydration: 'Oral',
  saline: 'Nasal',
  tears: 'Ophthalmic',
  dressing: 'Topical',
} as const;
const tests: readonly LabTest[] = ['Complete blood count', 'Metabolic panel', 'Lipid panel'];
const conditions: readonly HealthHistoryOption['code'][] = [
  'hypertension',
  'type-2-diabetes',
  'asthma',
];

function caseRecords(
  sample: (typeof todayClinicPatients)[number],
  index: number,
  facility: Facility,
  clinician: Practitioner,
  firstToken: number,
  now: number,
) {
  const day = dayInIndia(now);
  const previousDay = shiftDay(day, -1);
  const baselineDay = shiftDay(day, -21);
  const startOfToday = Date.parse(day + 'T00:00:00+05:30');
  const todayAt = (minutesAgo: number) => Math.max(startOfToday, now - minutesAgo * minute);
  const previousStart = Date.parse(previousDay + 'T08:00:00+05:30') + index * 5 * minute;
  const baselineStart = previousStart - 20 * 86_400_000;
  const patient: Patient = {
    id: sample.id,
    tenantId: facility.tenantId,
    name: sample.name,
    initials: sample.name
      .split(' ')
      .map((part) => part[0])
      .join(''),
    age: sample.age,
    mobile: '00000000' + sample.number,
  };
  const identity = { patientId: patient.id, facilityId: facility.id };
  const clinicianIdentity = { ...identity, practitionerId: clinician.id };
  const prefix = 'MER-TODAY-' + sample.number;
  const appointmentId = prefix + '-VISIT';
  const previousAppointmentId = prefix + '-PRIOR';
  const encounterId = prefix + '-ENCOUNTER';
  const baselineAppointmentId = prefix + '-BASELINE';
  const baselineEncounterId = baselineAppointmentId + '-ENCOUNTER';
  const visitIdentity = { ...identity, encounterId };
  const email = sample.account + '@meridian.example';
  const birth = new Date(previousDay + 'T12:00:00Z');
  birth.setUTCFullYear(birth.getUTCFullYear() - sample.age);
  const profile: PatientProfile = {
    patientId: patient.id,
    tenantId: patient.tenantId,
    birthDate: birth.toISOString().slice(0, 10),
    city: facility.city,
    state: 'Karnataka',
    preferredLanguage: index % 2 ? 'Kannada' : 'English',
    email,
    alternateContact: {
      name: 'Demo family contact ' + sample.number,
      relationship: 'Sibling',
      email: 'contact.' + email,
    },
  };
  const arrivedAt = todayAt(32 - index * 2);
  const appointments: Appointment[] = [
    {
      ...clinicianIdentity,
      id: baselineAppointmentId,
      day: baselineDay,
      time: clinicTime.format(baselineStart),
      channel: 'Scheduled',
      status: 'Completed',
      reason: 'Baseline review',
    },
    {
      ...clinicianIdentity,
      id: previousAppointmentId,
      day: previousDay,
      time: clinicTime.format(previousStart),
      channel: 'Scheduled',
      status: 'Completed',
      reason: sample.reason,
    },
    {
      ...clinicianIdentity,
      id: appointmentId,
      day,
      time: clinicTime.format(arrivedAt),
      channel: 'Walk-in',
      status: 'Checked in',
      reason: sample.reason,
    },
  ];
  const ticket: Ticket = {
    id: prefix + '-TOKEN',
    facilityId: facility.id,
    appointmentId,
    number: firstToken + index,
    arrivedAt,
    status: 'Waiting',
  };
  const encounter: Encounter = {
    ...clinicianIdentity,
    id: encounterId,
    appointmentId: previousAppointmentId,
    startedAt: previousStart,
    signedAt: previousStart + 18 * minute,
    observation: 'Observation completed. Follow-up discussed.',
  };
  const baselineEncounter: Encounter = {
    ...encounter,
    id: baselineEncounterId,
    appointmentId: baselineAppointmentId,
    startedAt: baselineStart,
    signedAt: baselineStart + 18 * minute,
    observation: 'History reviewed and findings documented.',
  };
  const product = products[index % products.length];
  const vitals: VisitBrief['vitals'] = {
    temperature: (365 + (index % 5)) / 10,
    pulse: 69 + index * 2,
    systolic: 115 + index * 3,
    diastolic: 73 + index * 2,
    oxygen: 97 + (index % 3),
    weight: 57 + index * 2.5,
  };
  const brief: VisitBrief = {
    appointmentId,
    reason: sample.reason,
    since: index % 2 ? '1 week' : '2 weeks',
    symptoms: [...sample.symptoms],
    nurseNote: 'Synthetic intake. Brought home readings and asked to review recent results.',
    reportedMedicines: [product.name],
    vitals,
    takenBy: 'Sr. Latha Joseph',
    takenAt: todayAt(28 - index * 2),
  };
  const chart: OutpatientChart = {
    encounterId,
    facilityId: facility.id,
    savedAt: previousStart + 15 * minute,
    version: 1,
    notes: {
      chiefConcern: sample.reason,
      assessment: 'Synthetic follow-up. Symptoms and home readings were reviewed.',
      plan: 'Review the recorded results and discuss the next scheduled follow-up.',
    },
    vitals: {
      temperature: vitals.temperature,
      pulse: vitals.pulse - 2,
      systolic: vitals.systolic - 3,
      diastolic: vitals.diastolic - 2,
    },
  };
  const baselineChart: OutpatientChart = {
    ...chart,
    encounterId: baselineEncounterId,
    savedAt: baselineStart + 12 * minute,
    notes: {
      chiefConcern: 'Baseline review',
      assessment: 'Synthetic baseline symptoms and measurements recorded.',
      plan: 'Bring the home readings for review at the next visit.',
    },
    vitals: {
      temperature: vitals.temperature + 0.1,
      pulse: vitals.pulse + 4,
      systolic: vitals.systolic + 6,
      diastolic: vitals.diastolic + 4,
    },
  };
  const codes: readonly HealthHistoryOption['code'][] = [
    conditions[index % conditions.length],
    index % 2 ? 'latex' : 'penicillin',
    index % 2 ? 'cataract-surgery' : 'appendectomy',
  ];
  const history: HealthHistoryRecord[] = codes.map((code) => ({
    ...visitIdentity,
    id: prefix + '-' + code,
    code,
    recordedAt: chart.savedAt,
  }));
  const background: BackgroundRecord[] = [
    {
      ...identity,
      id: prefix + '-FAMILY',
      kind: 'Family history',
      title: 'High blood pressure',
      detail: 'Synthetic family history recorded for a parent.',
      at: chart.savedAt,
      recordedBy: clinician.name,
    },
    {
      ...identity,
      id: prefix + '-IMMUNIZATION',
      kind: 'Immunization',
      title: 'Seasonal influenza',
      detail: 'Prior vaccination recorded in the synthetic history.',
      at: chart.savedAt,
      recordedBy: clinician.name,
    },
  ];
  const measurements: HealthMeasurementRecord[] = [45, 14, 6, 3, 1, 0].flatMap((daysAgo) => {
    const readingDay = shiftDay(day, -daysAgo);
    const measurement = {
      ...identity,
      tenantId: patient.tenantId,
      day: readingDay,
      recordedAt: daysAgo ? Date.parse(readingDay + 'T08:00:00+05:30') : brief.takenAt,
    };
    const reading = <M extends Exclude<HealthMeasurementRecord['metric'], 'pressure'>>(
      metric: M,
      value: number,
    ) => ({ ...measurement, id: `${prefix}-${metric}-${daysAgo}`, metric, value });
    const variation = daysAgo % 4;
    return [
      reading('glucose', 91 + index * 5 + variation * 4),
      reading('a1c', (52 + index * 2 + variation) / 10),
      reading('pulse', vitals.pulse + variation),
      {
        ...measurement,
        id: `${prefix}-pressure-${daysAgo}`,
        metric: 'pressure' as const,
        value: vitals.systolic + variation,
        diastolic: vitals.diastolic + variation,
      },
      reading('oxygen', vitals.oxygen - (variation % 2)),
      reading('temperature', vitals.temperature),
      reading('weight', vitals.weight + variation / 2),
    ];
  });
  const test = tests[index % tests.length];
  const finding = 'Result within reference range';
  const releasedAt = todayAt(50);
  const lab: LabOrder = {
    ...visitIdentity,
    id: prefix + '-LAB',
    test,
    finding,
    accession: prefix + '-L',
    status: 'Published',
    version: 6,
    orderedAt: previousStart,
    collectedAt: previousStart + 22 * minute,
    changedAt: releasedAt,
    authorisedBy: 'labreview',
    panel: syntheticLabPanel(test, finding, previousStart + 22 * minute),
  };
  const performedAt = previousStart + 35 * minute;
  const imaging: ImagingOrder = {
    ...visitIdentity,
    id: prefix + '-IMAGING',
    study: 'Abdominal ultrasound',
    status: 'Published',
    version: 5,
    scheduledDay: previousDay,
    scheduledTime: clinicTime.format(performedAt),
    orderedAt: previousStart,
    changedAt: releasedAt,
    publishedAt: releasedAt,
    note: 'Image series documented',
    reviewer: 'radiologist',
    detail: {
      accession: prefix + '-I',
      performedAt,
      technique: 'Synthetic transabdominal grayscale study.',
      findings: 'Representative views recorded for the demonstration.',
      impression: 'No focal finding described in this synthetic report.',
    },
  };
  const prescription: Prescription = {
    ...visitIdentity,
    practitionerId: clinician.id,
    id: prefix + '-RX',
    productId: product.id,
    quantity: 1,
    status: 'Signed',
    createdAt: chart.savedAt,
    signedAt: encounter.signedAt,
    signedBy: 'clinician',
    instructions: {
      form: product.name,
      route: medicationRoutes[product.id],
      directions:
        'Synthetic prescription record. Directions were discussed during the sample visit.',
    },
  };
  const document: PatientDocument = {
    ...visitIdentity,
    id: prefix + '-SUMMARY',
    status: 'Available',
    version: 1,
    addedAt: releasedAt,
    changedAt: releasedAt,
    origin: 'Facility release',
    clinician: clinician.name,
    day: previousDay,
    time: clinicTime.format(previousStart),
    specialty: clinician.specialty,
  };
  const invoices: Invoice[] = [
    {
      ...visitIdentity,
      id: prefix + '-CONSULT-BILL',
      day: previousDay,
      lines: [{ description: 'Consultation', unitMinor: 50000, quantity: 1 }],
    },
    {
      ...visitIdentity,
      id: 'LAB-INVOICE-' + lab.id,
      laboratoryOrderId: lab.id,
      day,
      lines: [{ description: test, unitMinor: testPrices[test], quantity: 1 }],
    },
  ];
  const payment: Payment = {
    id: prefix + '-RECEIPT',
    invoiceId: invoices[0].id,
    day: previousDay,
    amountMinor: 50000,
    tender: 'UPI',
  };
  const followUp: FollowUpRequest = {
    ...visitIdentity,
    practitionerId: clinician.id,
    id: prefix + '-FOLLOW-UP',
    startsOn: day,
    endsOn: shiftDay(day, 6),
    purpose: 'Review test results',
    createdAt: releasedAt,
    version: 1,
    appointmentId,
  };
  const referral: Referral = {
    ...visitIdentity,
    id: prefix + '-REFERRAL',
    patient: patient.name,
    fromDoctor: clinician.name,
    specialty: 'Cardiology',
    urgency: 'Routine',
    reason: 'Synthetic record review previously arranged.',
    createdAt: chart.savedAt,
    status: 'Booked',
  };
  const addendum: Addendum = {
    encounterId,
    facilityId: facility.id,
    id: prefix + '-ADDENDUM',
    author: clinician.name,
    text: 'Synthetic home readings were attached to the follow-up record.',
    createdAt: releasedAt,
  };
  const events: (DomainEvent & { id: string })[] = [
    {
      id: prefix + '-EVENT-LAB',
      facilityId: facility.id,
      entityId: lab.id,
      type: 'LabResultPublished',
      occurredAt: releasedAt,
      actor: 'labreview',
    },
    {
      id: prefix + '-EVENT-IMAGING',
      facilityId: facility.id,
      entityId: imaging.id,
      type: 'ImagingReportPublished',
      occurredAt: releasedAt,
      actor: 'radiologist',
    },
    {
      id: prefix + '-EVENT-INVOICE',
      facilityId: facility.id,
      entityId: invoices[1].id,
      type: 'InvoiceCreated',
      occurredAt: releasedAt,
      actor: 'cashier',
    },
    {
      id: prefix + '-EVENT-PAYMENT',
      facilityId: facility.id,
      entityId: payment.id,
      type: 'PaymentRecorded',
      occurredAt: previousStart + 25 * minute,
      actor: 'cashier',
    },
    {
      id: prefix + '-EVENT-VISIT',
      facilityId: facility.id,
      entityId: appointmentId,
      type: 'AppointmentBooked',
      occurredAt: arrivedAt,
      actor: 'reception',
    },
  ];
  return {
    patient,
    profile,
    appointments,
    ticket,
    encounters: [baselineEncounter, encounter],
    brief,
    charts: [baselineChart, chart],
    history,
    background,
    measurements,
    lab,
    imaging,
    prescription,
    document,
    invoices,
    payment,
    followUp,
    referral,
    addendum,
    events,
  };
}

/** Adds one complete, browser-local clinic cohort on the day this release is first opened. */
export async function seedTodayClinic(transaction: Transaction, facilityId: string, now: number) {
  const table = <T>(name: string) => transaction.table<T, string>(name);
  const metadata = table<{ key: string; value: string }>('metadata');
  if (await metadata.get(marker)) return;
  const day = dayInIndia(now);
  const [facility, clinician, existing] = await Promise.all([
    table<Facility>('facilities').get(facilityId),
    table<Practitioner>('practitioners').get(facilityId + '-DR-1'),
    table<Appointment>('appointments')
      .where('[facilityId+day]')
      .equals([facilityId, day])
      .toArray(),
  ]);
  if (facility?.tenantId !== 'meridian' || clinician?.facilityId !== facility.id) return;
  const tickets = await table<Ticket>('tickets')
    .where('appointmentId')
    .anyOf(existing.map(({ id }) => id))
    .toArray();
  const firstToken = 1 + tickets.reduce((max, row) => Math.max(max, row.number), 0);
  const rows = todayClinicPatients.map((sample, index) =>
    caseRecords(sample, index, facility, clinician, firstToken, now),
  );
  await Promise.all([
    table<Patient>('patients').bulkAdd(rows.map((row) => row.patient)),
    table<PatientProfile>('patientProfiles').bulkAdd(rows.map((row) => row.profile)),
    table<Appointment>('appointments').bulkAdd(rows.flatMap((row) => row.appointments)),
    table<Ticket>('tickets').bulkAdd(rows.map((row) => row.ticket)),
    table<Encounter>('encounters').bulkAdd(rows.flatMap((row) => row.encounters)),
    table<VisitBrief>('visitBriefs').bulkAdd(rows.map((row) => row.brief)),
    table<OutpatientChart>('outpatientCharts').bulkAdd(rows.flatMap((row) => row.charts)),
    table<HealthHistoryRecord>('healthHistory').bulkAdd(rows.flatMap((row) => row.history)),
    table<BackgroundRecord>('backgroundRecords').bulkAdd(rows.flatMap((row) => row.background)),
    table<HealthMeasurementRecord>('healthMeasurements').bulkAdd(
      rows.flatMap((row) => row.measurements),
    ),
    table<LabOrder>('labOrders').bulkAdd(rows.map((row) => row.lab)),
    table<ImagingOrder>('imagingOrders').bulkAdd(rows.map((row) => row.imaging)),
    table<Prescription>('prescriptions').bulkAdd(rows.map((row) => row.prescription)),
    table<PatientDocument>('patientDocuments').bulkAdd(rows.map((row) => row.document)),
    table<Invoice>('invoices').bulkAdd(rows.flatMap((row) => row.invoices)),
    table<Payment>('payments').bulkAdd(rows.map((row) => row.payment)),
    table<FollowUpRequest>('followUps').bulkAdd(rows.map((row) => row.followUp)),
    table<Referral>('referrals').bulkAdd(rows.map((row) => row.referral)),
    table<Addendum>('addenda').bulkAdd(rows.map((row) => row.addendum)),
    table<DomainEvent & { id: string }>('events').bulkAdd(rows.flatMap((row) => row.events)),
  ]);
  await metadata.add({ key: marker, value: day });
}
