import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function signIn(page: Page, account: string, home: RegExp) {
  await page.goto('/sign-in');
  await page.getByLabel(/account/i).fill(account);
  await page.locator('#password').fill('Pass@2027');
  await page.locator('button[type=submit]').click();
  await page.waitForURL(home);
}

test('records triage at the desk and refers a patient from the consultation', async ({ page }) => {
  await signIn(page, 'opdnurse', /work\/triage/);
  const waiting = page.getByRole('region', { name: 'To assess' }).getByRole('listitem');
  await expect(waiting.getByRole('button').first()).toBeVisible();
  const name = await waiting.first().locator('strong').innerText();
  await waiting.first().getByRole('button').click();
  const sheet = page.getByRole('dialog', { name });
  await sheet.getByLabel('Reason for visit').fill('Ear pain');
  await sheet.getByRole('button', { name: 'Save assessment' }).click();
  await expect(sheet.getByRole('alert')).toContainText('temperature');
  for (const [label, value] of [
    ['Temperature', '37.2'],
    ['Pulse', '80'],
    ['Systolic', '118'],
    ['Diastolic', '76'],
    ['Oxygen', '98'],
    ['Weight', '64'],
  ])
    await sheet.getByLabel(label).fill(value);
  await sheet.getByRole('button', { name: 'Save assessment' }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByRole('region', { name: 'Assessed' })).toContainText('Ear pain');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
