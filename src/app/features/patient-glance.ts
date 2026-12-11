import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Api } from '../core/api';
import { facilityQuery } from '../core/query';
import { SessionStore } from '../core/session';
import { VisitIntake } from './visit-intake';

/** What a clinician checks before deciding anything: today, allergies, trends, then history. */
@Component({
  selector: 'tc-patient-glance',
  imports: [DatePipe, VisitIntake],
  template: `
    @let state = data();
    @if (state.state === 'loading') {
      <p class="card empty" role="status">Loading summary…</p>
    } @else if (state.state === 'error') {
      <p class="card" role="alert">{{ state.message }}</p>
    } @else {
      @if (part() === 'today') {
        @if (state.data.brief; as brief) {
          <tc-visit-intake [brief]="brief" />
        }
      } @else {
        <section aria-label="Patient at a glance">
          <div class="card allergy" [class.present]="state.data.allergies.length">
            <h3>Allergies</h3>
            <p class="big">{{ state.data.allergies.join(', ') || 'None recorded here' }}</p>
          </div>
          <div class="card">
            <h3>Conditions</h3>
            <p>{{ state.data.conditions.join(', ') || 'None recorded here' }}</p>
            <h3>Medicines</h3>
            <ul>
              @for (medicine of state.data.medications; track medicine) {
                <li>{{ medicine }}</li>
              } @empty {
                <li class="empty">None recorded here</li>
              }
            </ul>
          </div>
          @for (trend of state.data.trends; track trend.label) {
            <figure class="card">
              <figcaption>
                <h3>{{ trend.label }}</h3>
                <p>
                  <span class="big">{{ trend.points.at(-1) }}</span> {{ trend.unit }}
                </p>
              </figcaption>
              <svg viewBox="0 0 100 32" aria-hidden="true" preserveAspectRatio="none">
                <polyline [attr.points]="line(trend.points)" />
              </svg>
              <p class="empty">Oldest to latest: {{ trend.points.join(', ') }}</p>
            </figure>
          }
          <div class="card">
            <h3>Past visits</h3>
            @for (visit of state.data.visits; track visit.id; let first = $first) {
              <details [open]="first">
                <summary>
                  <strong>{{ visit.concern }}</strong>
                  <small>{{ visit.signedAt | date: 'd MMM y' : '+0530' }}</small>
                </summary>
                <p>{{ visit.assessment }}</p>
                @if (visit.plan) {
                  <p class="empty">Plan: {{ visit.plan }}</p>
                }
              </details>
            } @empty {
              <p class="empty">No earlier signed visit here</p>
            }
          </div>
        </section>
      }
    }
  `,
  styles: `
    :host,
    section {
      display: grid;
      gap: 0.7rem;
      min-width: 0;
    }
    .card {
      margin: 0;
      padding: 0.9rem 1rem;
      border-radius: 1.1rem;
      background: var(--surface);
      box-shadow:
        0 1px 2px rgb(0 0 0 / 5%),
        0 8px 24px rgb(0 0 0 / 5%);
    }
    h3 {
      margin: 0 0 0.15rem;
      color: var(--muted);
      font-size: 0.8rem;
      font-weight: 700;
    }
    * + h3 {
      margin-block-start: 0.7rem;
    }
    figcaption h3 {
      margin: 0;
    }
    p,
    ul {
      margin: 0;
      overflow-wrap: anywhere;
    }
    ul {
      padding: 0;
      list-style: none;
    }
    .big {
      font-size: 1.35rem;
      font-weight: 700;
      letter-spacing: -0.02em;
    }
    .empty,
    small {
      color: var(--muted);
      font-size: 0.85rem;
    }
    .allergy.present {
      background: var(--tint-red);
    }
    .allergy.present h3,
    .allergy.present .big {
      color: var(--c-red);
    }
    svg {
      display: block;
      width: 100%;
      height: 2.6rem;
      overflow: visible;
    }
    polyline {
      fill: none;
      stroke: var(--teal);
      stroke-width: 2.5;
      stroke-linecap: round;
      stroke-linejoin: round;
      vector-effect: non-scaling-stroke;
    }
    summary {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 0.4rem;
      min-height: 44px;
      align-items: center;
      cursor: pointer;
    }
    details + details {
      border-block-start: 1px solid var(--line);
    }
    details p {
      margin-block-end: 0.5rem;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientGlancePanel {
  readonly encounterId = input.required<string>();
  readonly part = input<'today' | 'record'>('record');
  private readonly api = inject(Api);
  private readonly store = inject(SessionStore);
  protected readonly data = facilityQuery(
    computed(() => ({
      token: this.store.session()?.token ?? '',
      facility: this.store.facility()?.id ?? '',
      encounterId: this.encounterId(),
    })),
    ({ token, facility, encounterId }) => this.api.patientGlance(token, facility, encounterId),
    undefined,
    true,
  );

  protected line(points: number[]) {
    const low = Math.min(...points);
    const range = Math.max(...points) - low;
    const span = range || 1;
    // A steady reading is drawn through the middle, not along the floor.
    const base = range ? 28 : 16;
    return points
      .map((value, i) => `${(i / (points.length - 1)) * 100},${base - ((value - low) / span) * 24}`)
      .join(' ');
  }
}
