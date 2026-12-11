import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('gives the clinician a five-tab phone app over their own patients', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/sign-in');
  await page.getByLabel(/account/i).fill('clinician');
  await page.locator('#password').fill('Pass@2027');
  await page.locator('button[type=submit]').click();
  await page.waitForURL(/work\/clinical/);

  const tabs = page.getByRole('navigation', { name: 'Primary' });
  await expect(tabs.getByRole('link')).toHaveText(['Today', 'Patients', 'Schedule', 'Inbox', 'Me']);
  const accessible = async () => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(
      (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze())
        .violations,
    ).toEqual([]);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  };

  await tabs.getByRole('link', { name: 'Patients' }).click();
  await page.getByRole('searchbox', { name: 'Search my patients' }).fill('Ishita Rao');
  await page.getByRole('button', { name: /Ishita Rao/ }).click();
  const record = page.getByRole('dialog', { name: 'Ishita Rao' });
  await expect(record.getByRole('region', { name: 'Patient at a glance' })).toContainText(
    'Penicillin',
  );
  await record.getByRole('button', { name: 'Close' }).click();
  await accessible();

  await tabs.getByRole('link', { name: 'Schedule' }).click();
  await expect(page.getByRole('list', { name: 'Morning' })).toContainText('Fever and sore throat');
  const days = page.getByRole('group', { name: 'Days' }).getByRole('button');
  await expect(days).toHaveCount(31);
  // Two weeks back there are written notes to read.
  await days.nth(1).click();
  await page.getByRole('list', { name: 'Morning' }).getByRole('button').first().click();
  const past = page.getByRole('dialog').getByRole('region', { name: 'This visit' });
  await expect(past).toContainText('Plan:');
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
  // And two weeks ahead there are bookings.
  await days.nth(29).click();
  await expect(page.getByRole('list', { name: 'Afternoon' })).toContainText('Booked');
  await accessible();

  await tabs.getByRole('link', { name: 'Inbox' }).click();
  const review = page.getByRole('button', { name: 'Mark reviewed' });
  const first = page.getByRole('article').first();
  await review.first().click();
  await expect(first).toContainText('Reviewed');
  await page.reload();
  await expect(page.getByRole('article').first()).toContainText('Reviewed');
  await page.getByRole('button', { name: /Follow-ups/ }).click();
  await expect(page.getByRole('list', { name: 'Follow-ups' })).toContainText('Overdue');
  await accessible();

  await tabs.getByRole('link', { name: 'Me' }).click();
  await expect(page.getByRole('region', { name: 'Profile' })).toContainText('Dr. Nandita Rao');
  await accessible();
});

test('shows a dated record with family history the clinician can add to', async ({ page }) => {
  await page.goto('/sign-in');
  await page.getByLabel(/account/i).fill('clinician');
  await page.locator('#password').fill('Pass@2027');
  await page.locator('button[type=submit]').click();
  await page.waitForURL(/work\/clinical/, { timeout: 40_000 });
  await page.goto('/work/my-patients');
  await page
    .getByRole('list', { name: 'My patients' })
    .getByRole('button')
    .filter({ hasText: 'Seen' })
    .first()
    .click();
  const sheet = page.getByRole('dialog');
  const family = sheet.getByRole('region', { name: 'Family history and immunizations' });
  await family.getByText('Add to the record').click();
  await family.getByLabel('Condition or vaccine').fill('Glaucoma');
  await family.getByLabel('Relative or note').fill('Grandmother');
  await family.getByRole('button', { name: 'Save' }).click();
  await expect(family).toContainText('Glaucoma');
  const timeline = sheet.getByRole('region', { name: 'Timeline' });
  await timeline.getByLabel('Show').selectOption('Visit');
  await expect(timeline.getByRole('listitem').first()).toContainText('Visit');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
