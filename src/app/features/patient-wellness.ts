import { DatePipe, DecimalPipe, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { Api, errorMessage } from '../core/api';
import { facilityQuery } from '../core/query';
import { SessionStore } from '../core/session';
import { dayInIndia, shiftDay } from '../domain/operations';
import {
  defaultGoals,
  goalMetrics,
  metricKeys,
  metrics,
  type Metric,
  type WellnessChange,
  type WellnessEntry,
} from '../domain/wellness';

const periods = [
  { label: 'D', name: 'Day', days: 1 },
  { label: 'W', name: 'Week', days: 7 },
  { label: 'M', name: 'Month', days: 30 },
  { label: '6M', name: 'Six months', days: 183 },
  { label: 'Y', name: 'Year', days: 365 },
] as const;

@Component({
  selector: 'tc-patient-wellness',
  imports: [DatePipe, DecimalPipe, NgIcon, NgTemplateOutlet, ReactiveFormsModule],
  templateUrl: './patient-wellness.html',
  styleUrl: './patient-wellness.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientWellness {
  readonly view = input.required<'summary' | 'health' | 'activity'>();
  readonly selection = input<Metric>();
  readonly measurementOpened = output<Metric>();
  readonly listOpened = output<void>();
  private readonly api = inject(Api);
  private readonly store = inject(SessionStore);
  protected readonly metrics = metrics;
  protected readonly goalMetrics = goalMetrics;
  protected readonly metricKeys = metricKeys;
  protected readonly periods = periods;
  protected readonly today = dayInIndia();
  protected readonly reload = signal(0);
  protected readonly search = signal('');
  protected readonly days = signal<number>(7);
  protected readonly focusedReading = signal<WellnessEntry | undefined>(undefined);
  protected readonly pins = signal<Metric[]>([]);
  protected readonly edit = signal<'entry' | 'goals' | 'pins'>('entry');
  protected readonly error = signal('');
  protected readonly notice = signal('');
  protected readonly saving = signal(false);
  private version = 0;
  private editorScope?: { token: string; facility: string };
  private readonly scope = computed(() => ({
    token: this.store.session()?.token ?? '',
    facility: this.store.facility()?.id ?? '',
    reload: this.reload(),
  }));
  protected readonly data = facilityQuery(
    this.scope,
    ({ token, facility }) => this.api.wellness(token, facility),
    undefined,
    true,
  );
  protected readonly entryForm = new FormGroup({
    day: new FormControl(this.today, { nonNullable: true, validators: Validators.required }),
    value: new FormControl<number | null>(null, Validators.required),
    secondary: new FormControl<number | null>(null),
  });
  protected readonly goalsForm = new FormGroup({
    steps: new FormControl<number | null>(null, Validators.required),
    movement: new FormControl<number | null>(null, Validators.required),
    distance: new FormControl<number | null>(null, Validators.required),
  });
  protected readonly entries = computed(() => {
    const data = this.data();
    return data.state === 'ready'
      ? [...data.data.entries].sort((a, b) => b.day.localeCompare(a.day))
      : [];
  });
  protected readonly latest = computed(() => {
    const list = this.entries();
    return new Map(
      metricKeys.flatMap((key) => {
        const entry = list.find((row) => row.metric === key);
        return entry ? [[key, entry] as const] : [];
      }),
    );
  });
  protected readonly options = computed(() =>
    metricKeys.filter((metric) =>
      metrics[metric].name.toLowerCase().includes(this.search().trim().toLowerCase()),
    ),
  );
  protected readonly readings = computed(() => {
    const since = shiftDay(this.today, 1 - this.days());
    return this.entries().filter((row) => row.metric === this.chartMetric() && row.day >= since);
  });
  protected readonly chartMetric = computed(() => this.selection() ?? 'steps');
  protected readonly chart = computed(() => {
    const rows = [...this.readings()].reverse();
    const days = this.days();
    const metric = this.chartMetric();
    const bars =
      metric === 'steps' || metric === 'distance' || metric === 'movement' || metric === 'sleep';
    const values = rows.flatMap((row) =>
      row.secondary === undefined ? [row.value] : [row.value, row.secondary],
    );
    const max = Math.max(1, ...values);
    const min = bars ? 0 : Math.min(max - 1, ...values);
    const y = (value: number) => 112 - ((value - min) / (max - min)) * 96;
    const today = Date.parse(this.today);
    const points = rows.map((row) => {
      const offset = days - 1 - Math.round((today - Date.parse(row.day)) / 86_400_000);
      return {
        row,
        x: days === 1 ? 180 : 18 + (offset * 324) / (days - 1),
        y: y(row.value),
        second: row.secondary === undefined ? undefined : y(row.secondary),
      };
    });
    return {
      bars,
      min,
      max,
      points,
      width: Math.max(1, Math.min(22, 285 / days)),
      start: shiftDay(this.today, 1 - days),
    };
  });
  protected readonly activity = computed(() => {
    const state = this.data();
    const goals = state.state === 'ready' ? state.data.goals : defaultGoals;
    return goalMetrics.map((metric, i) => {
      const row = this.entries().find(
        (entry) => entry.metric === metric && entry.day === this.today,
      );
      return {
        metric,
        row,
        goal: goals[metric],
        radius: 49 - i * 13,
        tone: ['violet', 'orange', 'teal'][i],
        progress: Math.min(100, ((row?.value ?? 0) / goals[metric]) * 100),
      };
    });
  });

  protected choosePeriod(days: number) {
    this.days.set(days);
    this.focusedReading.set(undefined);
  }

  protected open(dialog: HTMLDialogElement, edit: 'entry' | 'goals' | 'pins') {
    const state = this.data();
    if (state.state !== 'ready') return;
    this.error.set('');
    this.notice.set('');
    this.edit.set(edit);
    this.version = state.data.version;
    this.editorScope = this.scope();
    const existing = this.entries().find(
      (row) =>
        row.metric === this.selection() &&
        row.day === this.today &&
        row.source === 'Entered by you',
    );
    this.entryForm.reset({
      day: this.today,
      value: existing?.value,
      secondary: existing?.secondary,
    });
    this.goalsForm.reset(state.data.goals);
    this.pins.set([...state.data.pins]);
    dialog.showModal();
  }

  protected togglePin(metric: Metric) {
    this.pins.update((pins) =>
      pins.includes(metric)
        ? pins.filter((pin) => pin !== metric)
        : pins.length < 6
          ? [...pins, metric]
          : pins,
    );
  }

  protected movePin(index: number, offset: number) {
    this.pins.update((pins) => {
      const list = [...pins];
      const next = index + offset;
      if (next < 0 || next >= list.length) return pins;
      [list[index], list[next]] = [list[next], list[index]];
      return list;
    });
  }

  protected async save(dialog: HTMLDialogElement) {
    if (this.saving()) return;
    const { token, facility } = this.scope();
    if (this.editorScope?.token !== token || this.editorScope.facility !== facility) {
      this.error.set('Your session or facility changed. Open the editor again.');
      return;
    }
    const version = this.version;
    const mode = this.edit();
    let change: WellnessChange;
    if (mode === 'entry') {
      const { day, value, secondary } = this.entryForm.getRawValue();
      if (value === null || (this.chartMetric() === 'pressure' && secondary === null)) {
        this.error.set('Enter all measurement values.');
        return;
      }
      change = {
        kind: 'entry',
        version,
        entry: { day, metric: this.chartMetric(), value, secondary: secondary ?? undefined },
      };
    } else if (mode === 'goals') {
      const { steps, movement, distance } = this.goalsForm.getRawValue();
      if (steps === null || movement === null || distance === null) {
        this.error.set('Enter each activity goal.');
        return;
      }
      change = { kind: 'goals', version, goals: { steps, movement, distance } };
    } else {
      change = { kind: 'pins', version, pins: this.pins() };
    }
    this.saving.set(true);
    this.error.set('');
    try {
      await this.api.updateWellness(token, facility, change);
      dialog.close();
      this.notice.set(
        mode === 'entry'
          ? 'Measurement saved.'
          : mode === 'goals'
            ? 'Activity goals saved.'
            : 'Pinned measurements updated.',
      );
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }
}
