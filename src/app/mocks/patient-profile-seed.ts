import type { Transaction } from 'dexie';
import { dayInIndia, shiftDay } from '../domain/operations';
import type {
  Appointment,
  DomainEvent,
  Encounter,
  Facility,
  Invoice,
  Payment,
  Patient,
  Practitioner,
} from '../domain/operations';
import type { LabOrder } from '../domain/diagnostics';
import type { ImagingOrder } from '../domain/radiology';
import type { Prescription } from '../domain/pharmacy';
import type { PatientDocument } from '../domain/patient-documents';
import type { PatientNotificationReceipt } from '../domain/patient-notifications';
import type { PatientProfile } from '../domain/patient-profile';
import { examplePatientId, patientFacility } from './accounts';
import { syntheticLabPanel, testPrices } from './laboratory-results';
import type { ScheduleException } from '../domain/scheduling';

const locations: Record<string, { city: string; state: string; language: string }> = {
  meridian: { city: 'Bengaluru', state: 'Karnataka', language: 'Kannada' },
  citycare: { city: 'Pune', state: 'Maharashtra', language: 'Marathi' },
  horizon: { city: 'Hyderabad', state: 'Telangana', language: 'Telugu' },
  sunrise: { city: 'Chennai', state: 'Tamil Nadu', language: 'Tamil' },
  lakeside: { city: 'Kochi', state: 'Kerala', language: 'Malayalam' },
};

const contactNames = ['Kavita', 'Nikhil', 'Meera', 'Dev'] as const;
export const samplePanelAccession = 'LAB-MER-02547';
export const sampleReportNotificationId = '53d8b970-5341-4bfd-b101-8713d8c30225';

function profileFor(patient: Patient, day: string): PatientProfile | undefined {
  const index = Number(patient.id.split('-').at(-1)) - 1001;
  const location = locations[patient.tenantId];
  if (!location || !Number.isInteger(index) || index < 0 || index >= 500) return undefined;
  const born = new Date(day + 'T12:00:00Z');
  born.setUTCFullYear(born.getUTCFullYear() - patient.age);
  born.setUTCDate(born.getUTCDate() - (24 + (((index + 1) * 73) % 240)));
  const slug = patient.name.toLowerCase().replace(/[^a-z]+/g, '.');
  const identifier = `${slug}.${index + 1}@${patient.tenantId}.example`;
  return {
    patientId: patient.id,
    tenantId: patient.tenantId,
    birthDate: born.toISOString().slice(0, 10),
    city: location.city,
    state: location.state,
    preferredLanguage: index % 3 === 1 ? 'English' : location.language,
    email: identifier,
    alternateContact: {
      name: contactNames[index % contactNames.length] + ' ' + patient.name.split(' ').at(-1),
      relationship: index % 2 ? 'Sibling' : 'Parent',
      email: 'contact.' + identifier,
    },
  };
}

export async function seedPatientProfiles(transaction: Transaction, referenceDay: string) {
  const patients = transaction.table<Patient, string>('patients');
  const fixtures = (await patients.toArray()).flatMap((patient) => {
    const profile = profileFor(patient, referenceDay);
    return profile ? [profile] : [];
  });
  await transaction.table<PatientProfile, string>('patientProfiles').bulkAdd(fixtures);

  const facility = await transaction.table<Facility, string>('facilities').get(patientFacility);
  const patient = await patients.get(examplePatientId);
  if (!facility || patient?.tenantId !== facility.tenantId) return;
  const historicalCutoff = Date.parse(referenceDay + 'T00:00:00+05:30');
  const visits = await transaction
    .table<Encounter, string>('encounters')
    .where('[facilityId+patientId]')
    .equals([facility.id, patient.id])
    .filter((row) => row.signedAt !== undefined && row.signedAt < historicalCutoff)
    .sortBy('startedAt');
  const encounter = visits.at(-1);
  if (!encounter?.signedAt) return;
  const appointments = transaction.table<Appointment, string>('appointments');
  const visit = await appointments.get(encounter.appointmentId);
  const clinician = await transaction
    .table<Practitioner, string>('practitioners')
    .get(encounter.practitionerId);
  if (
    visit?.status !== 'Completed' ||
    visit.facilityId !== facility.id ||
    visit.patientId !== patient.id ||
    clinician?.facilityId !== facility.id
  )
    return;

  const identity = { patientId: patient.id, facilityId: facility.id, encounterId: encounter.id };
  const collection = encounter.startedAt + 25 * 60_000;
  const resultAt = collection + 160 * 60_000;
  const finding = 'Result within reference range' as const;
  const lab: LabOrder = {
    ...identity,
    id: 'MER-DEMO-LIPID-01',
    test: 'Lipid panel',
    accession: samplePanelAccession,
    status: 'Published',
    orderedAt: encounter.startedAt,
    collectedAt: collection,
    changedAt: resultAt,
    version: 6,
    finding,
    authorisedBy: 'labreview',
    panel: syntheticLabPanel('Lipid panel', finding, collection),
  };
  const halfHour = 30 * 60_000;
  const performedAt = Math.ceil((encounter.startedAt + halfHour) / halfHour) * halfHour;
  const imaging: ImagingOrder = {
    ...identity,
    id: 'MER-DEMO-ULTRASOUND-01',
    study: 'Abdominal ultrasound',
    status: 'Published',
    version: 5,
    scheduledDay: visit.day,
    scheduledTime: new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
    }).format(performedAt),
    orderedAt: encounter.startedAt,
    changedAt: performedAt + 90 * 60_000,
    publishedAt: performedAt + 90 * 60_000,
    note: 'Image series documented',
    reviewer: 'radiologist',
    detail: {
      accession: 'IMG-MER-00831',
      performedAt,
      technique: 'Transabdominal grayscale ultrasound with representative images.',
      findings:
        'Liver contour is smooth. The gallbladder shows no shadowing calculi. No collecting-system dilatation or free fluid is shown.',
      impression: 'No focal abnormality in the areas documented in this sample study.',
    },
  };
  const prescription: Prescription = {
    ...identity,
    id: 'MER-DEMO-RX-01',
    practitionerId: clinician.id,
    productId: 'tears',
    quantity: 1,
    status: 'Signed',
    createdAt: encounter.startedAt,
    signedAt: encounter.signedAt,
    ...(clinician.id === facility.id + '-DR-1' ? { signedBy: 'clinician' } : {}),
    instructions: {
      form: 'Lubricating eye drops, 10 mL bottle',
      route: 'Ophthalmic',
      directions:
        'Use according to the directions recorded by the prescribing clinician at the visit.',
    },
  };
  const document: PatientDocument = {
    id: 'MER-DEMO-DOC-01',
    patientId: patient.id,
    facilityId: facility.id,
    status: 'Available',
    version: 1,
    addedAt: encounter.signedAt,
    changedAt: encounter.signedAt,
    origin: 'Patient upload',
    fixture: 'synthetic-prior-visit-v1',
  };
  const invoice: Invoice = {
    ...identity,
    id: 'LAB-INVOICE-' + lab.id,
    laboratoryOrderId: lab.id,
    day: dayInIndia(resultAt),
    lines: [{ description: lab.test, quantity: 1, unitMinor: testPrices[lab.test] }],
  };
  const payment: Payment = {
    id: 'MER-DEMO-RECEIPT-01',
    invoiceId: invoice.id,
    day: invoice.day,
    amountMinor: testPrices[lab.test],
  };

  await Promise.all([
    transaction.table<LabOrder, string>('labOrders').add(lab),
    transaction.table<ImagingOrder, string>('imagingOrders').add(imaging),
    transaction.table<Prescription, string>('prescriptions').add(prescription),
    transaction.table<PatientDocument, string>('patientDocuments').add(document),
    transaction.table<Invoice, string>('invoices').add(invoice),
    transaction.table<Payment, string>('payments').add(payment),
    transaction.table<DomainEvent & { id: string }, string>('events').add({
      id: sampleReportNotificationId,
      facilityId: facility.id,
      type: 'LabResultPublished',
      entityId: lab.id,
      actor: 'labreview',
      occurredAt: resultAt,
    }),
    transaction.table<PatientNotificationReceipt>('patientNotificationReceipts').add({
      facilityId: facility.id,
      patientId: patient.id,
      notificationId: sampleReportNotificationId,
      readAt: resultAt + 30 * 60_000,
    }),
  ]);

  const day = shiftDay(dayInIndia(), 10);
  const [busy, exceptions] = await Promise.all([
    appointments.where('[facilityId+day]').equals([facility.id, day]).toArray(),
    transaction
      .table<ScheduleException, string>('scheduleExceptions')
      .where('[facilityId+practitionerId+day]')
      .equals([facility.id, clinician.id, day])
      .filter((row) => row.releasedAt === undefined)
      .toArray(),
  ]);
  const time = ['15:00', '15:15', '15:30', '15:45'].find(
    (slot) =>
      !exceptions.some((block) => block.start <= slot && slot < block.end) &&
      busy.every(
        (row) =>
          row.status === 'Cancelled' ||
          (row.patientId !== patient.id &&
            (row.practitionerId !== clinician.id || row.time !== slot)),
      ),
  );
  if (time)
    await appointments.add({
      id: 'MER-DEMO-REVIEW-01',
      patientId: patient.id,
      facilityId: facility.id,
      practitionerId: clinician.id,
      day,
      time,
      channel: 'Scheduled',
      status: 'Booked',
      version: 0,
    });
}
