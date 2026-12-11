import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function open(page: Page, account: string, home: RegExp) {
  await page.goto('/sign-in');
  await page.getByLabel(/account/i).fill(account);
  await page.locator('#password').fill('Pass@2027');
  await page.locator('button[type=submit]').click();
  await page.waitForURL(home);
  await page.getByRole('region', { name: 'Assigned patients' }).getByRole('link').first().click();
  return page.getByRole('region', { name: 'Medicines and diet' });
}

test('carries an inpatient medicine from order to dose and discharge decision', async ({
  page,
}) => {
  let chart = await open(page, 'wardphysician', /work\/inpatient-physician/);
  await chart.getByLabel('Change diet').selectOption('Soft diet');
  await expect(chart).toContainText('Diet: Soft diet');
  await chart.getByLabel('Medicine', { exact: true }).fill('Ondansetron');
  await chart.getByLabel('Dose').fill('4 mg');
  await chart.getByRole('button', { name: 'Add medicine' }).click();
  const row = chart.getByRole('listitem').filter({ hasText: 'Ondansetron' });
  await expect(row).toBeVisible();
  await row.getByLabel('After discharge').selectOption('Stop at discharge');
  await expect(row).toContainText('At discharge: Stop at discharge');

  await page.evaluate(() => sessionStorage.clear());
  chart = await open(page, 'wardnurse', /work\/nursing-station/);
  const dose = chart.getByRole('listitem').filter({ hasText: 'Ondansetron' });
  await dose.getByRole('button', { name: 'Withheld: Ondansetron' }).click();
  await expect(chart.getByRole('alert')).toContainText('why');
  await dose.getByRole('button', { name: 'Given: Ondansetron' }).click();
  await expect(dose).toContainText('Given');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  // The phone layout fades in. Check the settled screen, not a half-transparent one.
  await page.waitForTimeout(100);
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((item) => item.effect?.getComputedTiming().iterations !== Infinity)
        .map((item) => item.finished.catch(() => undefined)),
    ),
  );
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});

test('records vital signs and flags readings outside the usual range', async ({ page }) => {
  await open(page, 'wardnurse', /work\/nursing-station/);
  await page.getByRole('button', { name: 'Record observation' }).click();
  const form = page.getByRole('dialog', { name: 'Record nursing observation' });
  await form.getByLabel('Observation type').selectOption('Ward observations');
  await form.getByLabel('Pulse (per minute)').fill('900');
  await form.getByLabel('Observation status').selectOption('Recorded');
  await form.getByRole('button', { name: 'Save observation' }).click();
  await expect(form.getByRole('alert')).toContainText('pulse');
  await form.getByLabel('Pulse (per minute)').fill('128');
  await form.getByLabel('Oxygen saturation (%)').fill('96');
  await form.getByRole('button', { name: 'Save observation' }).click();
  const list = page.getByRole('region', { name: 'Nursing observations' });
  await expect(list).toContainText('Pulse 128 bpm');
  await expect(list).toContainText('Outside the usual range: Pulse high');
  await page.reload();
  await expect(list).toContainText('Oxygen saturation 96 %');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
