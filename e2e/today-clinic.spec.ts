import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { demoAccountPassword } from '../src/app/mocks/credentials';

async function signIn(page: Page, account: string, route: string) {
  await page.goto('/sign-in');
  await page.getByLabel('Account ID').fill(account);
  await page.getByLabel('Password', { exact: true }).fill(demoAccountPassword);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(route, { timeout: 60_000 });
}

test('shares today’s ten synthetic visits between the clinician and each patient’s own portal', async ({
  context,
}, testInfo) => {
  test.setTimeout(150_000);
  const doctor = await context.newPage();
  await doctor.emulateMedia({ reducedMotion: 'reduce' });
  await doctor.setViewportSize({ width: 390, height: 844 });
  await signIn(doctor, 'clinician', '/work/clinical');
  const waiting = doctor.getByRole('region', { name: 'Waiting room' });
  await expect(waiting).toContainText('Aarohi Balan');
  await expect(waiting).toContainText('Vedant Gokhale');
  await doctor.goto('/work/my-patients');
  await doctor.getByRole('searchbox', { name: 'Search my patients' }).fill('TC-MERIDIAN-090');
  await doctor.getByRole('button', { name: 'Today', exact: true }).click();
  const patients = doctor.getByRole('list', { name: 'My patients' });
  await expect(patients.getByRole('button')).toHaveCount(10);
  await doctor.screenshot({
    path: testInfo.outputPath('today-clinician-390.png'),
    animations: 'disabled',
  });
  await patients.getByRole('button', { name: /Aarohi Balan/ }).click();
  const record = doctor.getByRole('dialog', { name: 'Aarohi Balan' });
  await expect(record.getByRole('region', { name: 'Timeline' })).toContainText(
    'Complete blood count',
  );
  await expect(
    record.getByRole('region', { name: 'Family history and immunizations' }),
  ).toContainText('Seasonal influenza');
  await record.getByRole('button', { name: 'Close' }).click();
  await doctor.reload();
  await doctor.getByRole('searchbox', { name: 'Search my patients' }).fill('TC-MERIDIAN-090');
  await expect(patients.getByRole('button')).toHaveCount(10);

  const patient = await context.newPage();
  await patient.emulateMedia({ reducedMotion: 'reduce' });
  await patient.setViewportSize({ width: 390, height: 844 });
  await signIn(patient, 'todaypatient01', '/work/portal');
  await expect(patient.getByRole('button', { name: /Live queue.*Token/ })).toBeVisible();
  await expect(patient.getByRole('button', { name: /Complete blood count/ })).toBeVisible();
  await expect(patient.getByRole('button', { name: 'Bills', exact: true })).toBeVisible();
  await patient.screenshot({
    path: testInfo.outputPath('today-patient-390.png'),
    animations: 'disabled',
  });
  await patient.getByRole('button', { name: /Live queue.*Token/ }).click();
  await expect(patient.getByRole('heading', { name: 'Live queue', exact: true })).toBeVisible();
  await expect(patient.getByText('General Medicine', { exact: true })).toBeVisible();
  await expect(patient.getByText('Vedant Gokhale', { exact: false })).toHaveCount(0);
  for (const page of [patient, doctor]) {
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
  await patient.goto('/work/clinical');
  await expect(patient.getByRole('heading', { name: 'Access restricted' })).toBeVisible();
});
