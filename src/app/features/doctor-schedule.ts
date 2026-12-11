import { DatePipe } from '@angular/common';
import {
  afterEveryRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  signal,
} from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { Api } from '../core/api';
import { facilityQuery } from '../core/query';
import { SessionStore } from '../core/session';
import { StatusTone } from '../design-system/format';
import type { DoctorVisit } from '../domain/doctor-workspace';
import { dayInIndia } from '../domain/operations';
import { PatientGlancePanel } from './patient-glance';
import { PatientRecordPanel } from './patient-record';

@Component({
  imports: [DatePipe, NgIcon, PatientGlancePanel, StatusTone, PatientRecordPanel],
  template: `
    <h1>Schedule</h1>
    @let state = data();
    @if (state.state === 'loading') {
      <p class="card" role="status">Loading schedule…</p>
    } @else if (state.state === 'error') {
      <p class="card" role="alert">{{ state.message }}</p>
    } @else {
      <div class="week" role="group" aria-label="Days">
        @for (item of state.data.days; track item.day) {
          <button
            type="button"
            [attr.aria-pressed]="item.day === state.data.day"
            [attr.aria-current]="item.day === today ? 'date' : null"
            [attr.data-day]="item.day"
            (click)="day.set(item.day)"
          >
            <span>{{ item.day === today ? 'Today' : (item.day | date: 'EEE') }}</span>
            <strong>{{ item.day | date: 'd' }}</strong>
            <small>{{ item.total }}<span class="sr-only"> appointments</span></small>
          </button>
        }
      </div>
      <h2>{{ state.data.day | date: 'EEEE, d MMMM' }}</h2>
      @for (part of parts(); track part.label) {
        <h3>{{ part.label }}</h3>
        <ul class="card list" [attr.aria-label]="part.label">
          @for (visit of part.visits; track visit.appointmentId) {
            <li>
              <button type="button" class="row" (click)="open(visit, record)">
                <span class="time">{{ visit.time }}</span>
                <span class="main"
                  ><strong>{{ visit.patient }}</strong>
                  <small>{{ visit.reason ?? visit.channel }} · {{ visit.age }} years</small></span
                >
                <span [class]="visit.status | statusTone">{{ visit.status }}</span>
              </button>
            </li>
          }
        </ul>
      } @empty {
        <p class="card">No appointments on this day.</p>
      }
    }
    <dialog #record aria-labelledby="visit-title" (close)="selected.set(undefined)">
      <div class="dialog-head">
        <h2 id="visit-title">{{ selected()?.patient }}</h2>
        <button type="button" class="icon-button" aria-label="Close" (click)="record.close()">
          <ng-icon name="close" />
        </button>
      </div>
      @if (selected(); as visit) {
        <div class="dialog-body">
          <section class="card" aria-label="This visit">
            <p class="meta">{{ visit.time }} · {{ visit.status }} · {{ visit.age }} years</p>
            <strong>{{ visit.reason ?? visit.channel }}</strong>
            @if (visit.note; as note) {
              <p>{{ note.assessment }}</p>
              <p class="meta">Plan: {{ note.plan }}</p>
              <p class="meta">{{ note.vitals }}</p>
            }
          </section>
          @if (visit.encounterId) {
            <tc-patient-glance [encounterId]="visit.encounterId" />
            <tc-patient-record [encounterId]="visit.encounterId" />
          }
        </div>
      }
    </dialog>
  `,
  styleUrl: './doctor-screens.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DoctorSchedulePage {
  private readonly api = inject(Api);
  private readonly store = inject(SessionStore);
  protected readonly today = dayInIndia();
  protected readonly day = signal(this.today);
  protected readonly selected = signal<DoctorVisit | undefined>(undefined);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private centred = '';

  constructor() {
    // The strip starts 15 days back, so keep the chosen day in view.
    afterEveryRender(() => {
      const chosen = this.host.nativeElement.querySelector<HTMLElement>(
        '.week [aria-pressed="true"]',
      );
      const day = chosen?.dataset['day'] ?? '';
      if (!chosen || day === this.centred) return;
      this.centred = day;
      chosen.scrollIntoView({ inline: 'center', block: 'nearest' });
    });
  }

  protected open(visit: DoctorVisit, dialog: HTMLDialogElement) {
    this.selected.set(visit);
    dialog.showModal();
  }
  protected readonly data = facilityQuery(
    computed(() => ({
      token: this.store.session()?.token ?? '',
      facility: this.store.facility()?.id ?? '',
      day: this.day(),
    })),
    ({ token, facility, day }) => this.api.doctorSchedule(token, facility, day),
    undefined,
    true,
  );
  protected readonly parts = computed(() => {
    const state = this.data();
    if (state.state !== 'ready') return [];
    const visits = state.data.visits;
    return [
      { label: 'Morning', visits: visits.filter((row) => row.time < '12:00') },
      { label: 'Afternoon', visits: visits.filter((row) => row.time >= '12:00') },
    ].filter((part) => part.visits.length);
  });
}
