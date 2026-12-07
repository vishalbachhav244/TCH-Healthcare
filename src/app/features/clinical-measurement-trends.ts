import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { Api } from '../core/api';
import { facilityQuery } from '../core/query';
import { SessionStore } from '../core/session';
import {
  healthMetrics,
  healthPeriods,
  readingsInPeriod,
  readingValue,
} from '../domain/health-measurements';
import { shiftDay } from '../domain/operations';
import { HealthTrendChart } from './health-trend-chart';

@Component({
  selector: 'tc-clinical-measurement-trends',
  imports: [DatePipe, NgIcon, HealthTrendChart],
  templateUrl: './clinical-measurement-trends.html',
  styleUrl: './clinical-measurement-trends.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClinicalMeasurementTrends {
  readonly encounterId = input.required<string>();
  private readonly store = inject(SessionStore);
  private readonly api = inject(Api);
  protected readonly open = signal(false);
  protected readonly refresh = signal(0);
  protected readonly metrics = healthMetrics;
  protected readonly periods = healthPeriods;
  protected readonly metric = signal<(typeof healthMetrics)[number]>(healthMetrics[0]);
  protected readonly period = signal<(typeof healthPeriods)[number]>(30);
  protected readonly readingValue = readingValue;
  protected readonly result = facilityQuery(
    computed(() => ({
      token: this.store.session()?.token ?? '',
      facility: this.open() ? (this.store.facility()?.id ?? '') : '',
      encounterId: this.encounterId(),
      refresh: this.refresh(),
    })),
    ({ token, facility, encounterId }) =>
      this.api.clinicalMeasurements(token, facility, encounterId),
  );
  protected readonly trend = computed(() => {
    const state = this.result();
    if (state.state !== 'ready') return undefined;
    const start = shiftDay(state.data.asOf, 1 - this.period());
    const readings = readingsInPeriod(state.data, this.metric().id, this.period());
    return {
      start,
      end: state.data.asOf,
      readings,
      latest: readings.at(-1),
      newestFirst: [...readings].reverse(),
    };
  });

  protected selectMetric(id: string) {
    const metric = this.metrics.find((item) => item.id === id);
    if (metric) this.metric.set(metric);
  }

  protected selectPeriod(value: string) {
    const days = this.periods.find((item) => String(item) === value);
    if (days) this.period.set(days);
  }
}
