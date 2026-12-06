import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { demoAccountPassword } from '../src/app/mocks/credentials';

test('issues, claims and revokes facility enrollment invitations', async ({ page }, testInfo) => {
  await page.goto('/sign-in');
  await page.getByLabel('Account ID').fill('reception');
  await page.getByLabel('Password', { exact: true }).fill(demoAccountPassword);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/work\//, { timeout: 20_000 });
  await page.goto('/work/patients');
  await page.getByRole('button', { name: 'Enrollment invitations' }).click();
  const history = page.getByRole('region', { name: 'Invitation history' });
  const issue = page.getByRole('button', { name: 'Issue invitation' });
  const receipt = page.getByRole('group', { name: 'Issued invitation' });
  const code = receipt.getByLabel('Invitation code');
  await page.getByLabel('Expires after').selectOption({ label: '7 days' });
  await issue.click();
  await expect(code).toBeVisible();
  const firstCode = await code.inputValue();
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await receipt.getByRole('button', { name: 'Copy code' }).click();
  await expect(page.getByText('Invitation code copied.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(firstCode);
  const firstReference = (await receipt.innerText()).match(/Reference ([A-F0-9]{8})/)![1];
  const firstRow = history.getByRole('row', { name: new RegExp(firstReference) });
  await expect(firstRow).toContainText('Available');
  const revoke = firstRow.getByRole('button', { name: 'Revoke' });
  await revoke.focus();
  await page.keyboard.press('Enter');
  const confirm = page.getByRole('dialog', { name: 'Revoke invitation' });
  await expect(confirm).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(revoke).toBeFocused();
  await revoke.click();
  await confirm.getByRole('button', { name: 'Confirm revocation' }).click();
  await expect(firstRow).toContainText('Revoked');
  await expect(code).toHaveCount(0);

  await issue.click();
  await expect(code).toBeVisible();
  const secondCode = await code.inputValue();
  const secondReference = (await receipt.innerText()).match(/Reference ([A-F0-9]{8})/)![1];
  const guest = await page.context().newPage();
  await guest.goto('/register');
  await guest.getByLabel('Facility', { exact: true }).selectOption('mer-central');
  await guest.getByLabel('Invitation code').fill(firstCode);
  await guest.getByLabel('Account ID').fill('invitedpatient8');
  await guest.getByLabel('Demo password').fill('Synthetic-Enrollment-29');
  await guest.getByLabel('Confirm password').fill('Synthetic-Enrollment-29');
  await guest.getByRole('button', { name: 'Create account' }).click();
  await expect(guest.getByRole('alert')).toContainText('This invitation is unavailable');
  await guest.getByLabel('Invitation code').fill(secondCode);
  await guest.getByRole('button', { name: 'Create account' }).click();
  await expect(guest).toHaveURL('/work/portal');
  const secondRow = history.getByRole('row', { name: new RegExp(secondReference) });
  await expect(secondRow).toContainText('Claimed');
  await expect(code).toHaveCount(0);
  await page.reload();
  await page.getByRole('button', { name: 'Enrollment invitations' }).click();
  await expect(secondRow).toContainText('Claimed');
  await expect(firstRow).toContainText('Revoked');
  for (const width of [390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  }
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await history.evaluate((table) => table.scrollWidth <= table.clientWidth)).toBe(true);
  expect(
    (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze())
      .violations,
  ).toEqual([]);
  await page.screenshot({
    path: testInfo.outputPath('patient-invitations-390.png'),
    animations: 'disabled',
  });
});
