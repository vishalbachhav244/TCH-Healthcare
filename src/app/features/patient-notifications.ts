import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  output,
  signal,
} from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { Api, errorMessage } from '../core/api';
import { facilityQuery } from '../core/query';
import { SessionStore } from '../core/session';
import { PatientNotificationPreferences } from './patient-notification-preferences';
import type {
  PatientNotificationRead,
  PatientNotificationTarget,
} from '../domain/patient-notifications';

@Component({
  selector: 'tc-patient-notifications',
  imports: [DatePipe, NgIcon, PatientNotificationPreferences],
  templateUrl: './patient-notifications.html',
  styles: `
    :host {
      display: block;
    }
    .inbox-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
      margin-block-end: 8px;
    }
    .inbox-controls {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      justify-content: space-between;
      margin-block: 12px;
    }
    .inbox-actions {
      display: flex;
      flex: 0 1 auto;
      flex-wrap: wrap;
      gap: 8px;
    }
    .inbox-status {
      margin-inline-start: 6px;
    }
    .inbox-rows {
      list-style: none;
      padding: 0;
      margin: 0;
    }
    .inbox-rows li + li {
      border-block-start: 1px solid var(--line);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientNotifications {
  private readonly api = inject(Api);
  private readonly session = inject(SessionStore);
  readonly viewOpened = output<PatientNotificationTarget>();
  protected readonly reload = signal(0);
  protected readonly unreadOnly = signal(false);
  protected readonly busy = signal(false);
  protected readonly notice = signal('');
  protected readonly error = signal('');
  private readonly scope = computed(() => ({
    token: this.session.session()?.token ?? '',
    facility: this.session.facility()?.id ?? '',
    reload: this.reload(),
  }));
  protected readonly data = facilityQuery(this.scope, ({ token, facility }) =>
    this.api.patientNotifications(token, facility),
  );
  protected readonly rows = computed(() => {
    const data = this.data();
    return data.state === 'ready' ? data.data : [];
  });
  protected readonly unread = computed(() => this.rows().filter((row) => row.readAt === undefined));
  protected readonly visible = computed(() => (this.unreadOnly() ? this.unread() : this.rows()));

  protected async mark(change: PatientNotificationRead, heading: HTMLElement) {
    if (this.busy()) return;
    const scope = this.scope();
    heading.focus();
    this.notice.set('');
    this.error.set('');
    this.busy.set(true);
    try {
      await this.api.markPatientNotifications(scope.token, scope.facility, change);
      if (scope === this.scope())
        this.notice.set(
          change.action === 'read-all' ? 'All updates marked as read.' : 'Update marked as read.',
        );
    } catch (error) {
      if (scope === this.scope()) this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
