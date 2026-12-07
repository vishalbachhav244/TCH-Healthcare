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

test('patient dock opens care workflows with keyboard focus and restores records navigation', async ({
  page,
}, testInfo) => {
  await signIn(page, 'patient', 'Summary');
  const navigation = page.getByRole('navigation', { name: 'Patient navigation' });
  await expect(navigation.getByRole('link')).toHaveText([
    'Summary',
    'Care',
    'Records',
    'Updates',
    'Sharing',
  ]);
  await expect(page.getByRole('heading', { name: 'Recent' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Appointment pass' })).toBeVisible();
  await expect(page.getByText(/Pinned measurements|Daily activity|Activity goals/)).toHaveCount(0);
  for (const width of [320, 375, 390, 430, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    const main = await page.getByRole('main').boundingBox();
    expect(main?.width).toBeGreaterThanOrEqual(Math.min(width - 30, 1000));
  }
  await page.screenshot({
    path: testInfo.outputPath('care-summary-1440.png'),
    animations: 'disabled',
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: testInfo.outputPath('care-summary-390.png'),
    animations: 'disabled',
  });

  const latestReport = page.getByRole('button', { name: /Lab report.*Lipid panel/ });
  await latestReport.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Lipid panel' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(latestReport).toBeFocused();

  await navigation.getByRole('link', { name: 'Records', exact: true }).press('Enter');
  await expect(page.getByRole('heading', { name: 'Records', level: 1 })).toBeFocused();
  await page.getByRole('button', { name: 'Health history', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Health history' })).toBeVisible();
  await page.reload();
  await expect(navigation.getByRole('link', { name: 'Records', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await page.getByRole('button', { name: 'Records', exact: true }).press('Enter');
  await expect(page.getByRole('button', { name: 'Care timeline', exact: true })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Health history', level: 1 })).toBeVisible();

  const accountMenu = page.locator('summary[aria-label="Account menu"]');
  await accountMenu.press('Enter');
  await page.getByRole('button', { name: 'Install TrueCare', exact: true }).click();
  const install = page.getByRole('dialog', { name: 'Install TrueCare' });
  await expect(install).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(accountMenu).toBeFocused();

  await page.goto('/work/portal?view=activity');
  await expect(page.getByRole('heading', { name: 'Updates', level: 1 })).toBeVisible();
  await page.context().setOffline(true);
  await expect(page.getByText(/You’re offline/)).toBeVisible();
  await page.context().setOffline(false);
  await expect(page.getByText(/You’re offline/)).toHaveCount(0);
});

const patientScreens = [
  ['', 'Summary', 'Recent'],
  ['visits', 'Care', 'Upcoming'],
  ['queue', 'Live queue', 'No active queue ticket'],
  ['health', 'Records', 'Medical records'],
  ['trends', 'Health trends', 'Blood glucose'],
  ['notifications', 'Updates', 'Notifications'],
  ['sharing', 'Sharing', 'Create a matching code'],
  ['billing', 'Bills', 'Bills and balances'],
  ['records', 'Reports', 'Released laboratory reports'],
  ['history', 'Health history', 'Health history'],
  ['timeline', 'Timeline', 'Patient timeline'],
  ['medications', 'Medications', 'Prescriptions and dispensing'],
  ['documents', 'Documents', 'Documents'],
  ['profile', 'Patient profile', 'Personal details'],
  ['family', 'Family profiles', 'Family profiles'],
  ['preferences', 'Contact preferences', 'Contact preferences'],
] as const;

for (const colorScheme of ['light', 'dark'] as const) {
  test(`every patient screen reflows and passes accessibility checks in ${colorScheme} appearance`, async ({
    page,
  }, testInfo) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await signIn(page, 'patient', 'Summary');
    await expect(page.locator('.portal-shell')).toHaveCSS('color-scheme', colorScheme);
    for (const [view, title, content] of patientScreens) {
      await test.step(title, async () => {
        if (view) await page.goto('/work/portal?view=' + view);
        await expect(
          page.getByRole('heading', { name: title, exact: true, level: 1 }),
        ).toBeVisible();
        await expect(
          page.getByRole('heading', { name: content, exact: true, level: 2 }),
        ).toBeVisible();
        await expect(page.getByRole('status').filter({ hasText: /^Loading/ })).toHaveCount(0);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
          390,
        );
        const violations = (
          await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
        ).violations;
        expect(
          violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) })),
        ).toEqual([]);
        if (['', 'health', 'visits', 'notifications', 'sharing'].includes(view)) {
          await page.mouse.move(1, 1);
          await page.screenshot({
            path: testInfo.outputPath(`${view || 'summary'}-${colorScheme}-390.png`),
            animations: 'disabled',
          });
        }
      });
    }
  });
}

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
  await expect(checkIn.getByRole('button', { name: 'Join the queue' })).toBeDisabled();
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
  await expect(page.getByRole('heading', { name: 'Live queue', level: 1 })).toBeFocused();
  await expect(page.getByRole('link', { name: 'Care', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  const ticket = page.getByRole('region', { name: 'Queue token' });
  await expect(ticket).toContainText('Checked in');
  const number = ticket.getByText(/^\d+$/);
  await expect(number).toBeVisible();
  const token = await number.innerText();
  const queueUrl = page.url();
  const reception = await page.context().newPage();
  await signIn(reception, 'reception', 'Appointments');
  await reception.getByRole('link', { name: 'Consultation queue' }).click();
  await expect(reception.getByRole('row', { name: /Ananya Sharma/ }).first()).toBeVisible();
  await reception.screenshot({
    path: testInfo.outputPath('reception-queue-1440.png'),
    animations: 'disabled',
  });
  await page.reload();
  await expect(ticket.getByText(token, { exact: true })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  expect(
    (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze())
      .violations,
  ).toEqual([]);
  await page.screenshot({
    path: testInfo.outputPath('patient-queue-390.png'),
    animations: 'disabled',
  });
  await page.getByRole('button', { name: 'Care', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Care', level: 1 })).toBeFocused();
  await page.getByRole('button', { name: new RegExp('Token ' + token + ' · Waiting') }).click();
  await expect(ticket).toContainText(token);

  const otherPatient = await page.context().newPage();
  await signIn(otherPatient, 'family', 'Summary');
  await otherPatient.goto(queueUrl);
  await expect(otherPatient.getByRole('heading', { name: 'No active queue ticket' })).toBeVisible();
  await expect(otherPatient.getByRole('region', { name: 'Queue token' })).toHaveCount(0);
});
