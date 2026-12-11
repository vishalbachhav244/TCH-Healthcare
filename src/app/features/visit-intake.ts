import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { VisitBrief } from '../domain/clinical-day';
import { VitalTiles } from './vital-tiles';

/** Why the patient came today, as recorded at the desk. */
@Component({
  selector: 'tc-visit-intake',
  imports: [DatePipe, VitalTiles],
  template: `
    <section aria-label="Today's visit">
      <p class="kicker">Reason for visit · {{ brief().since }}</p>
      <h3>{{ brief().reason }}</h3>
      <ul class="chips" aria-label="Symptoms">
        @for (symptom of brief().symptoms; track symptom) {
          <li>{{ symptom }}</li>
        }
      </ul>
      <p class="note">{{ brief().nurseNote }}</p>
      <p class="source">
        {{ brief().takenBy }}, {{ brief().takenAt | date: 'HH:mm' : '+0530' }} IST
      </p>
      <tc-vital-tiles [vitals]="brief().vitals" />
    </section>
  `,
  styles: `
    section {
      display: grid;
      gap: 0.55rem;
      padding: 1.1rem;
      border-radius: 1.25rem;
      background: var(--surface);
      box-shadow:
        0 1px 2px rgb(0 0 0 / 5%),
        0 8px 24px rgb(0 0 0 / 5%);
    }
    p,
    h3 {
      margin: 0;
    }
    .kicker {
      color: var(--teal);
      font-size: 0.8rem;
      font-weight: 700;
    }
    h3 {
      font-size: 1.5rem;
      letter-spacing: -0.02em;
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 0.35rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .chips li {
      padding: 0.25rem 0.7rem;
      border-radius: 999px;
      background: var(--accent-soft);
      font-size: 0.87rem;
      font-weight: 600;
    }
    .source {
      color: var(--muted);
      font-size: 0.8rem;
      margin-block-end: 0.3rem;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VisitIntake {
  readonly brief = input.required<VisitBrief>();
}
