import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  output,
  signal,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { Api, errorMessage } from '../core/api';
import { SessionStore } from '../core/session';

@Component({
  selector: 'tc-patient-notification-preferences',
  imports: [NgIcon, ReactiveFormsModule],
  templateUrl: './patient-notification-preferences.html',
  styles: `
    fieldset {
      margin: 0;
      min-inline-size: 0;
      border: 1px solid var(--line);
      border-radius: 10px;
      padding: 6px 12px 10px;
    }
    fieldset label {
      display: flex;
      align-items: center;
      gap: 8px;
      min-block-size: 32px;
    }
    fieldset input {
      width: 1.125rem;
      height: 1.125rem;
      min-height: 0;
      padding: 0;
      flex: 0 0 auto;
      margin: 0;
      accent-color: var(--teal);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientNotificationPreferences {
  private readonly api = inject(Api);
  private readonly session = inject(SessionStore);
  private readonly scope = computed(() => ({
    token: this.session.session()?.token ?? '',
    facility: this.session.facility()?.id ?? '',
  }));
  private request = 0;
  private version = 0;
  private loadedScope?: { token: string; facility: string };
  readonly saved = output<void>();
  protected readonly state = signal<'loading' | 'ready' | 'error' | 'conflict'>('loading');
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly form = inject(NonNullableFormBuilder).group({
    appointments: true,
    reports: true,
    bills: true,
  });

  protected guardCancel(event: Event) {
    if (this.saving()) event.preventDefault();
  }

  protected async load(dialog: HTMLDialogElement) {
    const scope = this.scope();
    const request = ++this.request;
    this.error.set('');
    this.state.set('loading');
    try {
      const {
        appointments,
        reports,
        bills = true,
        version,
      } = await this.api.patientNotificationPreferences(scope.token, scope.facility);
      if (request !== this.request || !dialog.open) return;
      if (scope !== this.scope()) throw new Error('Facility changed');
      this.loadedScope = scope;
      this.version = version;
      this.form.reset({ appointments, reports, bills });
      this.state.set('ready');
    } catch (error) {
      if (request !== this.request || !dialog.open) return;
      this.error.set(errorMessage(error));
      this.state.set('error');
    }
  }

  protected async save(dialog: HTMLDialogElement) {
    if (this.saving() || this.state() !== 'ready' || !this.form.dirty) return;
    const scope = this.scope();
    if (scope !== this.loadedScope) {
      this.error.set('The active facility or session changed. Reload saved preferences.');
      this.state.set('conflict');
      return;
    }
    this.error.set('');
    this.saving.set(true);
    try {
      await this.api.savePatientNotificationPreferences(scope.token, scope.facility, {
        ...this.form.getRawValue(),
        version: this.version,
      });
      dialog.close();
      this.saved.emit();
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 409) this.state.set('conflict');
      this.error.set(errorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }
}
