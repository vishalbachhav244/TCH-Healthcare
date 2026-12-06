import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { Api } from '../core/api';
import { facilityQuery } from '../core/query';
import { SessionStore } from '../core/session';
import { dayInIndia } from '../domain/operations';
import { timelineCategories, type TimelineEvent } from '../domain/timeline';

@Component({
  selector: 'tc-patient-timeline',
  imports: [DatePipe, ReactiveFormsModule],
  templateUrl: './patient-timeline.html',
  styles: `
    :host {
      display: block;
    }
    .filters {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
      gap: 12px;
      margin-block: 14px;
    }
    .filters label {
      margin: 0;
    }
    .date-group {
      margin-block: 16px 5px;
      color: var(--muted);
    }
    .event {
      border-block-end: 1px solid var(--line);
      padding: 9px 0;
    }
    .event summary {
      min-block-size: 44px;
      padding: 9px 0;
    }
    .event p {
      margin-inline-start: 1rem;
    }
    .meta {
      color: var(--muted);
      display: block;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientTimeline {
  readonly encounterId = input<string>();
  private readonly api = inject(Api);
  private readonly store = inject(SessionStore);
  protected readonly reload = signal(0);
  protected readonly category = new FormControl('', { nonNullable: true });
  protected readonly doctor = new FormControl('', { nonNullable: true });
  protected readonly specialty = new FormControl('', { nonNullable: true });
  protected readonly start = new FormControl('', { nonNullable: true });
  protected readonly end = new FormControl('', { nonNullable: true });
  private readonly selectedCategory = toSignal(this.category.valueChanges, { initialValue: '' });
  private readonly selectedDoctor = toSignal(this.doctor.valueChanges, { initialValue: '' });
  private readonly selectedSpecialty = toSignal(this.specialty.valueChanges, { initialValue: '' });
  private readonly startsOn = toSignal(this.start.valueChanges, { initialValue: '' });
  private readonly endsOn = toSignal(this.end.valueChanges, { initialValue: '' });
  private readonly scope = computed(() => ({
    facility: this.store.facility()?.id ?? '',
    token: this.store.session()?.token ?? '',
    encounterId: this.encounterId(),
    reload: this.reload(),
  }));
  protected readonly state = facilityQuery(this.scope, ({ token, facility, encounterId }) =>
    this.api.timeline(token, facility, encounterId),
  );
  protected readonly categories = timelineCategories;
  protected readonly doctors = computed(() => {
    const state = this.state();
    if (state.state !== 'ready') return [];
    return [...new Set(state.data.flatMap((row) => (row.clinician ? [row.clinician] : [])))].sort();
  });
  protected readonly specialties = computed(() => {
    const state = this.state();
    if (state.state !== 'ready') return [];
    return [...new Set(state.data.flatMap((row) => (row.specialty ? [row.specialty] : [])))].sort();
  });
  protected readonly groups = computed(() => {
    const state = this.state();
    const category = this.selectedCategory();
    const doctor = this.selectedDoctor();
    const specialty = this.selectedSpecialty();
    const start = this.startsOn();
    const end = this.endsOn();
    const groups = new Map<string, TimelineEvent[]>();
    if (state.state !== 'ready') return [];
    for (const event of state.data) {
      const day = dayInIndia(event.at);
      if (
        (category && event.category !== category) ||
        (doctor && event.clinician !== doctor) ||
        (specialty && event.specialty !== specialty) ||
        (start && day < start) ||
        (end && day > end)
      )
        continue;
      const group = groups.get(day) ?? [];
      group.push(event);
      groups.set(day, group);
    }
    return [...groups].map(([day, events]) => ({ day, events }));
  });
}
