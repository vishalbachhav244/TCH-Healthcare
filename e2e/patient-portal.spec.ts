import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { demoAccountPassword } from '../src/app/mocks/credentials';

async function signIn(page: Page, account: string, path: string) {
  await page.goto('/sign-in');
  await page.getByLabel('Account ID').fill(account);
  await page.getByLabel('Password', { exact: true }).fill(demoAccountPassword);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(path, { timeout: 20_000 });
}

async function checkMobile(page: Page) {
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
}

test('reviews and attaches a verified PDF and TXT together after removing an invalid selection', async ({
  page,
}, testInfo) => {
  await signIn(page, 'patient', '/work/portal');
  const documents = page.getByRole('button', { name: 'Documents', exact: true });
  await documents.click();
  await page.getByRole('button', { name: 'Upload document' }).click();
  const dialog = page.getByRole('dialog', { name: 'Upload document' });
  await dialog.getByText('Download sample files', { exact: true }).press('Enter');
  const chosen = [];
  for (const sample of [
    { label: 'Download sample external report (PDF)', mimeType: 'application/pdf' },
    { label: 'Download sample coverage card (TXT)', mimeType: 'text/plain' },
  ]) {
    const pending = page.waitForEvent('download');
    await dialog.getByRole('button', { name: sample.label }).click();
    const download = await pending;
    chosen.push({
      name: download.suggestedFilename(),
      mimeType: sample.mimeType,
      buffer: await readFile((await download.path())!),
    });
  }
  await dialog.getByText('Download sample files', { exact: true }).click();
  await dialog.getByLabel('Sample files', { exact: true }).setInputFiles([
    ...chosen,
    {
      name: 'unverified.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('Synthetic invalid input'),
    },
  ]);
  await dialog.getByRole('button', { name: 'Upload samples' }).click();
  await expect(dialog.getByRole('alert')).toContainText('Choose one of the TrueCare sample files.');
  await dialog
    .getByRole('listitem')
    .filter({ hasText: 'unverified.txt' })
    .getByRole('button', { name: 'Remove', exact: true })
    .press('Enter');
  await expect(dialog.getByRole('button', { name: 'Choose sample files' })).toBeFocused();
  await checkMobile(page);
  await page.screenshot({
    path: testInfo.outputPath('document-batch-390.png'),
    animations: 'disabled',
  });
  await dialog.getByRole('button', { name: 'Upload samples' }).click();
  await expect(page.getByText('2 sample documents uploaded.')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('row', { name: /Sample external report/ })).toContainText(
    'Available',
  );
  await expect(page.getByRole('row', { name: /Sample coverage card/ })).toContainText('Available');
});

test('records a patient simulated payment, updates Finance and downloads the persisted receipt', async ({
  page,
}, testInfo) => {
  const finance = await page.context().newPage();
  await signIn(finance, 'finance', '/work/finance');
  const payments = finance
    .getByRole('article')
    .filter({ hasText: 'Payments recorded' })
    .locator('strong');
  await expect(payments).toHaveText(/^\d+$/);
  const initial = Number(await payments.innerText());
  await signIn(page, 'patient', '/work/portal');
  const bills = page.getByRole('button', { name: 'Bills', exact: true });
  await bills.click();
  const row = page
    .getByRole('article')
    .filter({ has: page.getByRole('button', { name: 'Simulate payment' }) })
    .first();
  const invoiceDate = (await row.innerText()).match(/\d{1,2} [A-Z][a-z]{2} \d{4}/)?.[0];
  expect(invoiceDate).toBeTruthy();
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.setViewportSize({ width: 390, height: 844 });
  await row.getByRole('button', { name: 'View invoice' }).click();
  const invoice = page.getByRole('dialog', { name: 'Itemized invoice' });
  await expect(invoice).toContainText('Outstanding');
  await expect(invoice).toContainText(invoiceDate!);
  await expect(invoice).toContainText('No payments posted for this invoice.');
  await checkMobile(page);
  const exportInvoice = page.waitForEvent('download');
  await invoice.getByRole('button', { name: 'Download invoice' }).click();
  expect(await readFile((await (await exportInvoice).path())!, 'utf8')).toContain(
    'Outpatient consultation',
  );
  await invoice.getByRole('button', { name: 'Close' }).click();
  await row.getByRole('button', { name: 'Simulate payment' }).press('Enter');
  const confirm = page.getByRole('dialog', { name: 'Simulate bill payment' });
  await expect(confirm.getByRole('button', { name: 'Close', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(row.getByRole('button', { name: 'Simulate payment' })).toBeFocused();
  for (const outcome of ['Failed', 'Pending']) {
    await row.getByRole('button', { name: 'Simulate payment' }).click();
    await confirm.getByLabel('Simulation outcome').selectOption(outcome);
    await confirm.getByRole('button', { name: 'Record simulated payment' }).click();
    const status = page.getByRole('dialog', { name: 'Payment status' });
    await expect(status).toContainText('Your balance is unchanged.');
    await status.getByRole('button', { name: 'Back to bills' }).click();
    await expect(row).toContainText('Last payment attempt · ' + outcome);
    await expect(payments).toHaveText(String(initial));
  }
  await row.getByRole('button', { name: 'Simulate payment' }).click();
  await confirm.getByRole('button', { name: 'Record simulated payment' }).click();
  const receipt = page.getByRole('dialog', { name: 'Simulated payment receipt' });
  await expect(receipt).toContainText('Simulated payment recorded.');
  await expect(receipt.getByRole('heading', { name: 'Simulated payment receipt' })).toBeFocused();
  await expect(payments).toHaveText(String(initial + 1));
  await checkMobile(page);
  await page.screenshot({
    path: testInfo.outputPath('portal-payment-390.png'),
    animations: 'disabled',
  });
  await page.reload();
  const settled = page
    .getByRole('article')
    .filter({ has: page.getByRole('button', { name: 'View payment receipt' }) });
  await expect(settled).toContainText('Paid');
  await expect(settled.getByRole('button', { name: 'Simulate payment' })).toHaveCount(0);
  await settled.getByRole('button', { name: 'View invoice' }).click();
  await expect(invoice).toContainText('Payment history');
  await expect(invoice).toContainText('Portal simulation');
  await page.screenshot({
    path: testInfo.outputPath('invoice-history-dark-390.png'),
    animations: 'disabled',
  });
  await page.keyboard.press('Escape');
  await settled.getByRole('button', { name: 'View payment receipt' }).click();
  const pending = page.waitForEvent('download');
  await receipt.getByRole('button', { name: 'Download receipt' }).click();
  const download = await pending;
  const text = await readFile((await download.path())!, 'utf8');
  expect(text).toContain('TrueCare simulated payment receipt');
  expect(text).toContain('Recorded amount INR');
});
