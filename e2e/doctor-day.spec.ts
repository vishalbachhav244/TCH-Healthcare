import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function signIn(page: Page, account: string) {
  await page.goto('/sign-in');
  await page.getByLabel(/account/i).fill(account);
  await page.locator('#password').fill('Pass@2027');
  await page.locator('button[type=submit]').click();
  await page.waitForURL(/work/);
}

test('takes the doctor from a waiting patient to a signed visit on one screen', async ({
  context,
}) => {
  const patient = await context.newPage();
  await signIn(patient, 'patient');
  await patient.getByRole('button', { name: 'Appointment pass', exact: true }).click();
  const code = await patient
    .getByRole('dialog', { name: 'Appointment pass' })
    .locator('code')
    .innerText();

  const desk = await context.newPage();
  await signIn(desk, 'reception');
  await desk.goto('/work/queue');
  await desk.getByRole('button', { name: 'Verify arrival' }).click();
  const arrival = desk.getByRole('dialog', { name: 'Verify arrival' });
  await arrival.getByLabel('Appointment pass code').fill(code);
  await arrival.getByRole('button', { name: 'Check in patient' }).click();
  await expect(arrival).toBeHidden();

  const doctor = await context.newPage();
  await signIn(doctor, 'clinician');
  await doctor.goto('/work/clinical');
  const next = doctor.getByRole('region', { name: 'Next patient' });
  await next.getByRole('button', { name: 'Call patient' }).click();
  await next.getByRole('button', { name: 'Begin visit' }).click();
  const visit = doctor.getByRole('dialog', { name: 'Consultation' });
  const glance = visit.getByRole('region', { name: 'Patient at a glance' });
  await expect(glance).toContainText('Penicillin');
  await expect(visit.getByRole('region', { name: "Today's visit" })).toContainText(
    'Fever and sore throat',
  );
  await visit.getByRole('button', { name: 'Edit chart' }).click();
  await expect(visit.getByLabel('Chief concern')).toHaveValue('Fever and sore throat, 3 days');
  await visit.getByRole('button', { name: 'Fluids and rest.' }).click();
  await visit.getByRole('button', { name: 'Save chart draft' }).click();
  await expect(visit.getByText('Visit chart saved.')).toBeVisible();
  await expect(visit.getByRole('navigation', { name: "Today's patients" })).toContainText(
    'In consultation',
  );

  await doctor.setViewportSize({ width: 390, height: 844 });
  await visit.getByRole('button', { name: 'Patient', exact: true }).click();
  await expect(glance).toBeVisible();
  await visit.getByRole('button', { name: 'Consultation', exact: true }).click();
  await expect(glance).toBeHidden();
  expect(
    await doctor.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
  ).toBe(true);
  await doctor.emulateMedia({ reducedMotion: 'reduce' });
  expect(
    (await new AxeBuilder({ page: doctor }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze())
      .violations,
  ).toEqual([]);

  await visit.getByText('Refer to another department').click();
  await visit.getByRole('combobox', { name: 'Department' }).selectOption('ENT');
  await visit.getByRole('textbox', { name: 'Reason', exact: true }).fill('Recurring tonsillitis');
  await visit.getByRole('button', { name: 'Send referral' }).click();
  await expect(visit.getByRole('region', { name: 'Referrals' })).toContainText('ENT: Recurring');

  await visit
    .getByLabel('Consultation observation')
    .selectOption('Observation completed. Follow-up discussed.');
  await visit.getByRole('button', { name: 'Sign and call next' }).click();
  await expect(visit).toBeHidden();
  await expect(next.getByRole('button', { name: 'Begin visit' })).toBeVisible();
  await expect(next).toContainText('Blood pressure review');
  await expect(doctor.getByRole('region', { name: 'Waiting room' })).toContainText(
    'Diabetes follow-up',
  );

  await desk.goto('/work/front-desk');
  const referrals = desk.getByRole('region', { name: 'Referrals to book' });
  await expect(referrals).toContainText('Recurring tonsillitis');
  await referrals.getByRole('button', { name: /^Mark booked/ }).click();
  await expect(referrals).toBeHidden();
});
