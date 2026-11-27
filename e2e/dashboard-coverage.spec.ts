import { expect, test } from '@playwright/test';
import { demoAccountPassword } from '../src/app/mocks/credentials';

const dashboards = [
  ['D01', 'platform', 'platform', 'Organizations'],
  ['D02', 'success', 'subscriptions', 'Subscriptions'],
  ['D03', 'operations', 'platform-operations', 'Platform Operations'],
  ['D04', 'integration', 'integrations', 'Integrations'],
  ['D05', 'network', 'network', 'Network Performance'],
  ['D06', 'executive', 'overview', 'Hospital Overview'],
  ['D07', 'medicaldirector', 'clinical-governance', 'Clinical governance'],
  ['D08', 'quality', 'quality', 'Quality & Compliance'],
  ['D09', 'reception', 'patients', 'Patient Registry'],
  ['D10', 'reception', 'appointments', 'Appointments'],
  ['D11', 'reception', 'queue', 'Consultation Queue'],
  ['D12', 'patient', 'portal', 'My care'],
  ['D13', 'clinician', 'clinical', 'Clinical Workspace'],
  ['D14', 'wardphysician', 'inpatient-physician', 'Inpatient Physician'],
  ['D15', 'wardnurse', 'nursing-station', 'Nursing Station'],
  ['D16', 'emergency', 'emergency', 'Emergency'],
  ['D17', 'icu', 'critical-care', 'ICU & Critical Care'],
  ['D18', 'theatre', 'operation-theatre', 'Operation Theatre'],
  ['D19', 'admissions', 'beds', 'Bed Management'],
  ['D20', 'lab', 'laboratory', 'Laboratory Worklist'],
  ['D21', 'imaging', 'radiology', 'Radiology & Imaging'],
  ['D22', 'pharmacy', 'pharmacy', 'Pharmacy'],
  ['D23', 'bloodbank', 'blood-bank', 'Blood Bank'],
  ['D24', 'cashier', 'billing', 'Revenue Cycle'],
  ['D25', 'finance', 'finance', 'Finance & Revenue'],
  ['D26', 'claims', 'insurance', 'Insurance & TPA'],
  ['D27', 'stores', 'inventory', 'Inventory & Stores'],
  ['D28', 'procurement', 'procurement', 'Procurement'],
  ['D29', 'workforce', 'workforce', 'HR & Workforce'],
  ['D30', 'biomedical', 'biomedical', 'Biomedical Engineering'],
  ['D31', 'support', 'hospital-support', 'Hospital Support Services'],
  ['D32', 'transport', 'patient-transport', 'Ambulance & Patient Transport'],
  ['D33', 'crm', 'crm', 'Healthcare CRM & Contact Center'],
  ['D34', 'marketing', 'marketing', 'Marketing & Engagement'],
  ['D35', 'analyst', 'analytics', 'Enterprise Analytics & BI'],
  ['D36', 'automation', 'automation', 'AI & Automation Control Center'],
] as const;

const groupSize = 9;
for (let offset = 0; offset < dashboards.length; offset += groupSize) {
  const group = dashboards.slice(offset, offset + groupSize);
  test(`opens dashboards ${group[0][0]} through ${group[group.length - 1][0]} under their assigned roles`, async ({
    context,
  }) => {
    test.setTimeout(150_000);
    for (const [id, account, resource, title] of group) {
      await test.step(`${id} ${title}`, async () => {
        const page = await context.newPage();
        try {
          await page.goto('/sign-in');
          await page.getByLabel('Account ID').fill(account);
          await page.getByLabel('Password', { exact: true }).fill(demoAccountPassword);
          await page.getByRole('button', { name: 'Sign in', exact: true }).click();
          await expect(page).toHaveURL(/\/work\//, { timeout: 20_000 });
          const path = '/work/' + resource;
          if (!page.url().endsWith(path)) await page.goto(path);
          await expect(page).toHaveURL(path);
          const workspace = page.getByRole('main');
          await expect(
            workspace.getByRole('heading', { name: title, level: 1, exact: true }),
          ).toBeVisible();
          await expect(
            workspace.getByRole('status').filter({ hasText: /^Loading .+…$/ }),
          ).toHaveCount(0);
          await expect(workspace.getByRole('alert')).toHaveCount(0);
          for (const width of [390, 768, 1024, 1440]) {
            await page.setViewportSize({ width, height: 900 });
            const documentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
            expect(documentWidth, `${id} at ${width} px`).toBeLessThanOrEqual(width);
          }
        } finally {
          await page.close();
        }
      });
    }
  });
}
