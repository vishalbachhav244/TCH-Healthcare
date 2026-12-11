import type { BillingAdjustment, InvoiceStatement } from '../domain/billing-extras';
import type { Facility, Session } from '../domain/operations';
import { ApiError } from './access';
import { db } from './database';
import { invoiceBalances } from './invoice-balances';

async function invoiceAt(facility: Facility, id: unknown) {
  const invoice = typeof id === 'string' ? await db.invoices.get(id) : undefined;
  if (invoice?.facilityId !== facility.id) throw new ApiError(404, 'Invoice not found.');
  return invoice;
}

async function depositHeld(facility: Facility, patientId: string) {
  const rows = await db.billingAdjustments.where('patientId').equals(patientId).toArray();
  return rows
    .filter((row) => row.facilityId === facility.id)
    .reduce(
      (held, row) =>
        row.kind === 'Deposit'
          ? held + row.amountMinor
          : row.kind === 'Deposit applied'
            ? held - row.amountMinor
            : held,
      0,
    );
}

export async function invoiceStatement(
  facility: Facility,
  invoiceId: string,
): Promise<InvoiceStatement> {
  const invoice = await invoiceAt(facility, invoiceId);
  const [amounts, patient, payments, adjustments, held] = await Promise.all([
    invoiceBalances([invoice]),
    db.patients.get(invoice.patientId),
    db.payments.where('invoiceId').equals(invoice.id).toArray(),
    db.billingAdjustments.where('invoiceId').equals(invoice.id).sortBy('at'),
    depositHeld(facility, invoice.patientId),
  ]);
  return {
    ...amounts.get(invoice.id)!,
    invoice,
    facility: facility.name,
    patient: { id: invoice.patientId, name: patient?.name ?? invoice.patientId },
    payments: payments.map(({ id, day, amountMinor }) => ({ id, day, amountMinor })),
    adjustments,
    depositHeldMinor: held,
  };
}

export async function adjustInvoice(
  path: string,
  facility: Facility,
  session: Session,
  payload: Record<string, unknown>,
) {
  const invoice = await invoiceAt(facility, payload['invoiceId']);
  const { balanceMinor, insurancePending } = (await invoiceBalances([invoice])).get(invoice.id)!;
  const reason =
    typeof payload['reason'] === 'string' ? payload['reason'].trim().slice(0, 120) : '';
  const entered = Math.round(Number(payload['amount']) * 100);
  const positive = () => {
    if (!Number.isSafeInteger(entered) || entered <= 0)
      throw new ApiError(422, 'Enter a positive amount.');
    return entered;
  };
  const base = {
    id: crypto.randomUUID(),
    facilityId: facility.id,
    patientId: invoice.patientId,
    at: Date.now(),
    by: session.name,
  };
  let row: BillingAdjustment;
  if (path === 'billing/deposits') {
    row = { ...base, kind: 'Deposit', amountMinor: positive(), reason: reason || 'Advance' };
  } else {
    if (insurancePending)
      throw new ApiError(409, 'This invoice is on hold while insurance is pending.');
    if (balanceMinor <= 0) throw new ApiError(409, 'This invoice has no outstanding balance.');
    if (path === 'billing/discounts') {
      if (!reason) throw new ApiError(422, 'Enter the reason for the discount.');
      if (positive() > balanceMinor)
        throw new ApiError(409, 'The discount exceeds the outstanding balance.');
      row = { ...base, invoiceId: invoice.id, kind: 'Discount', amountMinor: entered, reason };
    } else {
      const held = await depositHeld(facility, invoice.patientId);
      if (held <= 0) throw new ApiError(409, 'There is no advance to apply.');
      row = {
        ...base,
        invoiceId: invoice.id,
        kind: 'Deposit applied',
        amountMinor: Math.min(held, balanceMinor),
        reason: 'Advance applied',
      };
    }
  }
  await db.billingAdjustments.add(row);
  return invoice.id;
}
