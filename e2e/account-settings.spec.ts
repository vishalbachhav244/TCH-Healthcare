import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const account = 'recoverdemo';
const original = 'Test-Initial-Pass-34';
const changed = 'Test-Changed-Pass-34';
const recovered = 'Test-Recovered-Pass-34';

async function signIn(page: Page, password: string) {
  await page.getByLabel('Account ID').fill(account);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}

async function openProfile(page: Page) {
  await page.getByLabel('Account menu').press('Enter');
  await page.getByRole('link', { name: 'Account settings' }).press('Enter');
  await expect(page.getByRole('heading', { name: 'Account settings' })).toBeVisible();
}

test('changes and recovers an invited patient password while ending other open sessions', async ({
  page,
}, testInfo) => {
  test.setTimeout(100_000);
  await page.goto('/work/account');
  await expect(page).toHaveURL('/sign-in');
  await page.getByRole('link', { name: 'Create patient account' }).click();
  await page.getByLabel('Facility', { exact: true }).selectOption('mer-central');
  await page.getByLabel('Invitation code').fill('H4K9-M7Q2-V6N3');
  await page.getByLabel('Account ID').fill(account);
  await page.getByLabel('Demo password', { exact: true }).fill(original);
  await page.getByLabel('Confirm password').fill(original);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL('/work/portal');
  await openProfile(page);
  await expect(page.getByRole('region', { name: 'Profile' })).toContainText(account);
  await page.getByLabel('Current password', { exact: true }).fill(original);
  await page.getByLabel('New password', { exact: true }).fill(changed);
  await page.getByLabel('Confirm new password', { exact: true }).fill(changed);
  await page.getByRole('button', { name: 'Save new password' }).click();
  await expect(page).toHaveURL('/sign-in');
  await expect(page.getByRole('status')).toContainText('Password changed.');
  await signIn(page, original);
  await expect(page.getByRole('alert')).toContainText('was not recognised');
  await signIn(page, changed);
  await expect(page).toHaveURL('/work/portal');
  await openProfile(page);
  await page.getByRole('button', { name: 'Recovery code', exact: true }).press('Enter');
  for (const width of [390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  }
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze())
      .violations,
  ).toEqual([]);
  await page.screenshot({
    path: testInfo.outputPath('account-settings-390.png'),
    animations: 'disabled',
  });
  await page.getByLabel('Current password').fill(changed);
  await page.getByRole('button', { name: 'Generate recovery code' }).click();
  const code = page.getByLabel('Your recovery code');
  await expect(code).toHaveValue(/^[a-f\d-]{36}$/i);

  const recovery = await page.context().newPage();
  await recovery.goto('/sign-in');
  await recovery.getByRole('link', { name: 'Forgot password?' }).press('Enter');
  await expect(recovery).toHaveURL('/recover-account');
  await recovery.setViewportSize({ width: 390, height: 844 });
  expect(
    (await new AxeBuilder({ page: recovery }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze())
      .violations,
  ).toEqual([]);
  await recovery.screenshot({
    path: testInfo.outputPath('account-recovery-390.png'),
    animations: 'disabled',
  });
  await recovery.getByLabel('Account ID').fill(account);
  await recovery.getByLabel('Recovery code', { exact: true }).fill(await code.inputValue());
  await recovery.getByLabel('New password', { exact: true }).fill(recovered);
  await recovery.getByLabel('Confirm new password', { exact: true }).fill(recovered);
  await recovery.getByRole('button', { name: 'Reset password' }).click();
  await expect(recovery.getByRole('status')).toContainText('Password reset.');
  await expect(page).toHaveURL('/sign-in');
  await expect(page.getByRole('status')).toContainText('This session ended.');
  await recovery.getByRole('link', { name: 'Continue to sign in' }).click();
  await signIn(recovery, recovered);
  await expect(recovery).toHaveURL('/work/portal');
});
