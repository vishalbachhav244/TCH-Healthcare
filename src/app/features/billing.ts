import { tenderTypes } from '../domain/operations';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
  type ElementRef,
} from '@angular/core';
import {
  FormControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Ring } from '../design-system/ring';
import { NgIcon } from '@ng-icons/core';
import { Api, errorMessage } from '../core/api';
import { facilityQuery } from '../core/query';
import { SessionStore } from '../core/session';
import { Rupees, StatusTone } from '../design-system/format';
import { dayInIndia, invoiceStatus, type InvoiceRow } from '../domain/operations';
import { InvoiceStatementPanel } from './invoice-statement';
import { InpatientBilling } from './inpatient-billing';

@Component({
  imports: [
    InvoiceStatementPanel,
    Ring,
    InpatientBilling,
    NgIcon,
    ReactiveFormsModule,
    Rupees,
    StatusTone,
  ],
  templateUrl: './billing.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Billing {
  private readonly api = inject(Api);
  private readonly invoiceView = viewChild<ElementRef<HTMLButtonElement>>('invoiceView');
  protected readonly store = inject(SessionStore);
  protected readonly invoiceStatus = invoiceStatus;
  protected readonly settings = signal<Awaited<ReturnType<Api['invoiceOptions']>> | undefined>(
    undefined,
  );
  protected readonly selected = signal<InvoiceRow | undefined>(undefined);
  protected readonly search = signal('');
  protected readonly statusFilter = signal('');
  protected readonly limit = signal(20);
  protected readonly statusChoices = [
    'Outstanding',
    'Partially paid',
    'Paid',
    'Insurance pending',
    'Review needed',
    'Credited',
  ];
  protected shown(rows: InvoiceRow[]) {
    const term = this.search().trim().toLowerCase();
    return rows.filter(
      (row) =>
        (!this.statusFilter() || invoiceStatus(row) === this.statusFilter()) &&
        (!term || (row.patient.name + ' ' + row.patient.id).toLowerCase().includes(term)),
    );
  }
  protected readonly tenders = tenderTypes;
  protected readonly tender = new FormControl('Cash', { nonNullable: true });
  protected readonly settlementAmount = new FormControl<number | null>(null, Validators.required);
  protected readonly day = signal(dayInIndia());
  protected readonly mode = signal<'invoices' | 'inpatient'>('invoices');
  protected readonly inpatientAllowed = computed(
    () => this.store.facility()?.inpatient && this.store.writeAllowed('billing'),
  );
  protected readonly showInpatient = computed(
    () => this.inpatientAllowed() && this.mode() === 'inpatient',
  );
  protected readonly reload = signal(0);
  protected readonly viewing = signal('');
  protected readonly message = signal('');
  protected readonly error = signal('');
  protected readonly busy = signal(false);
  protected readonly form = inject(NonNullableFormBuilder).group({
    encounterId: ['', Validators.required],
    service: ['', Validators.required],
  });
  private readonly params = computed(() => ({
    facility: this.store.facility()?.id ?? '',
    token: this.store.session()?.token ?? '',
    day: this.day(),
    reload: this.reload(),
  }));
  protected readonly data = facilityQuery(this.params, ({ token, facility, day }) =>
    this.api.invoices(token, facility, day),
  );
  protected readonly totals = computed(() => {
    const response = this.data();
    const rows = response.state === 'ready' ? response.data : [];
    return rows.reduce(
      (acc, row) => ({
        total: acc.total + row.totalMinor,
        due: acc.due + row.balanceMinor,
        count: acc.count + 1,
      }),
      { total: 0, due: 0, count: 0 },
    );
  });

  protected async newInvoice(dialog: HTMLDialogElement) {
    const { token, facility } = this.params();
    this.form.reset();
    this.settings.set(undefined);
    this.error.set('');
    dialog.showModal();
    try {
      this.settings.set(await this.api.invoiceOptions(token, facility, dayInIndia()));
    } catch (error) {
      this.error.set(errorMessage(error));
    }
  }

  protected inpatientIssued() {
    this.day.set(dayInIndia());
    this.mode.set('invoices');
    this.message.set('Inpatient invoice issued.');
    this.invoiceView()?.nativeElement.focus();
  }

  protected openPayment(row: InvoiceRow, dialog: HTMLDialogElement) {
    this.error.set('');
    this.selected.set(row);
    this.settlementAmount.reset(row.balanceMinor / 100);
    this.tender.reset();
    dialog.showModal();
  }

  protected create(dialog: HTMLDialogElement) {
    if (this.form.invalid) {
      this.error.set('Choose an encounter and service.');
      return;
    }
    return this.save('billing/invoices', this.form.getRawValue(), 'Invoice issued.', dialog);
  }

  protected settle(dialog: HTMLDialogElement) {
    const selected = this.selected();
    const amount = this.settlementAmount.value;
    const minor = Math.round((amount ?? 0) * 100);
    if (
      !selected ||
      !amount ||
      Math.abs(amount * 100 - minor) > 1e-6 ||
      minor < 1 ||
      minor > selected.balanceMinor
    ) {
      this.error.set('Enter a payment amount up to the outstanding balance.');
      return undefined;
    }
    return this.save(
      'billing/payments',
      { invoiceId: selected.invoice.id, amountMinor: String(minor), tender: this.tender.value },
      'Local settlement recorded.',
      dialog,
    );
  }

  private async save(
    path: string,
    payload: Record<string, string>,
    message: string,
    dialog: HTMLDialogElement,
  ) {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.message.set('');
    const { token, facility } = this.params();
    try {
      await this.api.execute(path, token, facility, payload);
      this.message.set(message);
      dialog.close();
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
