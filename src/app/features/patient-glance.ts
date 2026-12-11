import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Api } from '../core/api';
import { facilityQuery } from '../core/query';
import { SessionStore } from '../core/session';

/** What a clinician checks before deciding anything: allergies first, then the rest. */
@Component({
  selector: 'tc-patient-glance',
  imports: [DatePipe],
  template: `
    <section aria-label="Patient at a glance">
      <h3>At a glance</h3>
      @let state = data();
      @if (state.state === 'loading') {
        <p class="empty" role="status">Loading summary…</p>
      } @else if (state.state === 'error') {
        <p role="alert">{{ state.message }}</p>
      } @else {
        <div class="allergy" [class.present]="state.data.allergies.length">
          <h4>Allergies</h4>
          <p>{{ state.data.allergies.join(', ') || 'None recorded here' }}</p>
        </div>
        <h4>Conditions</h4>
        <p>{{ state.data.conditions.join(', ') || 'None recorded here' }}</p>
        <h4>Medicines</h4>
        <p>{{ state.data.medications.join(', ') || 'None signed here' }}</p>
        <h4>Vitals this visit</h4>
        @for (vital of state.data.vitals; track vital.label) {
          <p class="vital">
            <span>{{ vital.label }}</span> <strong>{{ vital.value }}</strong>
          </p>
        } @empty {
          <p class="empty">Not recorded yet</p>
        }
        <h4>Last visit</h4>
        @if (state.data.lastVisit; as visit) {
          <p>{{ visit.day | date: 'd MMM y' : '+0530' }}. {{ visit.note }}</p>
        } @else {
          <p class="empty">No earlier signed visit here</p>
        }
      }
    </section>
  `,
  styles: `
    section {
      padding: 0.9rem;
      border: 1px solid var(--line);
      border-radius: var(--radius);
      background: var(--surface);
    }
    h3 {
      margin: 0 0 0.5rem;
      font-size: 1rem;
    }
    h4 {
      margin: 0.8rem 0 0.15rem;
      color: var(--muted);
      font-size: 0.8rem;
    }
    p {
      margin: 0;
      overflow-wrap: anywhere;
    }
    .empty {
      color: var(--muted);
    }
    .allergy {
      padding: 0.5rem 0.7rem;
      border-radius: 8px;
      background: var(--fill);
    }
    .allergy h4 {
      margin-top: 0;
    }
    .allergy.present {
      background: var(--tint-red);
      color: var(--c-red);
      font-weight: 700;
    }
    .allergy.present h4 {
      color: var(--c-red);
    }
    .vital {
      display: flex;
      justify-content: space-between;
      gap: 0.5rem;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientGlancePanel {
  readonly encounterId = input.required<string>();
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
}
