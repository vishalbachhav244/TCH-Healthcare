import { TitleCasePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { SessionStore } from '../core/session';
import { appearances, AppearancePreference } from '../design-system/appearance';

@Component({
  imports: [NgIcon, RouterLink, TitleCasePipe],
  template: `
    <h1>Me</h1>
    <section class="card" aria-label="Profile">
      <strong>{{ store.session()?.name }}</strong>
      <p class="meta">General Medicine · {{ store.facility()?.name }}</p>
    </section>
    <h2>Appearance</h2>
    <div class="segments" role="group" aria-label="Appearance">
      @for (option of appearances; track option) {
        <button
          type="button"
          [attr.aria-pressed]="appearance.value() === option"
          (click)="appearance.set(option)"
        >
          {{ option | titlecase }}
        </button>
      }
    </div>
    <h2>Account</h2>
    <ul class="card list">
      <li>
        <a class="row" routerLink="/work/account"
          ><span class="main"><strong>Account and password</strong></span
          ><ng-icon name="next" aria-hidden="true"
        /></a>
      </li>
      <li>
        <button type="button" class="row" (click)="store.signOut()">
          <span class="main"><strong>Sign out</strong></span
          ><ng-icon name="logout" aria-hidden="true" />
        </button>
      </li>
    </ul>
    <h2>Add to your phone</h2>
    <p class="card">
      On iPhone, open TrueCare in Safari, tap Share and choose Add to Home Screen. On Android,
      choose Install app from the browser menu.
    </p>
  `,
  styleUrl: './doctor-screens.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DoctorMe {
  protected readonly store = inject(SessionStore);
  protected readonly appearance = inject(AppearancePreference);
  protected readonly appearances = appearances;
}
