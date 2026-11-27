import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { Api, errorMessage } from '../core/api';
import { facilityQuery } from '../core/query';
import { SessionStore } from '../core/session';
import {
  invitationPageSize,
  type InvitationDuration,
  type InvitationEntry,
  type IssuedInvitation,
} from '../domain/registration';

@Component({
  selector: 'tc-patient-invitations',
  imports: [DatePipe, NgIcon, ReactiveFormsModule],
  templateUrl: './patient-invitations.html',
  styles: `
    @media (max-width: 520px) {
      th,
      td,
      th:first-child,
      td:first-child {
        padding-inline: 8px;
      }

      td:nth-child(3) {
        white-space: normal;
      }

      td:last-child .text-button {
        padding-inline: 0;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientInvitations {
  private readonly api = inject(Api);
  private readonly store = inject(SessionStore);
  private readonly confirmation = viewChild<ElementRef<HTMLDialogElement>>('confirmation');
  private readonly scope = computed(() => ({
    token: this.store.session()?.token ?? '',
    facility: this.store.facility()?.id ?? '',
  }));
  protected readonly offset = signal(0);
  protected readonly reload = signal(0);
  protected readonly size = invitationPageSize;
  protected readonly busy = signal(false);
  protected readonly notice = signal('');
  protected readonly error = signal('');
  protected readonly hours = new FormControl<InvitationDuration>(24, { nonNullable: true });
  protected readonly target = signal<InvitationEntry | undefined>(undefined);
  protected readonly issued = signal<IssuedInvitation | undefined>(undefined);
  private readonly params = computed(() => ({
    ...this.scope(),
    offset: this.offset(),
    reload: this.reload(),
  }));
  protected readonly data = facilityQuery(this.params, ({ token, facility, offset }) =>
    this.api.patientInvitations(token, facility, offset),
  );

  constructor() {
    effect(() => {
      this.scope();
      this.offset.set(0);
      this.issued.set(undefined);
      this.target.set(undefined);
      this.confirmation()?.nativeElement.close();
      this.notice.set('');
      this.error.set('');
    });
    effect((cleanup) => {
      const state = this.data();
      if (state.state !== 'ready') return;
      const issued = this.issued();
      if (
        issued &&
        state.data.entries.some((row) => row.id === issued.id && row.status !== 'Available')
      )
        this.issued.set(undefined);
      const expirations = state.data.entries.flatMap((row) =>
        row.status === 'Available' && row.expiresAt !== undefined ? [row.expiresAt] : [],
      );
      if (!expirations.length) return;
      const timer = setTimeout(
        () => this.reload.update((value) => value + 1),
        Math.max(0, Math.min(...expirations) - Date.now()),
      );
      cleanup(() => clearTimeout(timer));
    });
  }

  protected reference(id: string) {
    return id.slice(-8).toUpperCase();
  }

  protected page(offset: number) {
    this.issued.set(undefined);
    this.offset.set(offset);
  }

  protected async copyCode(field: HTMLInputElement) {
    const receipt = this.issued();
    if (!receipt) return;
    const scope = this.scope();
    try {
      await navigator.clipboard.writeText(receipt.code);
      if (scope === this.scope()) this.notice.set('Invitation code copied.');
    } catch {
      if (scope === this.scope()) {
        field.focus();
        field.select();
        this.notice.set('Copy the selected invitation code.');
      }
    }
  }

  protected async issue() {
    if (this.busy()) return;
    const scope = this.scope();
    this.busy.set(true);
    this.error.set('');
    this.notice.set('');
    this.issued.set(undefined);
    try {
      const receipt = await this.api.issuePatientInvitation(
        scope.token,
        scope.facility,
        this.hours.value,
      );
      if (scope === this.scope()) {
        this.offset.set(0);
        this.issued.set(receipt);
      }
    } catch (error) {
      if (scope === this.scope()) this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected confirm(dialog: HTMLDialogElement, entry: InvitationEntry) {
    this.error.set('');
    this.target.set(entry);
    dialog.showModal();
  }

  protected async revoke(dialog: HTMLDialogElement) {
    const entry = this.target();
    if (!entry || this.busy()) return;
    const scope = this.scope();
    this.busy.set(true);
    this.error.set('');
    try {
      await this.api.revokePatientInvitation(scope.token, scope.facility, entry.id);
      if (scope === this.scope()) {
        if (this.issued()?.id === entry.id) this.issued.set(undefined);
        this.notice.set('Invitation revoked.');
        dialog.close();
      }
    } catch (error) {
      if (scope === this.scope()) this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
