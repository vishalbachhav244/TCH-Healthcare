export const recoveryCodePattern = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i;
export const demoPasswordMinLength = 10;
export const demoPasswordMaxLength = 128;

export function validDemoPassword(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length >= demoPasswordMinLength &&
    value.length <= demoPasswordMaxLength &&
    !!value.trim()
  );
}

export interface PasswordChange {
  currentPassword: string;
  newPassword: string;
}

export interface PasswordReset {
  account: string;
  recoveryCode: string;
  newPassword: string;
}

export interface AccountRecoveryCode {
  code: string;
}
