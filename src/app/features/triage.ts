import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { Api, errorMessage } from '../core/api';
import { facilityQuery } from '../core/query';
import { SessionStore } from '../core/session';
import type { TriageRow } from '../domain/opd';

const fields = [
  'reason',
  'since',
  'symptoms',
  'medicines',
  'note',
  'temperature',
  'pulse',
  'systolic',
  'diastolic',
  'oxygen',
  'weight',
] as const;

@Component({
  imports: [DatePipe, NgIcon, ReactiveFormsModule],
  templateUrl: './triage.html',
  styleUrl: './triage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TriagePage {
  private readonly api = inject(Api);
  private readonly store = inject(SessionStore);
  private readonly sheet = viewChild<ElementRef<HTMLDialogElement>>('sheet');
  protected readonly selected = signal<TriageRow | undefined>(undefined);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly notice = signal('');
  protected readonly reload = signal(0);
  protected readonly vitals = [
    { key: 'temperature', label: 'Temperature (°C)' },
    { key: 'pulse', label: 'Pulse (bpm)' },
    { key: 'systolic', label: 'Systolic (mmHg)' },
    { key: 'diastolic', label: 'Diastolic (mmHg)' },
    { key: 'oxygen', label: 'Oxygen (%)' },
    { key: 'weight', label: 'Weight (kg)' },
  ] as const;
  protected readonly form = new FormGroup(
    Object.fromEntries(
      fields.map((key) => [key, new FormControl('', { nonNullable: true })]),
    ) as Record<(typeof fields)[number], FormControl<string>>,
  );
  private readonly params = computed(() => ({
    facility: this.store.facility()?.id ?? '',
    token: this.store.session()?.token ?? '',
    reload: this.reload(),
  }));
  protected readonly data = facilityQuery(
    this.params,
    ({ facility, token }) => this.api.triageList(token, facility),
    undefined,
    true,
  );
  protected readonly groups = computed(() => {
    const state = this.data();
    const rows = state.state === 'ready' ? state.data.rows : [];
    return [
      { title: 'To assess', rows: rows.filter((row) => !row.brief) },
      { title: 'Assessed', rows: rows.filter((row) => row.brief) },
    ];
  });

  protected open(row: TriageRow) {
    const brief = row.brief;
    this.selected.set(row);
    this.error.set('');
    this.form.reset(
      brief
        ? {
            reason: brief.reason,
            since: brief.since,
            symptoms: brief.symptoms.join(', '),
            medicines: brief.reportedMedicines.join(', '),
            note: brief.nurseNote,
            temperature: String(brief.vitals.temperature),
            pulse: String(brief.vitals.pulse),
            systolic: String(brief.vitals.systolic),
            diastolic: String(brief.vitals.diastolic),
            oxygen: String(brief.vitals.oxygen),
            weight: String(brief.vitals.weight),
          }
        : undefined,
    );
    this.sheet()?.nativeElement.showModal();
  }

  protected async save() {
    const row = this.selected();
    if (!row || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    const { token, facility } = this.params();
    try {
      await this.api.execute('triage/record', token, facility, {
        appointmentId: row.appointmentId,
        ...this.form.getRawValue(),
      });
      this.notice.set(`Assessment saved for ${row.patient}. The doctor can see it now.`);
      this.reload.update((value) => value + 1);
      this.sheet()?.nativeElement.close();
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
