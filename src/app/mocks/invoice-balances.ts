import {
  dayInIndia,
  invoiceTotal,
  type Invoice,
  type InvoiceAmounts,
  type Payment,
  type Tender,
} from '../domain/operations';
import { openInsuranceClaim } from '../domain/insurance';
import { db } from './database';
import { ApiError } from './access';
import { requireOpenCollectionDay } from './finance';

export async function settleInvoiceBalance(
  invoice: Invoice,
  simulation?: { expectedBalanceMinor: number },
  requestedMinor?: number,
  tender?: Tender,
) {
  const { balanceMinor, insurancePending } = (await invoiceBalances([invoice])).get(invoice.id)!;
  if (insurancePending)
    throw new ApiError(409, 'Patient settlement is on hold while insurance is pending.');
  if (balanceMinor <= 0) throw new ApiError(409, 'This invoice has no outstanding balance.');
  if (simulation && balanceMinor !== simulation.expectedBalanceMinor)
    throw new ApiError(409, 'The balance changed. Reopen the bill to review the current balance.');
  const amountMinor = requestedMinor ?? balanceMinor;
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0)
    throw new ApiError(422, 'Enter a positive payment amount.');
  if (amountMinor > balanceMinor)
    throw new ApiError(409, 'The payment exceeds the current outstanding balance.');
  const day = dayInIndia();
  await requireOpenCollectionDay(invoice.facilityId, day);
  const payment: Payment = {
    id: crypto.randomUUID(),
    invoiceId: invoice.id,
    day,
    amountMinor,
    ...(simulation ? { origin: 'Portal simulation' } : {}),
    ...(tender ? { tender } : {}),
  };
  await db.payments.add(payment);
  return payment;
}

export async function invoiceBalances(invoices: readonly Invoice[]) {
  const invoiceIds = invoices.map((invoice) => invoice.id);
  const [payments, movements, refunds, claims, adjustments] = await Promise.all([
    db.payments.where('invoiceId').anyOf(invoiceIds).toArray(),
    db.stockMovements.where('invoiceId').anyOf(invoiceIds).toArray(),
    db.refundDecisions.where('invoiceId').anyOf(invoiceIds).toArray(),
    db.insuranceClaims.where('invoiceId').anyOf(invoiceIds).toArray(),
    db.billingAdjustments.where('invoiceId').anyOf(invoiceIds).toArray(),
  ]);
  const byId = new Map(invoices.map((invoice) => [invoice.id, invoice]));
  const amounts = new Map(
    invoices.map((invoice): [string, InvoiceAmounts] => {
      const totalMinor = invoiceTotal(invoice);
      return [
        invoice.id,
        { totalMinor, balanceMinor: totalMinor, creditedMinor: 0, reviewMinor: 0 },
      ];
    }),
  );
  for (const payment of payments) {
    const invoice = amounts.get(payment.invoiceId);
    if (invoice) invoice.balanceMinor -= payment.amountMinor;
  }
  // Discounts and applied advances reduce what is still owed; neither is new money received.
  for (const adjustment of adjustments) {
    const invoice = amounts.get(adjustment.invoiceId ?? '');
    if (invoice) invoice.balanceMinor -= adjustment.amountMinor;
  }
  const decided = new Map(refunds.map((decision) => [decision.movementId, decision]));
  for (const move of movements) {
    if (move.kind !== 'Patient return') continue;
    const invoice = byId.get(move.invoiceId);
    const totals = amounts.get(move.invoiceId);
    if (
      !totals ||
      invoice?.facilityId !== move.facilityId ||
      invoice.prescriptionId !== move.prescriptionId
    )
      continue;
    totals.creditedMinor += move.creditMinor;
    totals.balanceMinor -= move.creditMinor;
    const decision = decided.get(move.id);
    if (decision?.facilityId === invoice.facilityId && decision.invoiceId === invoice.id) {
      if (decision.amountMinor)
        totals.refundedMinor = (totals.refundedMinor ?? 0) + decision.amountMinor;
    } else {
      totals.reviewMinor += move.reviewMinor;
    }
  }
  for (const claim of claims) {
    const invoice = byId.get(claim.invoiceId);
    const totals = amounts.get(claim.invoiceId);
    if (
      invoice?.facilityId === claim.facilityId &&
      invoice.patientId === claim.patientId &&
      totals &&
      openInsuranceClaim(claim)
    )
      totals.insurancePending = true;
  }
  return amounts;
}
