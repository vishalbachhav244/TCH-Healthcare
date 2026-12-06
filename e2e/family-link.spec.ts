import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { demoAccountPassword } from '../src/app/mocks/credentials';

test('links a newly registered caregiver and shares appointments by patient consent', async ({
  page,
}, testInfo) => {
  await page.goto('/');
  await page.getByLabel('Account ID').fill('patient');
  await page.getByLabel('Password', { exact: true }).fill(demoAccountPassword);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL('/work/portal', { timeout: 20_000 });
  const caregiver = await page.context().newPage();
  await caregiver.goto('/register');
  await caregiver.getByLabel('Facility', { exact: true }).selectOption('mer-central');
  await caregiver.getByLabel('Invitation code').fill('H4K9-M7Q2-V6N3');
  await caregiver.getByLabel('Account ID').fill('newcaregiver31');
  await caregiver.getByLabel('Demo password').fill('Synthetic-Family-31');
  await caregiver.getByLabel('Confirm password').fill('Synthetic-Family-31');
  await caregiver.getByRole('button', { name: 'Create account' }).click();
  await expect(caregiver).toHaveURL('/work/portal');
  await caregiver.getByRole('link', { name: 'Sharing', exact: true }).click();
  await caregiver.getByRole('button', { name: 'Family profiles', exact: true }).click();
  await caregiver.getByRole('button', { name: 'Generate caregiver code' }).click();
  const receipt = caregiver.getByLabel('Your caregiver code');
  await expect(receipt).toHaveValue(/^[\da-f-]{36}$/);
  await page.getByRole('link', { name: 'Sharing', exact: true }).click();
  await page.getByRole('button', { name: 'Family profiles', exact: true }).click();
  await page.getByRole('button', { name: 'Link a caregiver' }).press('Enter');
  await page.getByLabel('Caregiver matching code').fill(await receipt.inputValue());
  await page.getByLabel('Caregiver’s relationship to you').selectOption('Adult child');
  await page.getByRole('button', { name: 'Link profile', exact: true }).click();
  await expect(
    page.getByText('Family profile linked. Choose Grant access to share care.'),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Link a caregiver' })).toBeFocused();
  const family = caregiver.getByRole('region', { name: 'Family profiles', exact: true });
  await expect(family).toContainText('Adult child');
  await expect(family).toContainText('Waiting for permission.');
  await expect(family.getByRole('button', { name: 'Open family profile' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Grant access', exact: true }).click();
  await page.getByLabel(/View and book appointments/).check();
  await page.getByRole('button', { name: 'Save access' }).click();
  await family.getByRole('button', { name: 'Open family profile' }).click();
  const care = caregiver.getByRole('region', { name: 'Ananya Sharma’s care' });
  await expect(care.getByRole('button', { name: 'Book family appointment' })).toBeVisible();
  await expect(care).toContainText('Document access has not been shared.');
  await caregiver.reload();
  await expect(family).toContainText('Adult child');
  await expect(family.getByRole('button', { name: 'Open family profile' })).toBeVisible();
  for (const width of [390, 768, 1024, 1440]) {
    await caregiver.setViewportSize({ width, height: 900 });
    expect(
      await caregiver.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
  await caregiver.setViewportSize({ width: 390, height: 844 });
  expect(
    (
      await new AxeBuilder({ page: caregiver })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze()
    ).violations,
  ).toEqual([]);
  await caregiver.screenshot({
    path: testInfo.outputPath('family-link-390.png'),
    animations: 'disabled',
  });
});
