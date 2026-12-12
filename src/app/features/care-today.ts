import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { SessionStore } from '../core/session';
import { tapFeedback } from '../design-system/haptics';
import { PlanRings, type PlanRing } from '../design-system/plan-rings';
import { DoseLog } from '../domain/dose-log';
import type { PatientMedication } from '../domain/pharmacy';

@Component({
  selector: 'tc-care-today',
  imports: [NgIcon, PlanRings],
  template: `
    <section class="care-today" aria-labelledby="care-today-heading">
      <header>
        <div>
          <p>{{ greeting }}, {{ firstName() }}</p>
          <h2 id="care-today-heading">Your plan</h2>
          <p role="status">{{ summary() }}</p>
        </div>
        @if (rings().length) {
          <tc-plan-rings [rings]="rings()" />
        }
      </header>
      @if (legend().length) {
        <dl class="legend">
          @for (row of legend(); track row.key) {
            <div>
              <dt><i [class]="row.tone"></i>{{ row.label }}</dt>
              <dd>{{ row.value }}</dd>
            </div>
          }
        </dl>
      }
      <ul>
        @for (item of medications(); track item.id) {
          <li>
            <button type="button" [attr.aria-pressed]="isTaken(item.id)" (click)="toggle(item.id)">
              <span class="check"><ng-icon name="check" aria-hidden="true" /></span>
              <span
                ><strong>Take {{ item.medication }}</strong
                ><small>{{
                  item.instructions?.directions ?? 'As directed by your clinician'
                }}</small></span
              >
            </button>
          </li>
        }
        @if (visitTime()) {
          <li>
            <button type="button" (click)="openVisit.emit()">
              <span class="check upcoming"><ng-icon name="clock" aria-hidden="true" /></span>
              <span
                ><strong>Arrive for your {{ visitTime() }} visit</strong
                ><small>Open Care for your pass</small></span
              >
            </button>
          </li>
        }
        @if (balanceDue()) {
          <li>
            <button type="button" (click)="openBills.emit()">
              <span class="check upcoming"><ng-icon name="wallet" aria-hidden="true" /></span>
              <span><strong>Settle your balance</strong><small>Review what is due</small></span>
            </button>
          </li>
        }
      </ul>
    </section>
  `,
  styleUrl: './care-today.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CareToday {
  readonly medications = input.required<readonly PatientMedication[]>();
  readonly day = input.required<string>();
  readonly visitTime = input<string>('');
  readonly balanceDue = input(false);
  readonly checkedIn = input(false);
  readonly openVisit = output<void>();
  readonly openBills = output<void>();
  private readonly session = inject(SessionStore);
  private readonly log = inject(DoseLog);
  private readonly changes = signal(0);

  protected readonly greeting = greetingFor(new Date());
  protected readonly firstName = computed(
    () => this.session.session()?.name.split(' ')[0] ?? 'there',
  );
  private readonly patientKey = computed(
    () => `${this.session.session()?.name}.${this.session.facility()?.id}`,
  );
  private readonly taken = computed(() => {
    this.changes();
    return new Set(this.log.taken(this.patientKey(), this.day()));
  });
  protected readonly total = computed(() => this.medications().length);
  protected readonly done = computed(
    () => this.medications().filter(({ id }) => this.taken().has(id)).length,
  );
  protected readonly rings = computed<PlanRing[]>(() => [
    ...(this.total()
      ? [{ key: 'medicines', done: this.done(), total: this.total(), tone: 'sky' as const }]
      : []),
    ...(this.visitTime() || this.checkedIn()
      ? [{ key: 'visit', done: this.checkedIn() ? 1 : 0, total: 1, tone: 'mint' as const }]
      : []),
    ...(this.balanceDue() ? [{ key: 'bills', done: 0, total: 1, tone: 'amber' as const }] : []),
  ]);
  protected readonly legend = computed(() =>
    this.rings().map((ring) => ({
      key: ring.key,
      tone: ring.tone,
      label: ring.key === 'medicines' ? 'Medicines' : ring.key === 'visit' ? 'Visit' : 'Bill',
      value:
        ring.key === 'medicines'
          ? ring.done + ' of ' + ring.total
          : ring.key === 'visit'
            ? ring.done
              ? 'Checked in'
              : 'Not yet'
            : 'Due',
    })),
  );
  protected readonly summary = computed(() => {
    if (!this.total()) return 'No medicines to track today.';
    if (this.done() === this.total()) return 'All medicines marked for today.';
    return `${this.done()} of ${this.total()} medicines marked today.`;
  });

  protected isTaken(id: string) {
    return this.taken().has(id);
  }

  protected toggle(id: string) {
    const next = new Set(this.taken());
    if (!next.delete(id)) next.add(id);
    this.log.save(this.patientKey(), this.day(), [...next]);
    this.changes.update((value) => value + 1);
    tapFeedback();
  }
}

function greetingFor(now: Date) {
  const hour = now.getHours();
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
}
