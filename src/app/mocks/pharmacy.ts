import { dayInIndia, type DomainEvent, type Facility, type Session } from '../domain/operations';
import {
  products,
  quantityDispensed,
  stockBalance,
  type PatientMedication,
  type DispensingMovement,
  type PharmacyData,
  type Prescription,
  type StockMovement,
} from '../domain/pharmacy';
import { ApiError } from './access';
import { accountNames } from './accounts';
import { db } from './database';
import { dispensingInvoiceId, movementsForLot, stockLedger } from './pharmacy-stock';

function returnedQuantities(
  movements: readonly StockMovement[],
  groupBy: 'prescriptionId' | 'invoiceId',
) {
  const quantities = new Map<string, number>();
  for (const move of movements) {
    if (move.kind !== 'Patient return') continue;
    const key = move[groupBy];
    quantities.set(key, (quantities.get(key) ?? 0) + move.quantity);
  }
  return quantities;
}

export async function pharmacyData(facility: Facility): Promise<PharmacyData> {
  const [visible, { lots, movements }] = await Promise.all([
    db.prescriptions
      .where('facilityId')
      .equals(facility.id)
      .filter((row) => row.status !== 'Draft')
      .toArray(),
    stockLedger(facility.id),
  ]);
  const patients = await db.patients.bulkGet(visible.map((row) => row.patientId));
  const returned = returnedQuantities(movements, 'prescriptionId');
  const returnedByInvoice = returnedQuantities(movements, 'invoiceId');
  const dispensed = new Map<string, DispensingMovement[]>();
  for (const movement of movements) {
    if (movement.kind !== 'Dispensed') continue;
    const fills = dispensed.get(movement.prescriptionId) ?? [];
    fills.push(movement);
    dispensed.set(movement.prescriptionId, fills);
  }
  const lotsById = new Map(lots.map((lot) => [lot.id, lot]));
  return {
    prescriptions: visible
      .flatMap((prescription, index) => {
        const patient = patients[index];
        return patient?.tenantId === facility.tenantId
          ? [
              {
                prescription,
                patient: { id: patient.id, name: patient.name },
                returnedQuantity: returned.get(prescription.id) ?? 0,
                fills: (dispensed.get(prescription.id) ?? []).flatMap((fill) => {
                  const batch = lotsById.get(fill.lotId)?.batch;
                  const invoiceId = dispensingInvoiceId(prescription, fill);
                  return batch && invoiceId
                    ? [
                        {
                          id: fill.id,
                          batch,
                          at: fill.at,
                          quantity: -fill.quantity,
                          returnedQuantity: returnedByInvoice.get(invoiceId) ?? 0,
                        },
                      ]
                    : [];
                }),
              },
            ]
          : [];
      })
      .sort(
        (a, b) =>
          (b.prescription.dispensedAt ?? b.prescription.createdAt) -
          (a.prescription.dispensedAt ?? a.prescription.createdAt),
      ),
    lots,
    activity: movements
      .flatMap((movement) => {
        const lot = lotsById.get(movement.lotId);
        return lot
          ? [
              {
                movement,
                batch: lot.batch,
                productId: lot.productId,
                recordedBy: accountNames[movement.actor] ?? 'Opening balance',
              },
            ]
          : [];
      })
      .sort((a, b) => b.movement.at - a.movement.at || a.movement.id.localeCompare(b.movement.id)),
  };
}

export async function patientMedications(
  facility: Facility,
  patientId: string,
): Promise<PatientMedication[]> {
  const records = await db.prescriptions
    .where('facilityId')
    .equals(facility.id)
    .filter((row) => row.patientId === patientId && row.status !== 'Draft')
    .toArray();
  const [encounters, moves] = await Promise.all([
    db.encounters.bulkGet(records.map((row) => row.encounterId)),
    db.stockMovements
      .where('prescriptionId')
      .anyOf(records.map((row) => row.id))
      .filter((move) => move.facilityId === facility.id)
      .toArray(),
  ]);
  const returned = returnedQuantities(moves, 'prescriptionId');
  return records
    .flatMap((record, index) => {
      const encounter = encounters[index];
      const product = products.find((item) => item.id === record.productId);
      if (
        encounter?.facilityId !== facility.id ||
        encounter.patientId !== patientId ||
        encounter.practitionerId !== record.practitionerId ||
        record.signedAt === undefined ||
        !product
      )
        return [];
      return [
        {
          id: record.id,
          medication: product.name,
          signedAt: record.signedAt,
          dispensedAt: record.dispensedAt,
          dispensedQuantity: quantityDispensed(record),
          quantity: record.quantity,
          returnedQuantity: returned.get(record.id) ?? 0,
          ...(record.instructions ? { instructions: record.instructions } : {}),
        },
      ];
    })
    .sort((a, b) => (b.dispensedAt ?? b.signedAt) - (a.dispensedAt ?? a.signedAt));
}

export async function clinicalPrescriptions(
  facility: Facility,
  session: Session,
  encounterId: string,
) {
  const encounter = await db.encounters.get(encounterId);
  if (
    encounter?.facilityId !== facility.id ||
    encounter.practitionerId !== session.facilityAccess[facility.id].practitionerId
  ) {
    throw new ApiError(404, 'Encounter not found.');
  }
  return db.prescriptions.where('encounterId').equals(encounter.id).toArray();
}

export async function pharmacyCommand(
  path: string,
  facility: Facility,
  session: Session,
  body: Record<string, unknown>,
): Promise<DomainEvent> {
  const now = Date.now();
  const event = (type: DomainEvent['type'], entityId: string): DomainEvent => ({
    type,
    entityId,
    facilityId: facility.id,
    occurredAt: now,
    actor: session.account,
  });
  if (path === 'clinical/prescriptions') {
    const encounterId = body['encounterId'];
    const encounter =
      typeof encounterId === 'string' ? await db.encounters.get(encounterId) : undefined;
    if (
      encounter?.facilityId !== facility.id ||
      encounter.practitionerId !== session.facilityAccess[facility.id].practitionerId
    ) {
      throw new ApiError(404, 'Encounter not found.');
    }
    if (encounter.signedAt) throw new ApiError(409, 'This consultation has been signed.');
    const product = products.find((item) => item.id === body['productId']);
    const quantity = Number(body['quantity']);
    if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > 30)
      throw new ApiError(422, 'Select a medication and a quantity from 1 to 30.');
    if (
      await db.prescriptions
        .where('encounterId')
        .equals(encounter.id)
        .filter((row) => row.productId === product.id)
        .first()
    ) {
      throw new ApiError(409, 'This medication already appears on the consultation prescription.');
    }
    const id = crypto.randomUUID();
    await db.prescriptions.add({
      id,
      facilityId: facility.id,
      encounterId: encounter.id,
      patientId: encounter.patientId,
      practitionerId: encounter.practitionerId,
      productId: product.id,
      quantity,
      status: 'Draft',
      createdAt: now,
    });
    return event('PrescriptionDrafted', id);
  }
  const id = body['prescriptionId'];
  const prescription = typeof id === 'string' ? await db.prescriptions.get(id) : undefined;
  if (prescription?.facilityId !== facility.id) throw new ApiError(404, 'Prescription not found.');
  if (path === 'clinical/prescriptions/sign') {
    if (prescription.practitionerId !== session.facilityAccess[facility.id].practitionerId)
      throw new ApiError(403, 'Only the prescribing clinician can sign this prescription.');
    if (prescription.status !== 'Draft')
      throw new ApiError(409, 'Only a draft prescription can be signed.');
    await db.prescriptions.update(prescription.id, {
      status: 'Signed',
      signedAt: now,
      signedBy: session.account,
    });
    return event('PrescriptionSigned', prescription.id);
  }
  if (prescription.status !== 'Signed' && prescription.status !== 'Partially dispensed')
    throw new ApiError(409, 'Only a signed prescription with units remaining can be filled.');
  const filled = quantityDispensed(prescription);
  const remaining = prescription.quantity - filled;
  const explicitQuantity = body['quantity'];
  const quantity = explicitQuantity === undefined ? remaining : explicitQuantity;
  const expected = body['expectedDispensedQuantity'];
  if ((explicitQuantity !== undefined || filled > 0) && expected !== filled)
    throw new ApiError(409, 'The dispensed quantity changed. Reopen the prescription.');
  if (
    typeof quantity !== 'number' ||
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > remaining
  )
    throw new ApiError(422, 'Enter a dispensing quantity within the prescription balance.');
  const [patient, encounter] = await Promise.all([
    db.patients.get(prescription.patientId),
    db.encounters.get(prescription.encounterId),
  ]);
  if (
    patient?.tenantId !== facility.tenantId ||
    encounter?.facilityId !== facility.id ||
    encounter.patientId !== patient.id ||
    encounter.practitionerId !== prescription.practitionerId
  )
    throw new ApiError(409, 'The signed prescription cannot be linked to this patient and visit.');
  const lot = typeof body['lotId'] === 'string' ? await db.stockLots.get(body['lotId']) : undefined;
  if (lot?.facilityId !== facility.id || lot.productId !== prescription.productId)
    throw new ApiError(404, 'Stock lot is unavailable for this medication.');
  const day = dayInIndia(now);
  if (lot.expiresOn < day) throw new ApiError(409, 'This stock lot has expired.');
  const { onHand } = stockBalance(await movementsForLot(lot));
  if (onHand < quantity) throw new ApiError(409, 'This stock lot has insufficient quantity.');
  const product = products.find((item) => item.id === prescription.productId);
  if (!product) throw new ApiError(422, 'Medication catalogue entry is unavailable.');
  const invoiceId = crypto.randomUUID();
  await db.stockLots.update(lot.id, { onHand: onHand - quantity });
  await db.stockMovements.add({
    id: crypto.randomUUID(),
    lotId: lot.id,
    facilityId: facility.id,
    prescriptionId: prescription.id,
    kind: 'Dispensed',
    quantity: -quantity,
    invoiceId,
    at: now,
    actor: session.account,
  });
  await db.invoices.add({
    id: invoiceId,
    facilityId: facility.id,
    patientId: prescription.patientId,
    encounterId: prescription.encounterId,
    day,
    prescriptionId: prescription.id,
    lines: [{ description: product.name, unitMinor: product.unitMinor, quantity }],
  });
  const fulfilled: Partial<Prescription> = {
    status: quantity === remaining ? 'Dispensed' : 'Partially dispensed',
    lotId: prescription.lotId ?? lot.id,
    invoiceId: prescription.invoiceId ?? invoiceId,
    dispensedAt: now,
    dispensedQuantity: filled + quantity,
  };
  await db.prescriptions.update(prescription.id, fulfilled);
  return event('PrescriptionDispensed', prescription.id);
}
