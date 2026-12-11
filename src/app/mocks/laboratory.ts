import { dayInIndia, type DomainEvent, type Facility, type Session } from '../domain/operations';
import {
  labCatalogue,
  labFindings,
  labStages,
  withResults,
  type ConsultationLabOrder,
  type LabOrder,
  type LabRow,
} from '../domain/diagnostics';
import { ApiError } from './access';
import { assignedEncounter } from './continuity';
import { db } from './database';
import { syntheticLabPanel, testPrices } from './laboratory-results';

export async function consultationLaboratory(
  facility: Facility,
  session: Session,
  id: string,
): Promise<ConsultationLabOrder[]> {
  const { encounter } = await assignedEncounter(facility, session, id);
  const orders = await db.labOrders
    .where('encounterId')
    .equals(encounter.id)
    .filter((row) => row.facilityId === facility.id && row.patientId === encounter.patientId)
    .toArray();
  return orders
    .sort((a, b) => b.changedAt - a.changedAt)
    .map(({ id, test, status, changedAt, finding }) => ({
      id,
      test,
      status,
      changedAt,
      ...(status === 'Published' ? { finding } : {}),
    }));
}

export async function listLaboratory(facility: Facility, params: URLSearchParams) {
  const all = await db.labOrders.where('facilityId').equals(facility.id).toArray();
  const statuses = labStages.map((status) => ({
    status,
    count: all.filter((row) => row.status === status).length,
  }));
  const search = (params.get('q') ?? '').slice(0, 100).trim().toLowerCase();
  const status = params.get('status');
  const rows = all
    .filter((row) => !status || row.status === status)
    .sort((a, b) => b.orderedAt - a.orderedAt);
  const patients = await db.patients.bulkGet([...new Set(rows.map((row) => row.patientId))]);
  const profiles = new Map(
    patients.flatMap((patient) => (patient ? [[patient.id, patient] as const] : [])),
  );
  const matches: LabRow[] = rows.flatMap((order) => {
    const patient = profiles.get(order.patientId);
    if (patient?.tenantId !== facility.tenantId) return [];
    if (
      search &&
      ![patient.name, patient.id, order.test, order.accession ?? ''].some((text) =>
        text.toLowerCase().includes(search),
      )
    )
      return [];
    return [
      {
        order,
        patient,
        ...(order.status === 'Processing' && order.collectedAt !== undefined
          ? {
              template: syntheticLabPanel(order.test, labFindings[0], order.collectedAt)
                .measurements,
            }
          : {}),
      },
    ];
  });
  const offset = Math.max(0, Number(params.get('offset')) || 0);
  return { statuses, total: matches.length, items: matches.slice(offset, offset + 12) };
}

/** One value per line, in the order of the measurements. */
function enteredResults(payload: Record<string, unknown>, count: number) {
  if (payload['results'] === undefined) return undefined;
  const values = typeof payload['results'] === 'string' ? payload['results'].split('\n') : [];
  if (values.length !== count || values.some((value) => !value.trim() || value.length > 40))
    throw new ApiError(422, 'Enter every measured value.');
  return values.map((value) => value.trim());
}

export async function laboratoryCommand(
  path: string,
  facility: Facility,
  payload: Record<string, unknown>,
  session: Session,
): Promise<DomainEvent> {
  const time = Date.now();
  const publish = (type: DomainEvent['type'], entityId: string) => ({
    type,
    entityId,
    facilityId: facility.id,
    occurredAt: time,
  });
  if (path === 'clinical/lab-orders') {
    const encounter =
      typeof payload['encounterId'] === 'string'
        ? await db.encounters.get(payload['encounterId'])
        : undefined;
    if (
      encounter?.facilityId !== facility.id ||
      encounter.practitionerId !== session.facilityAccess[facility.id].practitionerId
    )
      throw new ApiError(404, 'Encounter not found.');
    if (encounter.signedAt) throw new ApiError(409, 'The encounter has already been signed.');
    const test = labCatalogue.find((value) => value === payload['test']);
    if (!test) throw new ApiError(422, 'Select a test from the laboratory catalogue.');
    const existing = await db.labOrders
      .where('encounterId')
      .equals(encounter.id)
      .filter((row) => row.test === test)
      .first();
    if (existing) throw new ApiError(409, 'This test has already been ordered for the encounter.');
    const id = crypto.randomUUID();
    await db.labOrders.add({
      id,
      encounterId: encounter.id,
      patientId: encounter.patientId,
      facilityId: facility.id,
      test,
      status: 'Ordered',
      version: 1,
      orderedAt: time,
      changedAt: time,
    });
    return publish('ClinicalOrderCreated', id);
  }
  const order =
    typeof payload['orderId'] === 'string' ? await db.labOrders.get(payload['orderId']) : undefined;
  if (order?.facilityId !== facility.id) throw new ApiError(404, 'Order not found.');
  if (payload['version'] !== String(order.version))
    throw new ApiError(409, 'The worklist changed. Reload and try again.');
  if (path === 'laboratory/amend') {
    if (!session.facilityAccess[facility.id].writes.includes('laboratory/review'))
      throw new ApiError(403, 'Only a laboratory reviewer can amend a report.');
    if (order.status !== 'Published' || !order.panel)
      throw new ApiError(409, 'Only a published report with measurements can be amended.');
    const reason = typeof payload['reason'] === 'string' ? payload['reason'].trim() : '';
    if (!reason || reason.length > 200)
      throw new ApiError(422, 'Enter the reason for the amendment, up to 200 characters.');
    const previous = order.panel.measurements.map((row) => row.result);
    const results = enteredResults(payload, previous.length);
    if (!results || results.every((value, i) => value === previous[i]))
      throw new ApiError(422, 'Change at least one value before amending.');
    const panel = withResults(order.panel, results);
    panel.amendment = { at: time, by: session.name, reason, previous };
    await db.labOrders.update(order.id, {
      panel,
      finding:
        labFindings[
          panel.measurements.every((row) => row.interpretation === 'Within range') ? 0 : 1
        ],
      version: order.version + 1,
      changedAt: time,
    });
    // The ordering clinician has to look at the corrected report again.
    await db.resultReviews.delete(order.id);
    return publish('LabResultAmended', order.id);
  }
  const status = labStages[labStages.indexOf(order.status) + 1];
  if (!status) throw new ApiError(409, 'This order is already published.');
  if (
    ['Authorised', 'Published'].includes(status)
      ? !session.facilityAccess[facility.id].writes.includes('laboratory/review')
      : !session.facilityAccess[facility.id].writes.includes('laboratory')
  ) {
    throw new ApiError(403, 'The current stage requires a different laboratory responsibility.');
  }
  const next: Partial<LabOrder> = { status, version: order.version + 1, changedAt: time };
  if (status === 'Collected') {
    next.accession = 'LAB-' + order.id.replaceAll('-', '').slice(0, 12).toUpperCase();
    next.collectedAt = time;
  }
  if (status === 'Entered') {
    next.finding = labFindings.find((value) => value === payload['finding']);
    if (!next.finding) throw new ApiError(422, 'Select the recorded result.');
    if (order.collectedAt !== undefined)
      next.panel = syntheticLabPanel(order.test, next.finding, order.collectedAt);
    const results = next.panel && enteredResults(payload, next.panel.measurements.length);
    if (next.panel && results) {
      next.panel = withResults(next.panel, results);
      next.finding =
        labFindings[
          next.panel.measurements.every((row) => row.interpretation === 'Within range') ? 0 : 1
        ];
    }
  }
  if (status === 'Authorised') next.authorisedBy = session.account;
  if (status === 'Published') {
    const [encounter, patient] = await Promise.all([
      db.encounters.get(order.encounterId),
      db.patients.get(order.patientId),
    ]);
    if (
      encounter?.facilityId !== facility.id ||
      encounter.patientId !== order.patientId ||
      patient?.tenantId !== facility.tenantId
    )
      throw new ApiError(404, 'The order’s patient encounter is unavailable.');
    const invoiceId = 'LAB-INVOICE-' + order.id;
    await db.invoices.add({
      id: invoiceId,
      encounterId: encounter.id,
      laboratoryOrderId: order.id,
      patientId: patient.id,
      facilityId: facility.id,
      day: dayInIndia(time),
      lines: [{ description: order.test, quantity: 1, unitMinor: testPrices[order.test] }],
    });
    await db.events.add({
      ...publish('InvoiceCreated', invoiceId),
      id: crypto.randomUUID(),
      actor: session.account,
    });
  }
  await db.labOrders.update(order.id, next);
  return publish(
    status === 'Authorised'
      ? 'LabResultAuthorized'
      : status === 'Published'
        ? 'LabResultPublished'
        : 'LabStageChanged',
    order.id,
  );
}
