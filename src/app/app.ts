import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AppearancePreference } from './design-system/appearance';
import { enableSheetDrag } from './design-system/ios';
import { replayNoticeOnChange } from './design-system/notices';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: '<router-outlet />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  constructor() {
    inject(AppearancePreference);
    const document = inject(DOCUMENT);
    enableSheetDrag(document);
    replayNoticeOnChange(document);
  }
}
