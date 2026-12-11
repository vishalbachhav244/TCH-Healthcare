import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('takes an advance, discounts a bill and applies the advance on the receipt', async ({
  page,
}) => {
  await page.goto('/sign-in');
  await page.getByLabel(/account/i).fill('cashier');
  await page.locator('#password').fill('Pass@2027');
  await page.locator('button[type=submit]').click();
  await page.waitForURL(/work\/billing/);

  const unpaid = page
    .getByRole('region', { name: 'Invoices', exact: true })
    .getByRole('row')
    .filter({ has: page.getByRole('button', { name: 'Record settlement' }) })
    .first();
  await unpaid.getByRole('button', { name: /^View bill/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Bill and receipt' });
  const bill = sheet.getByRole('region', { name: 'Bill and receipt' });
  await sheet.getByLabel('Amount (₹)').fill('100');
  await sheet.getByRole('button', { name: 'Give discount' }).click();
  await expect(sheet.getByRole('alert')).toContainText('reason');
  await sheet.getByLabel('Reason').fill('Senior citizen');
  await sheet.getByRole('button', { name: 'Give discount' }).click();
  await expect(bill).toContainText('Discount: Senior citizen');
  await sheet.getByLabel('Amount (₹)').fill('200');
  await sheet.getByRole('button', { name: 'Take advance' }).click();
  await sheet.getByRole('button', { name: 'Apply advance' }).click();
  await expect(bill).toContainText('Deposit applied');
  await expect(sheet).toContainText('Advance held for this patient: ₹0');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
