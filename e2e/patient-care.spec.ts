import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { demoAccountPassword } from '../src/app/mocks/credentials';

async function signIn(page: Page, account: string, heading: string) {
  await page.goto('/sign-in');
  await page.getByLabel('Account ID').fill(account);
  await page.getByLabel('Password', { exact: true }).fill(demoAccountPassword);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: heading, level: 1 })).toBeVisible({
    timeout: 25_000,
  });
}

test('patient tabs reflow, preserve the selected view, and save wellness measures and goals', async ({
  page,
}, testInfo) => {
  await signIn(page, 'patient', 'Summary');
  const navigation = page.getByRole('navigation', { name: 'Patient navigation' });
  await expect(navigation.getByRole('link')).toHaveCount(5);
  await expect(page.getByRole('heading', { name: 'Pinned measurements' })).toBeVisible();
  for (const width of [375, 390, 430, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  }
  await page.screenshot({ path: testInfo.outputPath('summary-1440.png'), animations: 'disabled' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: testInfo.outputPath('summary-390.png'), animations: 'disabled' });
  const axe = () => new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect((await axe()).violations).toEqual([]);
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  const pins = page.getByRole('dialog', { name: 'Pinned measurements' });
  await pins.getByRole('button', { name: 'Move Steps up' }).click();
  await pins.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.locator('.pinned').first()).toContainText('Steps');

  await navigation.getByRole('link', { name: 'Health', exact: true }).press('Enter');
  await expect(page.getByRole('heading', { name: 'Health', level: 1 })).toBeFocused();
  await page.getByRole('searchbox', { name: 'Search measurements' }).fill('blood pressure');
  await page.getByRole('button', { name: 'Blood pressure', exact: true }).click();
  await page.getByRole('button', { name: 'Add measurement' }).click();
  const measurement = page.getByRole('dialog', { name: 'Add measurement' });
  await measurement.getByLabel('Systolic pressure').fill('115');
  await measurement.getByLabel('Diastolic pressure').fill('130');
  await measurement.getByRole('button', { name: 'Save changes' }).click();
  await expect(measurement.getByRole('alert')).toContainText('Enter a valid measurement');
  await measurement.getByLabel('Diastolic pressure').fill('76');
  await measurement.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Measurement saved.')).toBeVisible();
  await expect(page.getByText('115/76 mmHg').first()).toBeVisible();
  await page.reload();
  await expect(navigation.getByRole('link', { name: 'Health', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(page.getByText('Entered by you').first()).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath('measurement-390.png'),
    animations: 'disabled',
  });

  await navigation.getByRole('link', { name: 'Activity', exact: true }).click();
  await page.getByRole('button', { name: 'Edit goals' }).click();
  const goals = page.getByRole('dialog', { name: 'Activity goals' });
  await goals.getByLabel('Steps').fill('7400');
  await goals.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Activity goals saved.')).toBeVisible();
  await expect(page.getByText(/7,400 steps/)).toBeVisible();
  expect((await axe()).violations).toEqual([]);
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  expect((await axe()).violations).toEqual([]);
  await page.screenshot({
    path: testInfo.outputPath('activity-dark-390.png'),
    animations: 'disabled',
  });
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Health', level: 1 })).toBeVisible();
  await page.context().setOffline(true);
  await expect(page.getByText(/You’re offline/)).toBeVisible();
  await page.context().setOffline(false);
  await expect(page.getByText(/You’re offline/)).toHaveCount(0);
});

test('checks in with a facility QR image and mirrors the token to reception', async ({
  page,
}, testInfo) => {
  await signIn(page, 'patient', 'Summary');
  await page.getByRole('button', { name: 'Book a visit' }).click();
  const booking = page.getByRole('dialog', { name: 'Book a visit' });
  await booking.getByLabel('Find a clinician').selectOption({ index: 2 });
  const time = booking.getByLabel('Time', { exact: true });
  await expect(time.getByRole('option').nth(1)).toBeAttached();
  await time.selectOption({ index: 1 });
  await booking.getByRole('button', { name: 'Book appointment' }).click();
  await page
    .getByRole('dialog', { name: 'Appointment pass' })
    .getByRole('button', { name: 'Close' })
    .click();
  const kiosk = await page.context().newPage();
  await kiosk.goto('/kiosk/mer-central');
  await kiosk.getByRole('button', { name: 'Show facility QR for My care' }).click();
  const qr = kiosk.getByRole('img', { name: 'Facility QR with the equivalent code below' });
  await expect(qr).toBeVisible();
  const bytes = Buffer.from((await qr.getAttribute('src'))!.split(',')[1], 'base64');
  await page.getByRole('button', { name: 'Check in', exact: true }).click();
  const checkIn = page.getByRole('dialog', { name: 'Hospital check-in' });
  await checkIn.getByLabel('Check-in code').fill('unrecognized');
  await checkIn.getByRole('button', { name: 'Join the queue' }).click();
  await expect(checkIn.getByRole('alert')).toContainText(
    'Enter a valid appointment pass or facility code.',
  );
  await checkIn
    .getByLabel('Scan a QR image')
    .setInputFiles({ name: 'facility-qr.png', mimeType: 'image/png', buffer: bytes });
  await expect(checkIn.getByLabel('Check-in code')).toHaveValue('truecare-facility:mer-central');
  await checkIn.getByRole('button', { name: 'Join the queue' }).click();
  await expect(page.getByText('You’re checked in. Follow your queue token below.')).toBeVisible();
  await expect(page.getByText(/Token \d+ · Waiting/)).toBeVisible();
  const token = await page.getByText(/Token \d+ · Waiting/).innerText();
  const reception = await page.context().newPage();
  await signIn(reception, 'reception', 'Appointments');
  await reception.getByRole('link', { name: 'Consultation queue' }).click();
  await expect(reception.getByRole('row', { name: /Ananya Sharma/ }).first()).toBeVisible();
  await reception.screenshot({
    path: testInfo.outputPath('reception-queue-1440.png'),
    animations: 'disabled',
  });
  await page.reload();
  await expect(page.getByText(token, { exact: true })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: testInfo.outputPath('patient-queue-390.png'),
    animations: 'disabled',
  });
});
