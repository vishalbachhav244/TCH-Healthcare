import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import type { HealthMeasurement } from '../domain/health-measurements';

const dateValue = (day: string) => Date.parse(day + 'T00:00:00Z');

@Component({
  selector: 'tc-health-trend-chart',
  imports: [DatePipe, DecimalPipe],
  template: `
    <div class="plot" [class.compact]="compact()" aria-hidden="true">
      @if (!compact()) {
        <div class="axis values">
          @for (tick of layout().ticks; track $index) {
            <span>{{ tick | number: '1.0-2' }}</span>
          }
        </div>
      }
      <div class="canvas">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          focusable="false"
          (pointermove)="scrub($event)"
          (pointerdown)="scrub($event)"
          (pointerleave)="hovered.set(null)"
        >
          @if (!compact()) {
            @for (y of [5, 35, 65, 95]; track y) {
              <path
                class="rule"
                [attr.d]="'M 3 ' + y + ' H 97'"
                vector-effect="non-scaling-stroke"
              />
            }
            @for (x of [3, 26.5, 50, 73.5, 97]; track x) {
              <path
                class="rule"
                [attr.d]="'M ' + x + ' 5 V 95'"
                vector-effect="non-scaling-stroke"
              />
            }
          }
          @for (series of layout().series; track $index; let secondary = $index) {
            <polyline
              [attr.points]="series.path"
              [class.secondary]="secondary"
              vector-effect="non-scaling-stroke"
            />
            @for (point of compact() ? series.points.slice(-1) : series.points; track point.id) {
              <path
                class="marker"
                [class.secondary]="secondary"
                [attr.d]="'M ' + point.x + ' ' + point.y + ' h 0.02'"
                vector-effect="non-scaling-stroke"
              />
            }
          }
          @if (tip(); as tip) {
            <path
              class="cursor"
              [attr.d]="'M ' + tip.x + ' 5 V 95'"
              vector-effect="non-scaling-stroke"
            />
          }
        </svg>
        @if (tip(); as tip) {
          <span class="tip" [style.left.%]="tip.x">{{ tip.label }}</span>
        }
      </div>
      @if (!compact()) {
        <div class="axis days">
          <span>{{ start() + 'T00:00Z' | date: 'd MMM' : 'UTC' }}</span>
          <span>{{ end() + 'T00:00Z' | date: 'd MMM' : 'UTC' }}</span>
        </div>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    .plot {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 2.8rem;
      grid-template-rows: minmax(0, 1fr) auto;
      column-gap: 0.45rem;
      height: 11.5rem;
    }
    .plot.compact {
      display: block;
      height: 2.65rem;
    }
    .canvas {
      position: relative;
      grid-area: 1 / 1;
      min-inline-size: 0;
      min-block-size: 0;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
      overflow: visible;
      color: var(--trend-color);
      touch-action: pan-y;
    }
    .cursor {
      stroke: var(--muted);
      stroke-width: 1;
      stroke-dasharray: 3 4;
    }
    .tip {
      position: absolute;
      inset-block-start: -1.6rem;
      translate: -50% 0;
      padding: 0.2rem 0.5rem;
      border-radius: 0.6rem;
      background: var(--ink);
      color: var(--surface);
      font-size: 0.8125rem;
      font-weight: 600;
      white-space: nowrap;
      pointer-events: none;
      font-variant-numeric: tabular-nums;
    }
    polyline,
    path {
      fill: none;
      stroke: currentColor;
      stroke-width: 2.2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .rule {
      stroke: var(--line);
      stroke-width: 1;
    }
    .secondary {
      stroke: var(--trend-secondary, var(--trend-color));
    }
    polyline.secondary {
      stroke-dasharray: 4 4;
    }
    .marker {
      stroke-width: 6;
    }
    .compact .marker {
      stroke-width: 4;
    }
    .axis {
      display: flex;
      justify-content: space-between;
      color: var(--muted);
      font-size: 0.8125rem;
      font-variant-numeric: tabular-nums;
    }
    .values {
      grid-area: 1 / 2;
      flex-direction: column;
    }
    .days {
      grid-area: 2 / 1;
      padding: 0.35rem 3% 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HealthTrendChart {
  readonly readings = input.required<readonly HealthMeasurement[]>();
  readonly start = input.required<string>();
  readonly end = input.required<string>();
  readonly compact = input(false);

  protected readonly hovered = signal<number | null>(null);

  protected readonly tip = computed(() => {
    const index = this.hovered();
    const point = index === null ? undefined : this.layout().series[0]?.points[index];
    const reading = index === null ? undefined : this.readings()[index];
    if (this.compact() || !point || !reading) return undefined;
    const value =
      reading.metric === 'pressure'
        ? reading.value + '/' + reading.diastolic
        : String(Math.round(reading.value * 100) / 100);
    const day = new Date(reading.day + 'T00:00:00Z').toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    });
    return { x: Math.min(88, Math.max(12, point.x)), label: value + ' · ' + day };
  });

  /** Follows a finger or pointer along the chart and names the nearest reading. */
  protected scrub(event: PointerEvent) {
    if (this.compact()) return;
    const svg = event.currentTarget as SVGSVGElement;
    const box = svg.getBoundingClientRect();
    if (!box.width) return;
    const x = ((event.clientX - box.left) / box.width) * 100;
    const points = this.layout().series[0]?.points ?? [];
    let nearest = -1;
    let distance = Infinity;
    points.forEach((point, index) => {
      const gap = Math.abs(point.x - x);
      if (gap < distance) {
        distance = gap;
        nearest = index;
      }
    });
    this.hovered.set(nearest < 0 ? null : nearest);
  }

  protected readonly layout = computed(() => {
    const readings = this.readings();
    const values = readings.flatMap((item) =>
      item.metric === 'pressure' ? [item.value, item.diastolic] : [item.value],
    );
    const min = Math.min(...values);
    const max = Math.max(...values);
    const rawStep = (max - min || Math.max(Math.abs(max) * 0.04, 0.3)) / 2;
    const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
    const step = Math.ceil(rawStep / magnitude) * magnitude;
    const lower = Math.floor(min / step) * step;
    const upper = lower + 3 * step;
    const start = dateValue(this.start());
    const elapsed = dateValue(this.end()) - start;
    const x = (day: string) => (elapsed ? 3 + (94 * (dateValue(day) - start)) / elapsed : 50);

    const series = [
      readings.map(({ id, day, value }) => ({ id, day, value })),
      readings.flatMap((item) =>
        item.metric === 'pressure' ? [{ id: item.id, day: item.day, value: item.diastolic }] : [],
      ),
    ]
      .filter((points) => points.length)
      .map((points) => {
        const positions = points.map(({ id, day, value }) => ({
          id,
          x: x(day),
          y: 95 - (90 * (value - lower)) / (upper - lower),
        }));
        return { points: positions, path: positions.map(({ x, y }) => `${x},${y}`).join(' ') };
      });
    return { series, ticks: [upper, upper - step, upper - 2 * step, lower] };
  });
}
