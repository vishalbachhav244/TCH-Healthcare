import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api, errorMessage } from '../core/api';
import { SessionStore } from '../core/session';
import { demoPasswordMaxLength, demoPasswordMinLength } from '../domain/account-settings';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './account-settings.html',
  styles: `
    :host {
      display: block;
      max-width: 760px;
    }
    .account-card {
      padding: clamp(16px, 4vw, 26px);
      margin-block: 14px;
    }
    .account-card form {
      max-width: 440px;
      margin-block-start: 14px;
    }
    .recovery-code {
      overflow-wrap: anywhere;
      margin-block-start: 14px;
    }
    .recovery-code input {
      font-family: monospace;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountSettings {
  private readonly api = inject(Api);
  private readonly forms = inject(NonNullableFormBuilder);
  protected readonly store = inject(SessionStore);
  protected readonly active = signal<'password' | 'recovery'>('password');
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly recoveryCode = signal('');
  protected readonly copied = signal('');
  protected readonly passwordForm = this.forms.group({
    currentPassword: ['', [Validators.required, Validators.maxLength(demoPasswordMaxLength)]],
    newPassword: [
      '',
      [
        Validators.required,
        Validators.minLength(demoPasswordMinLength),
        Validators.maxLength(demoPasswordMaxLength),
      ],
    ],
    confirmation: ['', Validators.required],
  });
  protected readonly recoveryForm = this.forms.group({
    currentPassword: ['', [Validators.required, Validators.maxLength(demoPasswordMaxLength)]],
  });

  protected select(active: 'password' | 'recovery') {
    if (this.busy() || active === this.active()) return;
    this.error.set('');
    this.copied.set('');
    this.recoveryCode.set('');
    this.passwordForm.reset();
    this.recoveryForm.reset();
    this.active.set(active);
  }

  protected async change() {
    const session = this.store.session();
    if (!session || this.busy()) return;
    const { confirmation, ...fields } = this.passwordForm.getRawValue();
    if (this.passwordForm.invalid || fields.newPassword !== confirmation) {
      this.error.set(
        'Enter your current password and confirm a new password with 10 to 128 characters.',
      );
      return;
    }
    this.error.set('');
    this.busy.set(true);
    try {
      await this.api.changePassword(session.token, fields);
      this.passwordForm.reset();
      if (this.store.session()?.token === session.token) this.store.passwordChanged();
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected async generate() {
    const session = this.store.session();
    if (!session || this.busy()) return;
    if (this.recoveryForm.invalid) {
      this.error.set('Enter your current password.');
      return;
    }
    this.error.set('');
    this.copied.set('');
    this.busy.set(true);
    try {
      const { code } = await this.api.issueAccountRecovery(
        session.token,
        this.recoveryForm.controls.currentPassword.value,
      );
      this.recoveryForm.reset();
      if (this.store.session()?.token === session.token) this.recoveryCode.set(code);
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected async copyRecoveryCode(field: HTMLInputElement) {
    try {
      await navigator.clipboard.writeText(field.value);
      this.copied.set('Recovery code copied.');
    } catch {
      field.focus();
      field.select();
      this.copied.set('Copy the selected recovery code.');
    }
  }
}
