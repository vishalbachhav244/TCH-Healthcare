import { DOCUMENT } from '@angular/common';
import { inject, Injectable, signal } from '@angular/core';

export const appearances = ['auto', 'light', 'dark'] as const;
export type Appearance = (typeof appearances)[number];

/** Light, dark or follow the device. A display preference only, so it stays in this browser. */
@Injectable({ providedIn: 'root' })
export class AppearancePreference {
  private readonly document = inject(DOCUMENT);
  readonly value = signal<Appearance>(this.stored());

  constructor() {
    this.apply(this.value());
  }

  set(value: Appearance) {
    this.value.set(value);
    this.apply(value);
    try {
      localStorage.setItem('truecare.appearance', value);
    } catch {
      // The choice still applies until the page closes.
    }
  }

  private stored(): Appearance {
    try {
      const value = localStorage.getItem('truecare.appearance');
      return appearances.find((item) => item === value) ?? 'auto';
    } catch {
      return 'auto';
    }
  }

  private apply(value: Appearance) {
    if (value === 'auto') this.document.documentElement.removeAttribute('data-theme');
    else this.document.documentElement.setAttribute('data-theme', value);
  }
}
