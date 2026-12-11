import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('checks patients in and takes a new walk-in through to the queue', async ({ page }) => {
  await page.goto('/sign-in');
  await page.getByLabel(/account/i).fill('reception');
  await page.getByLabel('Password').fill('Pass@2027');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL(/work\/front-desk/);
  await expect(page.getByRole('heading', { name: 'Front desk' })).toBeVisible();

  const expected = page.getByRole('region', { name: 'Expected today' }).getByRole('listitem');
  await expect(expected.first()).toBeVisible();
  const before = await expected.count();
  await expected
    .first()
    .getByRole('button', { name: /^Check in/ })
    .click();
  await expect(page.getByRole('status').filter({ hasText: 'is checked in' })).toBeVisible();
  await expect(expected).toHaveCount(before - 1);

  await page.getByRole('button', { name: 'Walk-in', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Walk-in patient' });
  await dialog.getByRole('button', { name: 'Register a new patient' }).click();
  await dialog.getByLabel('Full name').fill('Farhan Qureshi');
  await dialog.getByLabel('Age').fill('34');
  await dialog.getByLabel('Mobile number').fill('123');
  await dialog.getByLabel('Doctor').selectOption({ index: 1 });
  await dialog.getByRole('button', { name: 'Add to queue' }).click();
  await expect(dialog.getByRole('alert')).toContainText('10-digit mobile');
  await dialog.getByLabel('Mobile number').fill('9800012345');
  await dialog.getByRole('button', { name: 'Add to queue' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('status').filter({ hasText: 'Farhan Qureshi' })).toBeVisible();

  // The same mobile number is flagged before a second record is made.
  await page.getByRole('button', { name: 'Walk-in', exact: true }).click();
  await dialog.getByRole('button', { name: 'Register a new patient' }).click();
  await dialog.getByLabel('Full name').fill('F Qureshi');
  await dialog.getByLabel('Age').fill('34');
  await dialog.getByLabel('Mobile number').fill('9800012345');
  await dialog.getByLabel('Doctor').selectOption({ index: 2 });
  await dialog.getByRole('button', { name: 'Add to queue' }).click();
  await expect(dialog.getByRole('alert')).toContainText('Possible duplicate: Farhan Qureshi');
  await dialog.getByRole('button', { name: 'Close' }).click();

  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  }
});

test('works through a missed appointment', async ({ page }) => {
  await page.goto('/sign-in');
  await page.getByLabel(/account/i).fill('reception');
  await page.getByLabel('Password').fill('Pass@2027');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL(/work\/front-desk/, { timeout: 40_000 });
  const missed = page.getByRole('region', { name: 'Missed appointments' });
  await expect(missed.getByRole('listitem').first()).toBeVisible();
  const before = await missed.getByRole('listitem').count();
  await missed.getByRole('combobox').first().selectOption('Will rebook');
  await expect(page.getByRole('status').filter({ hasText: 'Follow-up recorded' })).toBeVisible();
  await expect(missed.getByRole('listitem')).toHaveCount(before - 1);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
