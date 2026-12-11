import type { Invoice, InvoiceAmounts } from './operations';

export interface BillingAdjustment {
  id: string;
  facilityId: string;
  patientId: string;
  invoiceId?: string;
  kind: 'Discount' | 'Deposit' | 'Deposit applied';
  amountMinor: number;
  reason: string;
  at: number;
  by: string;
}

export interface InvoiceStatement extends InvoiceAmounts {
  invoice: Invoice;
  facility: string;
  patient: { id: string; name: string };
  payments: { id: string; day: string; amountMinor: number }[];
  adjustments: BillingAdjustment[];
  /** Advance money held for this patient that has not been used. */
  depositHeldMinor: number;
}
