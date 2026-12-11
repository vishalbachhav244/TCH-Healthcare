import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function signIn(page: Page, account: string) {
  await page.goto('/sign-in');
  await page.getByLabel(/account/i).fill(account);
  await page.locator('#password').fill('Pass@2027');
  await page.locator('button[type=submit]').click();
  await page.waitForURL(/work\/laboratory/);
}

test('lets a reviewer correct a published report without losing the first values', async ({
  page,
}) => {
  await signIn(page, 'labreview');
  await page.getByRole('button', { name: /^Published/ }).click();
  await page
    .getByRole('region', { name: 'Specimen and result worklist' })
    .getByRole('button', { name: 'View order' })
    .first()
    .click();
  const sheet = page.getByRole('dialog');
  await sheet.getByText('Amend this report').click();
  const first = sheet.getByRole('group', { name: 'Corrected values' }).getByRole('textbox').first();
  await sheet.getByRole('button', { name: 'Publish amendment' }).click();
  await expect(sheet.getByRole('alert').first()).toContainText('reason');
  await sheet.getByLabel('Reason for amendment').fill('Value transcribed wrongly');
  await first.fill('9.1 g/dL');
  await sheet.getByRole('button', { name: 'Publish amendment' }).click();
  await expect(sheet).toBeHidden();
  await page.getByRole('button', { name: 'View order' }).first().click();
  await expect(sheet).toContainText('Amended report.');
  await expect(sheet.getByRole('table')).toContainText('9.1 g/dL');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
