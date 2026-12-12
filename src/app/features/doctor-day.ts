import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { VitalTiles } from './vital-tiles';
import { vitalReadings, type ClinicalDay } from '../domain/clinical-day';
import type { AppointmentRow } from '../domain/operations';

/** The clinician's next patient and the work waiting for their signature or review. */
@Component({
  selector: 'tc-doctor-day',
  imports: [NgIcon, VitalTiles],
  template: `
    <section class="glance" aria-label="Day at a glance">
      <div>
        <strong>{{ counts().waiting }}</strong
        ><span>Waiting</span>
      </div>
      <div>
        <strong>{{ counts().inRoom }}</strong
        ><span>With you</span>
      </div>
      <div>
        <strong>{{ day().tasks.length }}</strong
        ><span>To review</span>
      </div>
    </section>
    @if (next(); as row) {
      <section class="next-patient" aria-label="Next patient">
        <span class="token" aria-hidden="true">{{ row.ticket?.number }}</span>
        <div class="who">
          <p class="label">
            {{ row.ticket?.status === 'In consultation' ? 'In your room' : 'Next patient' }}
          </p>
          <p class="name">{{ row.patient.name }}</p>
          @if (row.ticket?.status === 'In consultation') {
            <p class="live-pill" role="status">
              <span class="dot" aria-hidden="true"></span>In room {{ inRoom(row) }}
            </p>
          }
          <p class="meta">
            Age {{ row.patient.age }} · Token {{ row.ticket?.number }}
            @if (row.ticket?.status !== 'In consultation') {
              · Waiting {{ waited(row) }}
            }
          </p>
        </div>
        @if (allergiesOf(row); as list) {
          <p class="allergy">Allergy: {{ list }}</p>
        }
        @if (day().briefs[row.appointment.id]; as brief) {
          <div class="brief">
            <p class="reason">
              {{ brief.reason }} <span>· {{ brief.since }}</span>
            </p>
            <p class="meta">{{ brief.nurseNote }}</p>
            <tc-vital-tiles [vitals]="brief.vitals" />
          </div>
        }
        @switch (row.ticket?.status) {
          @case ('Waiting') {
            <button
              type="button"
              class="button primary"
              [disabled]="busy()"
              (click)="call.emit(row)"
            >
              Call patient
            </button>
          }
          @case ('Called') {
            <button
              type="button"
              class="button primary"
              [disabled]="busy()"
              (click)="start.emit(row)"
            >
              Begin visit
            </button>
          }
          @case ('In consultation') {
            <button type="button" class="button primary" (click)="open.emit(row)">
              Continue visit
            </button>
          }
        }
      </section>
    } @else {
      <section class="next-patient quiet" aria-label="Next patient">
        <ng-icon name="check" aria-hidden="true" />
        <div class="who">
          <p class="name">No one is waiting</p>
          <p class="meta">Checked-in patients appear here in token order.</p>
        </div>
      </section>
    }
    @if (rest().length) {
      <section class="waiting" aria-label="Waiting room">
        <h3>
          Waiting room <span>{{ rest().length }}</span>
        </h3>
        @for (row of rest(); track row.appointment.id) {
          @let brief = day().briefs[row.appointment.id];
          <details>
            <summary>
              <span class="badge" aria-hidden="true">{{ row.ticket?.number }}</span>
              <span class="who"
                ><strong>{{ row.patient.name }}</strong
                ><small>{{ brief?.reason ?? 'Reason not recorded' }}</small></span
              >
              @if (flags(row); as count) {
                <span class="warn">{{ count }} to check</span>
              }
              <small>{{ waited(row) }}</small>
            </summary>
            <div class="more">
              <p class="meta">Age {{ row.patient.age }} · Token {{ row.ticket?.number }}</p>
              @if (allergiesOf(row); as list) {
                <p class="allergy">Allergy: {{ list }}</p>
              }
              @if (brief) {
                <p>{{ brief.symptoms.join(' · ') }}</p>
                <p class="meta">{{ brief.nurseNote }}</p>
                <tc-vital-tiles [vitals]="brief.vitals" />
              }
            </div>
          </details>
        }
      </section>
    }
    <section class="tray" aria-label="Needs you">
      <h3>
        Needs you <span>{{ day().tasks.length }}</span>
      </h3>
      @for (task of day().tasks; track task.kind + task.id) {
        <button type="button" class="task" (click)="open.emit(task.row)">
          <span
            ><strong>{{ task.kind }}</strong
            ><small>{{ task.row.patient.name }} · {{ task.detail }}</small></span
          >
          <ng-icon name="next" aria-hidden="true" />
        </button>
      } @empty {
        <p class="meta">No results, signatures or notes are waiting.</p>
      }
    </section>
  `,
  styleUrl: './doctor-day.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DoctorDay {
  readonly day = input.required<ClinicalDay>();
  readonly busy = input(false);
  readonly call = output<AppointmentRow>();
  readonly start = output<AppointmentRow>();
  readonly open = output<AppointmentRow>();
  protected readonly next = computed(() => this.day().queue[0]);
  private readonly now = signal(Date.now());

  constructor() {
    const timer = setInterval(() => this.now.set(Date.now()), 20_000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  /** How long the patient has been with the clinician, to the minute. */
  protected inRoom(row: AppointmentRow) {
    const since = row.ticket?.calledAt ?? row.ticket?.arrivedAt ?? this.now();
    const minutes = Math.max(0, Math.floor((this.now() - since) / 60_000));
    return minutes < 1
      ? 'just now'
      : minutes < 60
        ? minutes + ' min'
        : Math.floor(minutes / 60) + ' h ' + (minutes % 60) + ' min';
  }

  protected readonly counts = computed(() => {
    const queue = this.day().queue;
    return {
      waiting: queue.filter(
        (row) => row.ticket?.status === 'Waiting' || row.ticket?.status === 'Called',
      ).length,
      inRoom: queue.filter((row) => row.ticket?.status === 'In consultation').length,
    };
  });

  protected readonly rest = computed(() => this.day().queue.slice(1));

  protected allergiesOf(row: AppointmentRow) {
    return this.day().allergies[row.appointment.id]?.join(', ');
  }

  protected flags(row: AppointmentRow) {
    const brief = this.day().briefs[row.appointment.id];
    return brief ? vitalReadings(brief.vitals).filter((item) => item.flag).length : 0;
  }

  protected waited(row: AppointmentRow) {
    const minutes = Math.max(0, Math.round((Date.now() - (row.ticket?.arrivedAt ?? 0)) / 60_000));
    return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
  }
}
