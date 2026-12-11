import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Api } from './api';
import { evaluationAvailable } from './evaluation';
import { configurationChanges, sessionChanges } from './events';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, from, switchMap } from 'rxjs';
import {
  workspaceEnabled,
  navigation,
  platformResources,
  type Resource,
  clinicianResources,
} from '../domain/workspaces';
import type { Facility, Session } from '../domain/operations';
import type { PatientRegistration } from '../domain/registration';

@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly api = inject(Api);
  private readonly identity = signal<Session | undefined>(undefined);
  private readonly allowedFacilities = signal<Facility[]>([]);
  private readonly facilityId = signal('');
  private readonly notice = signal('');
  private expiry?: ReturnType<typeof setTimeout>;
  private restorePromise?: Promise<void>;
  readonly session = this.identity.asReadonly();
  readonly signInNotice = this.notice.asReadonly();
  readonly facilities = this.allowedFacilities.asReadonly();
  readonly facility = computed(() =>
    this.facilities().find((facility) => facility.id === this.facilityId()),
  );
  /** A clinician has a profile linked to their own list. */
  readonly clinician = computed(
    () => !!this.session()?.facilityAccess[this.facility()?.id ?? '']?.practitionerId,
  );
  // The drafting tool stays out of the clinician's menu while unused; its route still works.
  readonly entries = computed(() =>
    navigation.filter(
      (entry) =>
        this.allowed(entry.resource) && !(this.clinician() && entry.resource === 'automation'),
    ),
  );
  readonly initialRoute = computed<Resource | 'denied'>(
    () => this.entries().at(0)?.resource ?? 'denied',
  );
  readonly home = computed(() =>
    this.initialRoute() === 'denied' ? '/denied' : '/work/' + this.initialRoute(),
  );
  private readonly access = computed(
    () => this.session()?.facilityAccess[this.facility()?.id ?? ''],
  );

  constructor() {
    configurationChanges
      .pipe(
        switchMap(() => {
          const token = this.session()?.token;
          return token
            ? from(Promise.all([this.api.session(token), this.api.facilities(token)])).pipe(
                catchError(() => EMPTY),
              )
            : EMPTY;
        }),
        takeUntilDestroyed(),
      )
      .subscribe(([session, facilities]) => {
        if (this.session()?.token === session.token) this.applyAccess(session, facilities);
      });
    sessionChanges
      .pipe(
        switchMap(() => {
          const token = this.session()?.token;
          return token
            ? from(this.api.session(token)).pipe(
                catchError((error: unknown) => {
                  if (
                    error instanceof HttpErrorResponse &&
                    error.status === 401 &&
                    this.session()?.token === token
                  ) {
                    this.notice.set('This session ended. Sign in again to continue.');
                    this.clear();
                  }
                  return EMPTY;
                }),
              )
            : EMPTY;
        }),
        takeUntilDestroyed(),
      )
      .subscribe();
  }

  restore() {
    return (this.restorePromise ??= this.restoreFromStorage());
  }

  private async restoreFromStorage() {
    const token = evaluationAvailable ? sessionStorage.getItem('truecare-session') : null;
    if (!token) return;
    try {
      await this.accept(await this.api.session(token));
    } catch {
      this.clear();
    }
  }

  async signIn(account: string, password: string) {
    await this.accept(await this.api.login(account, password));
  }

  async registerPatient(fields: PatientRegistration) {
    await this.accept(await this.api.registerPatient(fields));
  }

  async signOut() {
    const token = this.session()?.token;
    this.clear();
    if (token) await this.api.logout(token).catch(() => undefined);
  }

  passwordChanged() {
    this.notice.set('Password changed. Sign in with your new password.');
    this.clear();
  }

  allowed(resource: Resource) {
    const entry = navigation.find((item) => item.resource === resource);
    return (
      !!entry &&
      (platformResources.includes(resource)
        ? !!this.session()?.workspaces.includes(entry.workspace) && this.canPerform(resource)
        : !!this.access()?.workspaces.includes(entry.workspace)) &&
      workspaceEnabled(this.facility(), entry.workspace) &&
      (!clinicianResources.includes(resource) || this.clinician()) &&
      // Assessment belongs to nursing staff, not to everyone who can see the queue.
      (resource !== 'triage' || this.canPerform(resource))
    );
  }

  writeAllowed(resource: Resource) {
    return this.allowed(resource) && this.canPerform(resource);
  }

  canPerform(action: string) {
    return platformResources.includes(action)
      ? !!this.session()?.writes.includes(action)
      : !!this.access()?.writes.includes(action);
  }

  selectFacility(id: string) {
    if (!this.facilities().some((item) => item.id === id)) return;
    this.facilityId.set(id);
    sessionStorage.setItem('truecare-facility', id);
  }

  private async accept(session: Session) {
    this.applyAccess(session, await this.api.facilities(session.token));
    this.notice.set('');
    sessionStorage.setItem('truecare-session', session.token);
    clearTimeout(this.expiry);
    this.expiry = setTimeout(() => this.clear(), Math.max(0, session.expiresAt - Date.now()));
  }

  private applyAccess(session: Session, facilities: Facility[]) {
    this.allowedFacilities.set(
      facilities.filter((facility) => !!session.facilityAccess[facility.id]),
    );
    const storedFacility = sessionStorage.getItem('truecare-facility');
    const selected =
      this.facilities().find((facility) => facility.id === storedFacility) ?? this.facilities()[0];
    if (selected) this.selectFacility(selected.id);
    else {
      this.facilityId.set('');
      sessionStorage.removeItem('truecare-facility');
    }
    this.identity.set(session);
  }

  private clear() {
    clearTimeout(this.expiry);
    this.identity.set(undefined);
    this.allowedFacilities.set([]);
    this.facilityId.set('');
    sessionStorage.removeItem('truecare-session');
    sessionStorage.removeItem('truecare-facility');
  }
}
