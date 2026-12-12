import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AppearancePreference } from './design-system/appearance';
import { enableSheetDrag } from './design-system/ios';
import { replayNoticeOnChange } from './design-system/notices';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
    @if (launching()) {
      <div class="launch-splash" aria-hidden="true">
        <span class="launch-logo">
          <svg viewBox="0 0 64 64" focusable="false">
            <path d="M32 54C10 38 6 26 12 17c5-7 15-6 20 2 5-8 15-9 20-2 6 9 2 21-20 37z" />
            <path d="M14 32h10l4-8 7 16 4-8h11" />
          </svg>
        </span>
        <strong>TrueCare</strong>
      </div>
    }
    <router-outlet />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  /** A short launch screen, only when TrueCare is opened from the home screen, once per session. */
  protected readonly launching = signal(false);

  constructor() {
    inject(AppearancePreference);
    const document = inject(DOCUMENT);
    enableSheetDrag(document);
    replayNoticeOnChange(document);
    const view = document.defaultView;
    try {
      const installed =
        view?.matchMedia('(display-mode: standalone)').matches ||
        (view?.navigator as { standalone?: boolean } | undefined)?.standalone === true;
      if (installed && !view?.sessionStorage.getItem('tc-launched')) {
        view?.sessionStorage.setItem('tc-launched', '1');
        this.launching.set(true);
        view?.setTimeout(() => this.launching.set(false), 1800);
      }
    } catch {
      // Storage can be unavailable; the app simply opens without a launch screen.
    }
  }
}
