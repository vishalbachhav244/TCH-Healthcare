import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { vitalReadings, type VisitBrief } from '../domain/clinical-day';

/** Triage readings as Health-style tiles. Out-of-range values carry a word, not only a colour. */
@Component({
  selector: 'tc-vital-tiles',
  template: `
    <ul aria-label="Vitals taken at the desk">
      @for (item of readings(); track item.key) {
        <li [attr.data-key]="item.key" [class.flagged]="item.flag">
          <span class="label">{{ item.label }}</span>
          <span class="value"
            ><strong>{{ item.value }}</strong> {{ item.unit }}</span
          >
          @if (item.flag) {
            <span class="flag">{{ item.flag }}</span>
          }
        </li>
      }
    </ul>
  `,
  styles: `
    ul {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr));
      gap: 0.5rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: grid;
      gap: 0.1rem;
      padding: 0.6rem 0.75rem;
      border-radius: 0.9rem;
      background: var(--fill);
    }
    .label {
      font-size: 0.78rem;
      font-weight: 650;
      color: var(--muted);
    }
    .value {
      color: var(--muted);
      font-size: 0.8rem;
    }
    strong {
      color: var(--ink);
      font-size: 1.45rem;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      letter-spacing: -0.02em;
    }
    li.flagged {
      background: var(--tint-red);
    }
    li.flagged .label,
    li.flagged .value,
    li.flagged strong,
    .flag {
      color: var(--c-red);
    }
    .flag {
      font-size: 0.75rem;
      font-weight: 750;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VitalTiles {
  readonly vitals = input.required<VisitBrief['vitals']>();
  protected readonly readings = computed(() => vitalReadings(this.vitals()));
}
