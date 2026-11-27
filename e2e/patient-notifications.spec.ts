import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { dayInIndia, shiftDay } from '../src/app/domain/operations';
import { demoAccountPassword } from '../src/app/mocks/credentials';

async function signIn(page: Page, account: string) {
  await page.goto('/sign-in');
  await page.getByLabel('Account ID').fill(account);
  await page.getByLabel('Password', { exact: true }).fill(demoAccountPassword);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL('/work/portal', { timeout: 20_000 });
}

async function book(page: Page, day: string) {
  await page.getByRole('button', { name: 'Book a visit' }).click();
  const booking = page.getByRole('dialog', { name: 'Book a visit' });
  await booking.getByLabel('Find a clinician').selectOption({ index: 1 });
  await booking.getByLabel('Date', { exact: true }).fill(day);
  const time = booking.getByLabel('Time', { exact: true });
  await expect(time.getByRole('option').nth(1)).toBeAttached();
  await time.selectOption({ index: 1 });
  await booking.getByRole('button', { name: 'Book appointment' }).click();
  const pass = page.getByRole('dialog', { name: 'Appointment pass' });
  await expect(pass).toContainText('Show this pass at reception');
  await pass.getByRole('button', { name: 'Close' }).click();
}

test('shows live care updates to their patient and persists read status across views and tabs', async ({
  page,
}, testInfo) => {
  await signIn(page, 'patient');
  const inboxTab = page.getByRole('button', { name: 'Notifications', exact: true });
  await inboxTab.press('Enter');
  const inbox = page.getByRole('region', { name: 'Notifications', exact: true });
  await expect(inbox).toContainText('No notifications yet.');

  const booking = await page.context().newPage();
  await signIn(booking, 'patient');
  await book(booking, shiftDay(dayInIndia(), 2));
  await book(booking, shiftDay(dayInIndia(), 3));
  await expect(inbox.getByRole('article', { name: 'Appointment booked' })).toHaveCount(2);
  await expect(inbox.getByRole('button', { name: 'Unread (2)' })).toBeVisible();

  const other = await page.context().newPage();
  await signIn(other, 'family');
  await other.getByRole('button', { name: 'Notifications', exact: true }).click();
  await expect(other.getByRole('region', { name: 'Notifications' })).toContainText(
    'No notifications yet.',
  );
  await other.close();
  await booking.getByRole('button', { name: 'Notifications', exact: true }).click();
  const mirrored = booking.getByRole('region', { name: 'Notifications' });
  await expect(mirrored.getByRole('button', { name: 'Unread (2)' })).toBeVisible();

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
  await page.screenshot({
    path: testInfo.outputPath('notifications-390.png'),
    animations: 'disabled',
  });

  await inbox.getByRole('button', { name: 'Unread (2)' }).click();
  await inbox
    .getByRole('article', { name: 'Appointment booked' })
    .first()
    .getByRole('button', { name: 'Mark as read', exact: true })
    .press('Enter');
  await expect(inbox.getByRole('heading', { name: 'Notifications' })).toBeFocused();
  await expect(inbox.getByRole('article')).toHaveCount(1);
  await expect(mirrored.getByRole('button', { name: 'Unread (1)' })).toBeVisible();
  await inbox.getByRole('button', { name: 'Mark all as read' }).click();
  await expect(inbox).toContainText('There are no unread updates.');

  await page.reload();
  await inboxTab.click();
  await expect(inbox.getByRole('article')).toHaveCount(2);
  await expect(inbox.getByRole('button', { name: 'Unread (0)' })).toBeVisible();
  await expect(inbox.getByRole('button', { name: 'Mark all as read' })).toBeDisabled();
  await inbox.getByRole('button', { name: 'View appointments' }).first().press('Enter');
  await expect(page.getByRole('button', { name: 'Appointments', exact: true })).toBeFocused();
  await expect(page.getByRole('button', { name: 'Appointments', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});
