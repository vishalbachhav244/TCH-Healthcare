import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Api, errorMessage } from '../core/api';
import { facilityQuery } from '../core/query';
import { SessionStore } from '../core/session';
import {
  outpatientNoteFields,
  outpatientVitalFields,
  type OutpatientChart,
} from '../domain/outpatient-chart';
import { quickNotes, type VisitBrief } from '../domain/clinical-day';

@Component({
  selector: 'tc-outpatient-chart',
  imports: [DatePipe, ReactiveFormsModule],
  templateUrl: './outpatient-chart.html',
  styles: 'dd { overflow-wrap: anywhere; white-space: pre-wrap; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OutpatientChartPanel {
  readonly encounterId = input.required<string>();
  readonly editing = model(false);
  readonly brief = input<VisitBrief>();
  protected readonly quick = quickNotes;
  protected readonly phraseGroups = {
    chiefConcern: 'concern',
    assessment: 'findings',
    plan: 'next steps',
  };
  private readonly api = inject(Api);
  private readonly store = inject(SessionStore);
  private readonly forms = inject(FormBuilder);
  private readonly refresh = signal(0);
  private readonly draftVersion = signal(0);
  protected readonly noteFields = outpatientNoteFields;
  protected readonly vitalFields = outpatientVitalFields;
  protected readonly writable = computed(() => this.store.writeAllowed('clinical'));
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly notice = signal('');
  protected readonly form = this.forms.group({
    notes: this.forms.nonNullable.group({ chiefConcern: '', assessment: '', plan: '' }),
    vitals: this.forms.group({
      temperature: this.forms.control<number | null>(null),
      pulse: this.forms.control<number | null>(null),
      systolic: this.forms.control<number | null>(null),
      diastolic: this.forms.control<number | null>(null),
    }),
  });
  private readonly scope = computed(() => ({
    facility: this.store.facility()?.id ?? '',
    token: this.store.session()?.token ?? '',
    encounterId: this.encounterId(),
    refresh: this.refresh(),
  }));
  protected readonly data = facilityQuery(
    this.scope,
    ({ token, facility, encounterId }) => this.api.outpatientChart(token, facility, encounterId),
    undefined,
    true,
  );

  constructor() {
    effect(() => {
      const state = this.data();
      if (state.state === 'ready' && !state.data.editable && this.editing())
        this.editing.set(false);
    });
  }

  protected retry() {
    this.refresh.update((value) => value + 1);
  }

  protected toggleEditor(chart: OutpatientChart | null) {
    if (this.busy()) return;
    this.error.set('');
    this.notice.set('');
    if (!this.editing()) {
      this.form.controls.notes.reset(chart?.notes);
      this.form.controls.vitals.reset(chart?.vitals);
      this.draftVersion.set(chart?.version ?? 0);
      const brief = this.brief();
      if (!chart && brief) {
        // A first note starts from what the desk recorded; the clinician reviews and saves it.
        const { temperature, pulse, systolic, diastolic } = brief.vitals;
        this.form.controls.notes.patchValue({
          chiefConcern: `${brief.reason}, ${brief.since}`,
        });
        this.form.controls.vitals.patchValue({ temperature, pulse, systolic, diastolic });
      }
    }
    this.editing.update((value) => !value);
  }

  protected addPhrase(key: keyof typeof quickNotes, phrase: string) {
    const control = this.form.controls.notes.controls[key];
    if (!control.value.includes(phrase))
      control.setValue(control.value ? `${control.value} ${phrase}` : phrase);
  }

  protected async save(trigger: HTMLButtonElement) {
    if (this.form.invalid || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    const { token, facility, encounterId } = this.scope();
    try {
      await this.api.saveOutpatientChart(token, facility, {
        encounterId,
        expectedVersion: this.draftVersion(),
        ...this.form.getRawValue(),
      });
      this.editing.set(false);
      this.notice.set('Visit chart saved.');
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
      if (!this.editing()) trigger.focus();
    }
  }
}
