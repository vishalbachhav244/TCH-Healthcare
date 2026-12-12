import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type PlanRingTone = 'sky' | 'mint' | 'amber';

export interface PlanRing {
  key: string;
  done: number;
  total: number;
  tone: PlanRingTone;
}

const tones: Record<PlanRingTone, { from: string; to: string; glow: string }> = {
  sky: { from: '#a9d4ff', to: '#5aa2ff', glow: '#5aa2ff99' },
  mint: { from: '#b7f7d9', to: '#4fe0a0', glow: '#4fe0a099' },
  amber: { from: '#ffe2a3', to: '#ffb43d', glow: '#ffb43d99' },
};

let nextId = 0;

/**
 * Concentric progress rings in the style of an activity summary. Decorative: the figures
 * must also appear as text next to it.
 */
@Component({
  selector: 'tc-plan-rings',
  template: `
    <svg viewBox="0 0 100 100" focusable="false">
      <defs>
        @for (tone of toneList; track tone.key) {
          <linearGradient [attr.id]="id + tone.key" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" [attr.stop-color]="tone.from" />
            <stop offset="1" [attr.stop-color]="tone.to" />
          </linearGradient>
        }
      </defs>
      <g transform="rotate(-90 50 50)">
        @for (ring of drawn(); track ring.key) {
          <circle class="track" cx="50" cy="50" [attr.r]="ring.radius" />
          @if (ring.fraction > 0) {
            <circle
              class="arc"
              cx="50"
              cy="50"
              pathLength="100"
              [attr.r]="ring.radius"
              [attr.stroke]="'url(#' + id + ring.tone + ')'"
              [style.--fill]="ring.fraction * 100"
              [style.--glow]="ring.glow"
              [style.--order]="ring.order"
            />
          }
        }
      </g>
      @if (rings().length) {
        <text x="50" y="50" text-anchor="middle" dominant-baseline="central">
          <tspan class="pct">{{ percent() }}</tspan>
          <tspan class="sign">%</tspan>
        </text>
      }
    </svg>
  `,
  styles: `
    :host {
      display: block;
      inline-size: var(--rings-size, 7rem);
      aspect-ratio: 1;
    }
    svg {
      display: block;
      inline-size: 100%;
      block-size: 100%;
      overflow: visible;
    }
    circle {
      fill: none;
      stroke-width: 8;
      stroke-linecap: round;
    }
    text {
      fill: #fff;
      font-weight: 700;
      letter-spacing: -0.04em;
    }
    .pct {
      font-size: 17px;
    }
    .sign {
      font-size: 9px;
      opacity: 0.8;
    }
    .track {
      stroke: #ffffff2e;
    }
    .arc {
      stroke-dasharray: 100;
      stroke-dashoffset: calc(100 - var(--fill));
      filter: drop-shadow(0 0 3px var(--glow));
    }
    @media (prefers-reduced-motion: no-preference) {
      .arc {
        transition: stroke-dashoffset 1.1s var(--motion-ease, ease-out);
        animation: fill 1.3s var(--motion-ease, ease-out) calc(var(--order) * 120ms) both;
      }
    }
    @keyframes fill {
      from {
        stroke-dashoffset: 100;
      }
    }
  `,
  host: { 'aria-hidden': 'true' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlanRings {
  readonly rings = input.required<readonly PlanRing[]>();
  protected readonly id = `plan-ring-${++nextId}-`;
  protected readonly toneList = (Object.keys(tones) as PlanRingTone[]).map((key) => ({
    key,
    ...tones[key],
  }));
  protected readonly percent = computed(() => {
    const rings = this.rings().filter((ring) => ring.total > 0);
    if (!rings.length) return 0;
    const sum = rings.reduce((total, ring) => total + Math.min(1, ring.done / ring.total), 0);
    return Math.round((sum / rings.length) * 100);
  });
  protected readonly drawn = computed(() =>
    this.rings().map((ring, order) => ({
      key: ring.key,
      tone: ring.tone,
      glow: tones[ring.tone].glow,
      order,
      radius: 44 - order * 12,
      fraction: ring.total > 0 ? Math.min(1, ring.done / ring.total) : 0,
    })),
  );
}
