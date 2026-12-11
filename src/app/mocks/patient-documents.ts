import type {
  DocumentDetail,
  DocumentFixture,
  DocumentSummary,
  PatientDocument,
  PatientDocuments,
} from '../domain/patient-documents';
import type { DomainEvent, Facility, Session } from '../domain/operations';
import { documentUploadLimit } from '../domain/patient-documents';
import { ApiError, patientSubject, requireSession, scope } from './access';
import { patientAt } from './admission-records';
import { assignedEncounter } from './continuity';
import { db } from './database';
import { documentFixtures, textDocument } from './document-fixtures';

const availableFixtures = Object.entries(documentFixtures) as [
  DocumentFixture,
  (typeof documentFixtures)[DocumentFixture],
][];

async function attachDocuments(
  facility: Facility,
  session: Session,
  files: unknown[],
  provider = '',
) {
  const patientId = patientSubject(session);
  await patientAt(facility, patientId);
  const fixtures = new Set<DocumentFixture>();
  for (const file of files) {
    if (!file || typeof file !== 'object' || !('data' in file) || !('format' in file))
      throw new ApiError(422, 'Choose one of the TrueCare sample files.');
    const fixture = availableFixtures.find(
      ([, { sample }]) => sample.data === file.data && sample.format === file.format,
    )?.[0];
    if (!fixture) throw new ApiError(422, 'Choose one of the TrueCare sample files.');
    if (fixtures.has(fixture)) throw new ApiError(409, 'Choose each sample only once.');
    fixtures.add(fixture);
  }
  const duplicate = await db.patientDocuments
    .where('[facilityId+patientId]')
    .equals([facility.id, patientId])
    .filter(
      (row) =>
        row.status === 'Available' && row.origin === 'Patient upload' && fixtures.has(row.fixture),
    )
    .first();
  if (duplicate) throw new ApiError(409, 'This sample is already in your documents.');

  const time = Date.now();
  const documents = Array.from(
    fixtures,
    (fixture): PatientDocument => ({
      id: crypto.randomUUID(),
      facilityId: facility.id,
      patientId,
      origin: 'Patient upload',
      fixture,
      ...(provider ? { provider } : {}),
      addedAt: time,
      changedAt: time,
      status: 'Available',
      version: 1,
    }),
  );
  await db.patientDocuments.bulkAdd(documents);
  return documents.map(
    ({ id }): DomainEvent => ({
      type: 'PatientDocumentUploaded',
      facilityId: facility.id,
      actor: session.account,
      entityId: id,
      occurredAt: time,
    }),
  );
}

export function portalDocumentBatch(token: string, facilityId: string, body: unknown) {
  return db.transaction(
    'rw',
    [
      db.sessions,
      db.facilities,
      db.memberships,
      db.patients,
      db.patientAccounts,
      db.patientDocuments,
      db.events,
    ],
    async () => {
      const session = await requireSession(token);
      const facility = scope(session, await db.facilities.get(facilityId), 'D12', 'portal');
      const files = body && typeof body === 'object' && 'files' in body ? body.files : undefined;
      if (!Array.isArray(files) || files.length === 0 || files.length > documentUploadLimit)
        throw new ApiError(422, 'Choose between one and five TrueCare sample files.');
      const named = body && typeof body === 'object' && 'provider' in body ? body.provider : '';
      const provider = typeof named === 'string' ? named.trim() : '';
      if (provider.length > 80) throw new ApiError(422, 'Use a shorter provider name.');
      const events = await attachDocuments(facility, session, files, provider);
      await db.events.bulkAdd(events.map((event) => ({ ...event, id: crypto.randomUUID() })));
      return { ids: events.map((event) => event.entityId), event: events[0] };
    },
  );
}

export function describeDocument(record: PatientDocument): DocumentSummary {
  const fields =
    record.origin === 'Patient upload'
      ? {
          title: documentFixtures[record.fixture].sample.title,
          format: documentFixtures[record.fixture].sample.format,
          ...(record.provider ? { provider: record.provider } : {}),
        }
      : { title: 'Visit attendance note', format: 'TXT' as const, clinician: record.clinician };
  return {
    id: record.id,
    origin: record.origin,
    status: record.status,
    addedAt: record.addedAt,
    version: record.version,
    ...fields,
  };
}

export async function findAvailableDocument(facility: Facility, patientId: string, id: string) {
  const record = await db.patientDocuments.get(id);
  if (
    record?.facilityId !== facility.id ||
    record.patientId !== patientId ||
    record.status !== 'Available' ||
    (await db.patients.get(patientId))?.tenantId !== facility.tenantId
  )
    return undefined;
  if (record.origin === 'Facility release') {
    const encounter = await db.encounters.get(record.encounterId);
    if (
      encounter?.facilityId !== facility.id ||
      encounter.patientId !== patientId ||
      !encounter.signedAt
    )
      return undefined;
  }
  return record;
}

export function documentDetail(record: PatientDocument, facility: Facility): DocumentDetail {
  const summary = describeDocument(record);
  if (record.origin === 'Patient upload') {
    const fixture = documentFixtures[record.fixture];
    const { filename, format, data } = fixture.sample;
    return {
      ...summary,
      source: record.provider
        ? record.provider + ' (outside provider, not verified)'
        : facility.name,
      body: [...fixture.body],
      file: { filename, format, data },
    };
  }
  const body = [
    `Visit completed on ${record.day} at ${record.time} IST.`,
    `${record.specialty} consultation recorded by ${record.clinician}.`,
    'Generated for the TrueCare evaluation workspace.',
  ];
  return {
    ...summary,
    source: facility.name,
    body,
    file: textDocument(summary.title, 'truecare-visit-attendance.txt', body),
  };
}

export async function portalDocuments(
  facility: Facility,
  session: Session,
): Promise<PatientDocuments> {
  const patientId = patientSubject(session);
  await patientAt(facility, patientId);
  const rows = await db.patientDocuments
    .where('[facilityId+patientId]')
    .equals([facility.id, patientId])
    .toArray();
  return {
    documents: rows.sort((a, b) => b.addedAt - a.addedAt).map(describeDocument),
    samples: Object.values(documentFixtures).map(({ sample }) => sample),
  };
}

export async function portalDocument(
  facility: Facility,
  session: Session,
  id: string,
  version: string | null,
) {
  const record = await findAvailableDocument(facility, patientSubject(session), id);
  if (!record || version !== String(record.version))
    throw new ApiError(404, 'This document is unavailable.');
  return documentDetail(record, facility);
}

export async function clinicalDocuments(facility: Facility, session: Session, encounterId: string) {
  await assignedEncounter(facility, session, encounterId);
  const rows = await db.patientDocuments
    .where('[facilityId+encounterId]')
    .equals([facility.id, encounterId])
    .toArray();
  return rows.sort((a, b) => b.addedAt - a.addedAt).map(describeDocument);
}

export async function documentCommand(
  path: string,
  facility: Facility,
  session: Session,
  body: Record<string, unknown>,
): Promise<DomainEvent> {
  const time = Date.now();
  const event = (type: DomainEvent['type'], entityId: string) => ({
    type,
    entityId,
    facilityId: facility.id,
    occurredAt: time,
    actor: session.account,
  });
  if (path === 'portal/documents') {
    const [uploaded] = await attachDocuments(facility, session, [body]);
    return uploaded;
  }
  if (path === 'clinical/documents') {
    const id = typeof body['encounterId'] === 'string' ? body['encounterId'] : '';
    const { encounter, visit } = await assignedEncounter(facility, session, id);
    if (!encounter.signedAt || encounter.signedAt > time || visit.status !== 'Completed')
      throw new ApiError(409, 'Complete and sign the visit before releasing its attendance note.');
    const clinician = await db.practitioners.get(encounter.practitionerId);
    if (clinician?.facilityId !== facility.id)
      throw new ApiError(404, 'The visit clinician is unavailable.');
    if (
      await db.patientDocuments
        .where('[facilityId+encounterId]')
        .equals([facility.id, id])
        .filter((row) => row.status === 'Available')
        .first()
    )
      throw new ApiError(409, 'An attendance note is already released for this visit.');
    const documentId = crypto.randomUUID();
    const released: PatientDocument = {
      id: documentId,
      facilityId: facility.id,
      patientId: encounter.patientId,
      origin: 'Facility release',
      encounterId: id,
      clinician: clinician.name,
      specialty: clinician.specialty,
      day: visit.day,
      time: visit.time,
      status: 'Available',
      addedAt: time,
      changedAt: time,
      version: 1,
    };
    await db.patientDocuments.add(released);
    return event('PatientDocumentReleased', documentId);
  }
  const record =
    typeof body['documentId'] === 'string'
      ? await db.patientDocuments.get(body['documentId'])
      : undefined;
  if (record?.facilityId !== facility.id) throw new ApiError(404, 'This document is unavailable.');
  if (path === 'portal/documents/withdraw') {
    const patientId = patientSubject(session);
    if (record.origin !== 'Patient upload' || record.patientId !== patientId)
      throw new ApiError(404, 'This document is unavailable.');
    await patientAt(facility, patientId);
  } else {
    if (record.origin !== 'Facility release')
      throw new ApiError(404, 'This document is unavailable.');
    await assignedEncounter(facility, session, record.encounterId);
  }
  if (record.status !== 'Available' || body['version'] !== String(record.version))
    throw new ApiError(409, 'This document is no longer the current available version.');
  await db.patientDocuments.update(record.id, {
    status: 'Withdrawn',
    version: record.version + 1,
    changedAt: time,
  });
  return event('PatientDocumentWithdrawn', record.id);
}
