import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { demoAccountPassword } from '../src/app/mocks/credentials';

async function signIn(page: Page, account: string, path: string) {
  await page.goto('/sign-in');
  await page.getByLabel('Account ID').fill(account);
  await page.getByLabel('Password', { exact: true }).fill(demoAccountPassword);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  if (account === 'reception') {
    await page.waitForURL(/work\/front-desk/, { timeout: 40_000 });
    await page.goto(path);
  }
  await expect(page).toHaveURL(path, { timeout: 40_000 });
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

test('explores scoped glucose and vitals trends with a keyboard and restores the selected range', async ({
  page,
}, testInfo) => {
  test.setTimeout(100_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, 'patient', '/work/portal');
  const summary = page.getByRole('region', { name: 'Health trends' });
  const glucose = summary.getByRole('link', { name: /Blood glucose/ });
  await expect(glucose).toContainText('111 mg/dL');
  await summary.scrollIntoViewIfNeeded();
  await page.mouse.move(1, 1);
  await page.screenshot({
    path: testInfo.outputPath('health-trends-summary-390.png'),
    animations: 'disabled',
  });
  await glucose.press('Enter');
  await expect(page.getByRole('heading', { name: 'Health trends', level: 1 })).toBeFocused();
  await expect(page.getByRole('heading', { name: 'Blood glucose' })).toBeVisible();
  await expect(page.getByText('Period average')).toBeVisible();
  const period = page.getByRole('group', { name: 'Date range' });
  await expect(period.getByRole('radio', { name: '30 days' })).toBeChecked();
  await period.getByRole('radio', { name: '30 days' }).press('ArrowLeft');
  await expect(period.getByRole('radio', { name: '7 days' })).toBeChecked();
  await expect(page.getByText('119.5', { exact: true })).toBeVisible();
  await page.getByText('Recorded readings', { exact: false }).press('Enter');
  const readings = page.getByRole('table', { name: 'Blood glucose readings' });
  await expect(readings.getByRole('row')).toHaveCount(7);
  await expect(readings.getByRole('cell', { name: '111', exact: true })).toBeVisible();
  await checkMobile(page);
  await page.screenshot({
    path: testInfo.outputPath('glucose-trends-390.png'),
    animations: 'disabled',
  });

  const measurement = page.getByRole('group', { name: 'Measurement' });
  await measurement.getByText('HbA1c', { exact: true }).click();
  await expect(page.getByRole('heading', { name: 'HbA1c' })).toBeVisible();
  await period.getByText('90 days', { exact: true }).click();
  const a1c = page.getByRole('table', { name: 'HbA1c readings' });
  await expect(a1c.getByRole('row')).toHaveCount(4);
  await measurement.getByText('Blood pressure', { exact: true }).click();
  await expect(page.getByText('118/76', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Diastolic', { exact: true })).toBeVisible();
  await page.reload();
  await expect(measurement.getByRole('radio', { name: 'Blood pressure' })).toBeChecked();
  await expect(period.getByRole('radio', { name: '90 days' })).toBeChecked();
  await expect(page.getByRole('heading', { name: 'Blood pressure' })).toBeVisible();
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await checkMobile(page);
  await page.screenshot({
    path: testInfo.outputPath('blood-pressure-trends-dark-390.png'),
    animations: 'disabled',
  });
  await page.getByRole('button', { name: 'Summary', exact: true }).click();
  await expect(summary).toBeVisible();
  await page.getByRole('link', { name: 'Records', exact: true }).click();
  await page.getByRole('button', { name: 'Health trends', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Health trends', level: 1 })).toBeFocused();
});

test('shows an empty trends view for a related account and guards the route from staff', async ({
  page,
}) => {
  await signIn(page, 'family', '/work/portal');
  await expect(page.getByText('No readings are available at this facility.')).toBeVisible();
  await page.getByRole('link', { name: 'View trends' }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'No readings are available for this measurement.' }),
  ).toBeVisible();
  await expect(page.getByText('Recorded readings', { exact: false })).toHaveCount(0);

  const staff = await page.context().newPage();
  try {
    await signIn(staff, 'reception', '/work/appointments');
    await staff.goto('/work/portal?view=trends');
    await expect(staff).not.toHaveURL(/\/work\/portal/);
    await expect(staff.getByRole('heading', { name: 'Health trends' })).toHaveCount(0);
  } finally {
    await staff.close();
  }
});

test('opens the same demo profile in the PWA and registry and downloads scoped clinical reports', async ({
  page,
}, testInfo) => {
  test.setTimeout(100_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, 'patient', '/work/portal');
  await page.getByLabel('Account menu').press('Enter');
  await page.getByRole('link', { name: 'Patient profile' }).press('Enter');
  await expect(page.getByRole('heading', { name: 'Patient profile' })).toBeFocused();
  const profile = page.locator('tc-patient-profile');
  await expect(profile).toContainText('Ananya Sharma');
  await expect(profile).toContainText('ananya.sharma.1@meridian.example');
  await expect(profile.getByRole('region', { name: 'Alternate contact' })).toContainText(
    'Kavita Sharma',
  );
  await page.screenshot({
    path: testInfo.outputPath('patient-profile-390.png'),
    animations: 'disabled',
  });

  const registry = await page.context().newPage();
  await signIn(registry, 'reception', '/work/appointments');
  await registry.goto('/work/patients');
  await registry.getByRole('searchbox', { name: 'Search patients' }).fill('TC-MERIDIAN-01001');
  await expect(registry.getByRole('row')).toHaveCount(2);
  const registryButton = registry.getByRole('button', { name: 'Ananya Sharma' });
  await registryButton.press('Enter');
  const registryProfile = registry.getByRole('dialog', { name: 'Patient profile' });
  await expect(registryProfile).toContainText('ananya.sharma.1@meridian.example');
  await registry.keyboard.press('Escape');
  await expect(registryButton).toBeFocused();

  await page.getByRole('link', { name: 'Records', exact: true }).click();
  await page.getByRole('button', { name: 'Reports', exact: true }).click();
  const labButton = page
    .getByRole('article')
    .filter({ hasText: 'LAB-MER-02547' })
    .getByRole('button', { name: 'View report' });
  await labButton.press('Enter');
  const laboratory = page.getByRole('dialog', { name: 'Lipid panel' });
  await expect(laboratory.getByRole('table', { name: 'Laboratory measurements' })).toContainText(
    'LDL cholesterol',
  );
  await expect(laboratory).toContainText('94 mg/dL');
  await expect(laboratory).toContainText('Serum');
  await checkMobile(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: testInfo.outputPath('laboratory-report-390.png'),
    animations: 'disabled',
  });
  await page.emulateMedia({ colorScheme: 'dark' });
  expect(
    (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze())
      .violations,
  ).toEqual([]);

  const download = async (
    dialog: ReturnType<Page['getByRole']>,
    filename: string,
    fields: string[],
  ) => {
    const pending = page.waitForEvent('download');
    await dialog.getByRole('button', { name: 'Download report PDF' }).click();
    const file = await pending;
    expect(file.suggestedFilename()).toBe(filename);
    const path = testInfo.outputPath(filename);
    await file.saveAs(path);
    const bytes = await readFile(path, 'ascii');
    expect(bytes.startsWith('%PDF-1.4')).toBe(true);
    for (const field of fields) expect(bytes).toContain(field);
  };
  await download(laboratory, 'LAB-MER-02547.pdf', [
    'TC-MERIDIAN-01001',
    'LDL cholesterol',
    '94 mg/dL',
  ]);
  await page.keyboard.press('Escape');
  await expect(labButton).toBeFocused();
  await page
    .getByRole('article')
    .filter({ hasText: 'Abdominal ultrasound' })
    .getByRole('button', { name: 'View imaging report' })
    .click();
  const imaging = page.getByRole('dialog', { name: 'Abdominal ultrasound' });
  await expect(imaging.getByRole('heading', { name: 'Impression' })).toBeVisible();
  await download(imaging, 'IMG-MER-00831.pdf', ['Abdominal ultrasound', 'Findings', 'Impression']);
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(labButton).toBeVisible();

  const other = await page.context().newPage();
  await signIn(other, 'family', '/work/portal');
  await other.goto('/work/portal?view=profile');
  await expect(other.locator('tc-patient-profile')).not.toContainText('Ananya Sharma');
  await expect(other.locator('tc-patient-profile')).toContainText('TC-MERIDIAN-01002');
  await other.goto('/work/portal?view=records');
  await expect(other.getByRole('heading', { name: 'Released laboratory reports' })).toBeVisible();
  await expect(other.getByText('LAB-MER-02547', { exact: false })).toHaveCount(0);
  await expect(other.getByText('Abdominal ultrasound', { exact: true })).toHaveCount(0);
});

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
