import {
  afterEveryRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { NgIcon } from '@ng-icons/core';
import { CdkTrapFocus } from '@angular/cdk/a11y';
import { SessionStore } from '../core/session';
import { appearances, AppearancePreference } from '../design-system/appearance';
import { labelStackedTables } from '../design-system/ios';
import { Brand } from '../design-system/brand';
import { navigation } from '../domain/workspaces';

/** Tab labels have to fit one fifth of a phone screen. */
const shortLabels: Record<string, string> = {
  'front-desk': 'Desk',
  appointments: 'Bookings',
  scheduling: 'Schedule',
  queue: 'Queue',
  clinical: 'Today',
  'my-patients': 'Patients',
  'my-schedule': 'Schedule',
  billing: 'Billing',
};

@Component({
  imports: [Brand, CdkTrapFocus, NgIcon, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './shell.html',
  host: { '(window:scroll)': 'onScroll()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Shell {
  protected readonly store = inject(SessionStore);
  private readonly router = inject(Router);
  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  protected readonly current = computed(
    () =>
      this.store.entries().find((entry) =>
        this.currentUrl()
          .split(/[?#]/)[0]
          .endsWith('/' + entry.resource),
      )?.title ??
      (this.currentUrl().split(/[?#]/)[0] === '/work/account' ? 'Account settings' : 'Workspace'),
  );
  protected readonly initials = computed(() =>
    this.store
      .session()
      ?.name.split(' ')
      .filter((word) => word !== 'Dr.')
      .slice(0, 2)
      .map((word) => word[0])
      .join(''),
  );
  protected readonly appearance = inject(AppearancePreference);
  protected readonly appearances = appearances;
  protected readonly menu = signal(false);
  protected readonly scrolled = signal(false);
  protected readonly screenTitle = signal('');
  protected readonly tabEntries = computed(() =>
    this.store.entries().slice(0, this.store.clinician() ? 5 : 4),
  );
  private readonly main = viewChild<ElementRef<HTMLElement>>('main');
  private menuOpener?: HTMLElement;
  protected readonly patientLayout = computed(() => this.store.initialRoute() === 'portal');
  protected readonly portalWorkspace = computed(
    () => this.patientLayout() && this.currentUrl().split(/[?#]/)[0] === '/work/portal',
  );
  protected readonly portalQueue = computed(
    () =>
      this.portalWorkspace() &&
      this.router.parseUrl(this.currentUrl()).queryParams['view'] === 'queue',
  );
  private readonly menuToggle = viewChild<ElementRef<HTMLButtonElement>>('menuToggle');

  constructor() {
    // Staff on tablet and desktop use the clinical layer. Patients, and staff on phones, keep iOS.
    const document = inject(DOCUMENT);
    const root = document.documentElement;
    const phone = document.defaultView!.matchMedia('(max-width: 760px)');
    const compact = signal(phone.matches);
    const resize = () => compact.set(phone.matches);
    phone.addEventListener('change', resize);
    inject(DestroyRef).onDestroy(() => phone.removeEventListener('change', resize));
    effect(() => {
      if (this.patientLayout() || compact()) root.removeAttribute('data-experience');
      else root.setAttribute('data-experience', 'clinical');
    });
    inject(DestroyRef).onDestroy(() => root.removeAttribute('data-experience'));
    afterEveryRender(() => {
      const main = this.main()?.nativeElement;
      if (main && !this.patientLayout()) labelStackedTables(main);
    });
    effect(() => {
      if (!this.store.session()) {
        void this.router.navigateByUrl('/sign-in', { replaceUrl: true });
        return;
      }
      const path = this.currentUrl().split(/[?#]/)[0];
      const active = navigation.find((entry) => path === '/work/' + entry.resource);
      if (active && !this.store.allowed(active.resource)) {
        void this.router.navigateByUrl('/denied', { replaceUrl: true });
      }
    });
  }

  protected async signOut() {
    await this.store.signOut();
  }

  protected closeMenu() {
    if (!this.menu()) return;
    this.menu.set(false);
    (this.menuOpener ?? this.menuToggle()?.nativeElement)?.focus();
    this.menuOpener = undefined;
  }

  protected tabLabel(entry: { resource: string; title: string }) {
    return shortLabels[entry.resource] ?? entry.title.split(' ')[0];
  }

  protected openMenu(opener: HTMLElement) {
    this.menuOpener = opener;
    this.menu.set(true);
  }

  protected onScroll() {
    const scrolled = window.scrollY > 52;
    if (scrolled)
      this.screenTitle.set(
        this.main()?.nativeElement.querySelector('h1')?.textContent?.trim() ?? '',
      );
    this.scrolled.set(scrolled);
  }
}
