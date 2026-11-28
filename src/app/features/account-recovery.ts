import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Api, errorMessage } from '../core/api';
import { Brand } from '../design-system/brand';
import {
  demoPasswordMaxLength,
  demoPasswordMinLength,
  recoveryCodePattern,
} from '../domain/account-settings';
import { readPublicAppointment } from '../domain/public-care';
import { accountPattern } from '../domain/registration';

@Component({
  imports: [Brand, ReactiveFormsModule, RouterLink],
  templateUrl: './account-recovery.html',
  styleUrl: './patient-registration.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountRecovery {
  private readonly api = inject(Api);
  protected readonly selectedVisit = readPublicAppointment(
    inject(ActivatedRoute).snapshot.queryParamMap,
  );
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly complete = signal(false);
  protected readonly form = inject(NonNullableFormBuilder).group({
    account: ['', [Validators.required, Validators.pattern(accountPattern)]],
    recoveryCode: ['', [Validators.required, Validators.pattern(recoveryCodePattern)]],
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

  protected async recover() {
    if (this.busy() || this.complete()) return;
    this.form.controls.recoveryCode.setValue(this.form.controls.recoveryCode.value.trim());
    const { confirmation, ...request } = this.form.getRawValue();
    if (this.form.invalid || confirmation !== request.newPassword) {
      this.error.set(
        'Check your account ID and recovery code, and confirm a new password with 10 to 128 characters.',
      );
      return;
    }
    this.error.set('');
    this.busy.set(true);
    try {
      await this.api.resetPassword(request);
      this.form.reset();
      this.complete.set(true);
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
