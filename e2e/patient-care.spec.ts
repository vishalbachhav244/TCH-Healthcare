import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { demoAccountPassword } from '../src/app/mocks/credentials';

async function signIn(page: Page, account: string, heading: string) {
  await page.goto('/sign-in');
  await page.getByLabel('Account ID').fill(account);
  await page.getByLabel('Password', { exact: true }).fill(demoAccountPassword);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  if (account === 'reception') {
    await page.waitForURL(/work\/front-desk/, { timeout: 40_000 });
    await page.goto('/work/appointments');
  }
  await expect(page.getByRole('heading', { name: heading, level: 1 })).toBeVisible({
    timeout: 40_000,
  });
}

test('sign-in keeps the designed form layout on narrow and desktop screens', async ({
  page,
}, testInfo) => {
  await page.goto('/sign-in');
  const form = page.locator('.sign-in-form');
  const story = page.getByRole('heading', { name: 'A clearer view of care.' });
  const submit = page.getByRole('button', { name: 'Sign in', exact: true });
  for (const width of [320, 390, 760, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(form).toHaveCSS('display', 'grid');
    await expect(submit).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    if (width >= 768) await expect(story).toBeVisible();
    else await expect(story).toBeHidden();
    if (width === 390 || width === 1440) {
      await page.screenshot({
        path: testInfo.outputPath(`sign-in-${width}.png`),
        animations: 'disabled',
      });
    }
  }
});

test('patient dock opens care workflows with keyboard focus and restores records navigation', async ({
  page,
}, testInfo) => {
  await signIn(page, 'patient', 'Summary');
  const navigation = page.getByRole('navigation', { name: 'Patient navigation' });
  await expect(navigation.getByRole('link')).toHaveText(['Summary', 'Records', 'Care', 'Sharing']);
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
  const latestReport = page.getByRole('button', { name: /Lab report.*Lipid panel/ });
  const bills = page.getByRole('region', { name: 'Recent' }).getByRole('button', { name: 'Bills' });
  const dock = (await navigation.boundingBox())!;
  for (const card of [latestReport, bills]) {
    await expect(card).toBeInViewport({ ratio: 1 });
    const bounds = (await card.boundingBox())!;
    expect(bounds.y + bounds.height).toBeLessThan(dock.y);
  }
  await expect(page.getByRole('link', { name: 'View trends' })).toBeAttached();
  await page.screenshot({
    path: testInfo.outputPath('care-summary-390.png'),
    animations: 'disabled',
  });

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

  const accountMenu = page.locator('summary[aria-label$="Account menu"]');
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

test('updates Reception activity and opens patient trends in the assigned consultation', async ({
  page,
}, testInfo) => {
  test.setTimeout(160_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const patient = await page.context().newPage();
  await signIn(patient, 'patient', 'Summary');
  await patient.getByRole('button', { name: 'Appointment pass', exact: true }).click();
  const pass = patient.getByRole('dialog', { name: 'Appointment pass' });
  const code = await pass.locator('code').innerText();

  await signIn(page, 'reception', 'Appointments');
  const appointmentActivity = page.getByRole('region', { name: 'Appointment activity' });
  await expect(appointmentActivity.getByText('Arrivals', { exact: true })).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath('reception-appointments-1440.png'),
    animations: 'disabled',
  });
  const booked = appointmentActivity.getByRole('button', { name: /^Awaiting check-in/ });
  await booked.press('Enter');
  await expect(page.getByLabel('Filter by status')).toHaveValue('Booked');
  await page.reload();
  await expect(booked).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByLabel('Filter by status')).toHaveValue('Booked');
  await appointmentActivity.getByRole('link', { name: 'View queue' }).click();
  const queue = page.getByRole('region', { name: 'Queue activity' });
  const waiting = queue.getByRole('button', { name: /^Waiting/ });
  const before = Number(await waiting.locator('strong').innerText());
  await page.getByRole('button', { name: 'Verify arrival' }).click();
  const arrival = page.getByRole('dialog', { name: 'Verify arrival' });
  await arrival.getByLabel('Appointment pass code').fill(code);
  await arrival.getByRole('button', { name: 'Check in patient' }).click();
  await expect(waiting.locator('strong')).toHaveText(String(before + 1));
  await page.getByRole('searchbox', { name: 'Search appointments' }).fill('TC-MERIDIAN-01001');
  const queueRow = page.getByRole('row', { name: /TC-MERIDIAN-01001/ });
  await queueRow.getByRole('button', { name: 'Call token' }).click();
  await expect(waiting.locator('strong')).toHaveText(String(before));
  await expect(queue.getByText('Median wait to first call')).toBeVisible();
  await page.getByRole('searchbox', { name: 'Search appointments' }).clear();
  await expect(page.getByRole('row').nth(2)).toBeVisible();
  await page.getByRole('heading', { name: 'Consultation Queue', exact: true }).click();
  await page.screenshot({
    path: testInfo.outputPath('reception-queue-summary-1440.png'),
    animations: 'disabled',
  });

  const doctor = await page.context().newPage();
  await doctor.setViewportSize({ width: 1440, height: 900 });
  await signIn(doctor, 'clinician', 'Today');
  await expect(doctor.getByRole('region', { name: 'Your consultation day' })).toBeVisible();
  await doctor.getByRole('searchbox', { name: 'Search appointments' }).fill('TC-MERIDIAN-01001');
  const doctorRow = doctor.getByRole('row', { name: /TC-MERIDIAN-01001/ });
  await doctorRow.getByRole('button', { name: 'Start consultation' }).click();
  await doctorRow.getByRole('button', { name: 'Review consultation' }).click();
  const visit = doctor.getByRole('dialog', { name: 'Consultation' });
  await visit.getByText('Patient measurement trends', { exact: true }).press('Enter');
  await expect(visit.getByRole('heading', { name: 'Blood glucose', exact: true })).toBeVisible();
  await expect(visit.getByLabel('Date range')).toHaveValue('30');
  await expect(visit.getByText('111 mg/dL', { exact: true })).toBeVisible();
  await doctor.screenshot({
    path: testInfo.outputPath('doctor-glucose-trends-1440.png'),
    animations: 'disabled',
  });
  await visit.getByLabel('Date range').selectOption('90');
  await visit.getByLabel('Measurement', { exact: true }).selectOption('a1c');
  await visit.getByText(/^Recorded readings/).press('Enter');
  await expect(visit.getByRole('table', { name: 'HbA1c readings' }).getByRole('row')).toHaveCount(
    4,
  );
  await visit.getByLabel('Measurement', { exact: true }).selectOption('pressure');
  await expect(visit.getByText('Diastolic', { exact: true })).toBeVisible();
  for (const width of [390, 768, 1024, 1440]) {
    await Promise.all([
      doctor.setViewportSize({ width, height: 900 }),
      page.setViewportSize({ width, height: 900 }),
    ]);
    for (const screen of [doctor, page]) {
      expect(await screen.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
    }
  }
  await doctor.setViewportSize({ width: 390, height: 844 });
  expect(
    (await new AxeBuilder({ page: doctor }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze())
      .violations,
  ).toEqual([]);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze())
      .violations,
  ).toEqual([]);
  await page.goto('/work/clinical');
  await expect(page).toHaveURL('/denied');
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
