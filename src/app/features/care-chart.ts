import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Api, errorMessage } from '../core/api';
import { facilityQuery } from '../core/query';
import { SessionStore } from '../core/session';
import {
  dietTypes,
  doseOutcomes,
  frequencies,
  homePlans,
  type CareChart,
} from '../domain/care-chart';
import type { WardRole } from '../domain/ward-care';

/** Diet, inpatient medicines, doses given and the discharge reconciliation. */
@Component({
  selector: 'tc-care-chart',
  imports: [DatePipe, ReactiveFormsModule],
  templateUrl: './care-chart.html',
  styleUrl: './care-chart.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CareChartPanel {
  readonly admissionId = input.required<string>();
  readonly role = input.required<WardRole>();
  private readonly api = inject(Api);
  protected readonly store = inject(SessionStore);
  protected readonly diets = dietTypes;
  protected readonly frequencies = frequencies;
  protected readonly outcomes = doseOutcomes;
  protected readonly homePlans = homePlans;
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly order = new FormGroup({
    name: new FormControl('', { nonNullable: true }),
    dose: new FormControl('', { nonNullable: true }),
    frequency: new FormControl<string>('Once daily', { nonNullable: true }),
  });
  private readonly reload = signal(0);
  private readonly params = computed(() => ({
    facility: this.store.facility()?.id ?? '',
    token: this.store.session()?.token ?? '',
    admissionId: this.admissionId(),
    role: this.role(),
    reload: this.reload(),
  }));
  protected readonly data = facilityQuery(
    this.params,
    ({ facility, token, admissionId, role }) =>
      this.api.careChart(token, facility, admissionId, role),
    undefined,
    true,
  );
  protected readonly physician = computed(() => this.role() === 'inpatient-physician');
  protected readonly writable = computed(() => this.store.writeAllowed(this.role()));

  protected active(chart: CareChart) {
    return chart.medicines.filter((item) => !item.stoppedAt);
  }

  protected doses(chart: CareChart, medicineId: string) {
    return chart.doses.filter((item) => item.medicineId === medicineId).slice(-3);
  }

  protected async addOrder(chart: CareChart) {
    if (await this.send(chart, 'order', this.order.getRawValue())) this.order.reset();
  }

  protected async send(chart: CareChart, action: string, fields: Record<string, string>) {
    if (this.busy()) return false;
    this.busy.set(true);
    this.error.set('');
    const { token, facility, admissionId, role } = this.params();
    try {
      await this.api.execute('ward/care-chart', token, facility, {
        admissionId,
        role,
        action,
        version: String(chart.version),
        ...fields,
      });
      this.reload.update((value) => value + 1);
      return true;
    } catch (error) {
      this.error.set(errorMessage(error));
      return false;
    } finally {
      this.busy.set(false);
    }
  }
}
