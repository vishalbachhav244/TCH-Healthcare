import { DatePipe, DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { Api } from '../core/api';
import { facilityQuery } from '../core/query';
import { SessionStore } from '../core/session';
import {
  healthMetrics,
  healthPeriods,
  readingsInPeriod,
  readingValue,
  type HealthMetric,
  type HealthPeriod,
} from '../domain/health-measurements';
import { shiftDay } from '../domain/operations';
import { HealthTrendChart } from './health-trend-chart';

@Component({
  selector: 'tc-patient-trends',
  imports: [DatePipe, DecimalPipe, NgTemplateOutlet, NgIcon, RouterLink, HealthTrendChart],
  templateUrl: './patient-trends.html',
  styleUrl: './patient-trends.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientTrends {
  readonly preview = input(false);
  private readonly api = inject(Api);
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.queryParamMap);
  protected readonly metrics = healthMetrics;
  protected readonly periods = healthPeriods;
  protected readonly readingValue = readingValue;
  protected readonly reload = signal(0);
  protected readonly result = facilityQuery(
    computed(() => ({
      token: this.session.session()?.token ?? '',
      facility: this.session.facility()?.id ?? '',
      reload: this.reload(),
    })),
    ({ token, facility }) => this.api.portalMeasurements(token, facility),
  );
  protected readonly metric = computed(
    () => this.metrics.find(({ id }) => id === this.params()?.get('metric')) ?? this.metrics[0],
  );
  protected readonly period = computed(
    () => this.periods.find((days) => String(days) === this.params()?.get('days')) ?? 30,
  );
  protected readonly detail = computed(() => {
    const state = this.result();
    if (state.state !== 'ready') return undefined;
    const readings = readingsInPeriod(state.data, this.metric().id, this.period());
    return {
      readings,
      latest: readings.at(-1),
      average: readings.length
        ? readings.reduce((sum, reading) => sum + reading.value, 0) / readings.length
        : undefined,
      history: [...readings].reverse(),
      start: shiftDay(state.data.asOf, 1 - this.period()),
      end: state.data.asOf,
      hasHistory: state.data.readings.some(({ metric }) => metric === this.metric().id),
    };
  });
  protected readonly highlights = computed(() => {
    const state = this.result();
    if (state.state !== 'ready') return [];
    const featured: readonly HealthMetric[] = ['glucose', 'pulse', 'pressure'];
    return this.metrics
      .filter(({ id }) => featured.includes(id))
      .map((metric) => {
        const readings = readingsInPeriod(state.data, metric.id, 30);
        return {
          ...metric,
          readings,
          latest: state.data.readings
            .filter((item) => item.metric === metric.id)
            .sort((a, b) => b.day.localeCompare(a.day) || b.id.localeCompare(a.id))[0],
          start: shiftDay(state.data.asOf, -29),
          end: state.data.asOf,
        };
      });
  });

  protected selectMetric(metric: HealthMetric) {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { metric },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected selectPeriod(days: HealthPeriod) {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { days },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }
}
