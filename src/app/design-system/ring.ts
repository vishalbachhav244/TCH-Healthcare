import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Decorative progress ring. The same figures must appear as text next to it. */
@Component({
  selector: 'tc-ring',
  template: `
    <svg viewBox="0 0 100 100" focusable="false">
      <circle cx="50" cy="50" r="43" />
      <circle cx="50" cy="50" r="43" pathLength="100" />
    </svg>
    <strong>{{ percent() }}%</strong>
  `,
  host: { class: 'ring', 'aria-hidden': 'true', '[style.--value]': 'fraction()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Ring {
  readonly done = input.required<number>();
  readonly total = input.required<number>();
  protected readonly fraction = computed(() =>
    this.total() > 0 ? Math.min(1, this.done() / this.total()) : 0,
  );
  protected readonly percent = computed(() => Math.round(this.fraction() * 100));
}
