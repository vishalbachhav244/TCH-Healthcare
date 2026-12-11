import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Api } from '../core/api';
import { facilityQuery } from '../core/query';
import { SessionStore } from '../core/session';
import { StatusTone } from '../design-system/format';
import { dayInIndia } from '../domain/operations';

@Component({
  imports: [DatePipe, StatusTone],
  template: `
    <h1>Schedule</h1>
    @let state = data();
    @if (state.state === 'loading') {
      <p class="card" role="status">Loading schedule…</p>
    } @else if (state.state === 'error') {
      <p class="card" role="alert">{{ state.message }}</p>
    } @else {
      <div class="week" role="group" aria-label="Next seven days">
        @for (item of state.data.week; track item.day) {
          <button
            type="button"
            [attr.aria-pressed]="item.day === state.data.day"
            (click)="day.set(item.day)"
          >
            <span>{{ item.day | date: 'EEE' }}</span>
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
            <li class="row">
              <span class="time">{{ visit.time }}</span>
              <span class="main"
                ><strong>{{ visit.patient }}</strong>
                <small>{{ visit.reason ?? visit.channel }} · {{ visit.age }} years</small></span
              >
              <span [class]="visit.status | statusTone">{{ visit.status }}</span>
            </li>
          }
        </ul>
      } @empty {
        <p class="card">No appointments on this day.</p>
      }
    }
  `,
  styleUrl: './doctor-screens.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DoctorSchedulePage {
  private readonly api = inject(Api);
  private readonly store = inject(SessionStore);
  protected readonly day = signal(dayInIndia());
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
