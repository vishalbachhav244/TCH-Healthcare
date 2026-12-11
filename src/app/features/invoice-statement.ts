import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Api, errorMessage } from '../core/api';
import { facilityQuery } from '../core/query';
import { SessionStore } from '../core/session';
import { Rupees } from '../design-system/format';

/** The patient's copy of a bill, with discounts and advance money. */
@Component({
  selector: 'tc-invoice-statement',
  imports: [DatePipe, ReactiveFormsModule, Rupees],
  templateUrl: './invoice-statement.html',
  styleUrl: './invoice-statement.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvoiceStatementPanel {
  readonly invoiceId = input.required<string>();
  private readonly api = inject(Api);
  protected readonly store = inject(SessionStore);
  protected readonly amount = new FormControl('', { nonNullable: true });
  protected readonly reason = new FormControl('', { nonNullable: true });
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  private readonly reload = signal(0);
  private readonly params = computed(() => ({
    facility: this.store.facility()?.id ?? '',
    token: this.store.session()?.token ?? '',
    invoiceId: this.invoiceId(),
    reload: this.reload(),
  }));
  protected readonly data = facilityQuery(
    this.params,
    ({ facility, token, invoiceId }) => this.api.invoiceStatement(token, facility, invoiceId),
    undefined,
    true,
  );

  protected print() {
    window.print();
  }

  protected async send(path: string) {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    const { token, facility, invoiceId } = this.params();
    try {
      await this.api.execute(path, token, facility, {
        invoiceId,
        amount: this.amount.value,
        reason: this.reason.value,
      });
      this.amount.reset();
      this.reason.reset();
      this.reload.update((value) => value + 1);
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
