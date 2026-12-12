# Progress ledger

## Visit card and clinician dashboard release, 12 December 2026

- Published the blue visit card on patient Summary, the plan percentage and legend, and the clinician’s Waiting, With you and To review counts to the hosted demo. [Deployed commit](https://github.com/vishalbachhav244/TCH-Healthcare/commit/811864bb759565c33c0f43c74e8aa98d0c2114dc)
- Corrected visit-card text and focus contrast before deployment. Rendered text samples in Chromium measured at least 5.03:1 on the updated card, including hover. The hosted build, lint, formatting and 18 domain tests passed. The existing stylesheet budget and QR dependency warnings remain.
- Live Chromium checks verified that the visit card opens the queue, plan completion survives reload, and the clinician counts update when a visit starts. Both workspaces reflowed at 390, 768, 1024 and 1440 px. The Summary passed automated accessibility checks in light and dark appearance. [Live demo](https://tch-healthcare-demo.pages.dev/) · [Patient Summary at 390 px](screenshots/release-visit-hero-390.png) · [Clinician Today at 390 px](screenshots/release-doctor-glance-390.png)

## Ten complete clinic-day records, 12 December 2026

- Added ten synthetic Meridian patients, `TC-MERIDIAN-09001` through `TC-MERIDIAN-09010`, to Dr. Nandita Rao’s current IST clinic day. `clinician` can find them in Today or search `TC-MERIDIAN-090` in Patients. `todaypatient01` through `todaypatient10` each open their own patient portal. [Demo accounts](../README.md#run-the-evaluation-workspace)
- Each patient has a complete profile, a waiting ticket, six intake vital values, two signed visits, all seven health trend metrics, a released lab and imaging report, a signed prescription, history and documents, follow-up and referral records, and bills with a receipt. [Fixture records](../src/app/mocks/today-clinic.ts)
- The browser adds the cohort once on its first load of this release. An upgrade from the previous hosted bundle preserved the browser’s earlier clinic date and existing patient record, added ten visits for the current IST date, and retained them across reload. The contract checks confirmed separate ownership, unique queue tickets, and denial of cross-account and cross-facility access. [Contract checks](../src/app/mocks/today-clinic.spec.ts)
- The hosted build, lint, formatting and focused Chromium journey passed locally. The initial unit run passed 94 of 97 checks. Two portal assertions used global fixture counts and one new assertion expected the documents array without its response wrapper. Both affected test files passed the rerun with five checks. [Browser journey](../e2e/today-clinic.spec.ts)
- Cloudflare published the update. Both the new cohort journey and the existing signed-consultation journey passed on the public build. Reflow and automated accessibility checks passed for the clinician list and patient queue. [Deployed commit](https://github.com/vishalbachhav244/TCH-Healthcare/commit/f60abff938ad8428ebafba4f915281a13c9bd7da) · [Clinician list at 390 px](screenshots/today-clinician-release-390.png) · [Patient Summary at 390 px](screenshots/today-patient-release-390.png)

## Phone experience release, 12 December 2026

- Published the patient plan rings, moving dock selection, chart scrubbing, clinician in-room indicator and standalone launch screen to the hosted demo. The release uses the existing Angular 22 lockfile. [Deployed commit](https://github.com/vishalbachhav244/TCH-Healthcare/commit/a138fd27ba81718c5b8ec7a7c7390308016e6f55)
- A clean hosted build, lint, formatting and 18 domain tests passed. Chromium checks exercised the chart pointer interaction, the keyboard-accessible readings table and dock, the in-room indicator after starting a visit, and one launch screen per session in emulated standalone mode.
- The public build passed the same Chromium checks. Health Trends reflowed at 390, 768, 1024 and 1440 px. Automated accessibility checks passed on Summary and Health Trends, including dark appearance for Health Trends. [Live demo](https://tch-healthcare-demo.pages.dev/) · [Patient plan](screenshots/release-phone-plan-rings.png) · [Clinician in-room indicator](screenshots/release-phone-in-room.png)
- The existing stylesheet budget and QR dependency warnings remain. Physical iPhone installation remains unverified.

## Hosted demo release, 12 December 2026

- Published multi-record consent, inpatient tariff and ward-dose billing, separate stock-count approval, equipment service schedules, patient bill notifications, and collection-day reopening. The release uses the existing Angular 22 lockfile and Dexie schema 50. [Deployed commit](https://github.com/vishalbachhav244/TCH-Healthcare/commit/451b98c1768313a94ea0ff349da5d0c6d59280f3)
- Lint, formatting, the hosted build, 18 domain tests and the bill-notification ownership and preference contract passed. An upgrade from the previous hosted bundle preserved a closed collection day. Live Chromium checks verified reason validation, reopening, closing again, audit history after reload and denial of Finance access for the stores supervisor. [Live demo](https://tch-healthcare-demo.pages.dev/) · [Finance history at 390 px](screenshots/release-finance-reopen-390.png)
- Two Playwright journeys passed on the live build. They verified second-user stock-count approval and the resulting ledger entry, plus multi-record consent, connector suspension, revocation and automated accessibility checks. [Browser coverage](../e2e/operations.spec.ts)
- The existing stylesheet budget and QR dependency warnings remain. The earlier time-of-day test issue is recorded under the preventive service update below.

## Clinician and front desk release, 11 December 2026

- Published the five-tab clinician workspace and patient timeline, front desk walk-ins and missed-appointment follow-up, nurse triage, clinical referrals and addenda, amended lab reports, inpatient medication chart and billing advances and discounts. The hosted demo uses the existing Angular 22 lockfile and Dexie schema 48. [Deployed commit](https://github.com/vishalbachhav244/TCH-Healthcare/commit/358fac30f3cd9e55ba8206000887e9b5f09fb615) · [Remaining product gaps](GAP_ASSESSMENT.md)
- A Chromium upgrade check from the previous hosted bundle preserved an in-progress consultation. Live checks covered the clinician navigation and timeline, missed-appointment follow-up across reload, and the triage account’s access boundary. [Live demo](https://tch-healthcare-demo.pages.dev/) · [Clinician workspace at 390 px](screenshots/release-clinician-patients-390.png) · [Front desk at 1440 px](screenshots/release-front-desk-1440.png)
- Lint, formatting, all three builds and the release verification script passed. The full parallel rerun was stopped after timeouts. The focused rerun passed 10 contract tests and six Chromium journeys. The consultation journey timed out on the five-second next-patient assertion and passed against the live build with a 20-second assertion timeout. The existing component style budget and QR dependency warnings remain. [Release checks](../scripts/verify-release.mjs) · [Consultation journey](../e2e/doctor-day.spec.ts)

## Hosted demo release, 11 December 2026

- Published the mobile patient and staff updates, reception no-show workflow and clinician day and consultation to the public synthetic demo. Angular and CDK are pinned to 22.3.3, CLI and build to 22.3.1, Node to 24.22.3, TypeScript to 6.0.3 and RxJS to 7.8.2. [Deployed commit](https://github.com/vishalbachhav244/TCH-Healthcare/commit/15b06535c09db653ba6475e19ed9f36d265d663d) · [Lockfile](../package-lock.json) · [Angular compatibility](https://angular.dev/reference/versions)
- Isolated the contract test’s reporting window from the new clinic history fixtures. All 84 unit and contract tests and 52 Chromium journeys passed. Lint, formatting, all three builds and release verification passed. [Clinician journey](../e2e/doctor-day.spec.ts) · [Release checks](../scripts/verify-release.mjs)
- Verified that Cloudflare serves the expected bundle. Live Chromium checks covered the clinician day, mobile consultation, a visit that persisted across reload, the loaded patient Summary and denial of the clinician route for a patient. [Live demo](https://tch-healthcare-demo.pages.dev/) · [Clinician day at 390 px](screenshots/release-clinician-390.png) · [Patient Summary at 390 px](screenshots/release-patient-summary-390.png)
- The build emits style budget warnings for the clinical worklist and patient portal, and CommonJS warnings for the QR dependencies. New waiting-room fixtures are visible in a fresh demo browser profile.

## Preview styling and Summary, 8 December 2026

- Restored the checked-in shared stylesheet after a local rewrite removed the sign-in layout and responsive rules. The original working copy and a Git patch were saved outside the repository. [Restored sign-in](screenshots/restored-sign-in-390.png)
- Moved Health trends below the appointment, report, bill and booking action so the first mobile viewport follows the selected Summary design. Added browser checks for narrow sign-in and for the report and bill cards to sit fully above the bottom dock. [Restored Summary](screenshots/restored-summary-390.png) · [Verification](TEST_REPORT.md#preview-styling-and-summary-8-december-2026)

## Doctor and Reception dashboard review, 7 December 2026

1. **Reception appointments.** The appointment list and booking actions were easy to find on the live screen. Staff had to scan the list for arrival and completion counts. The new daily cards show totals and filter by state. [Updated Appointments](screenshots/reception-appointments-1440.png)
2. **Reception queue.** Arrival verification and token controls were already visible. The new summary shows queue stages and the observed median time from arrival to first call. It shows how many measurements were used and has an empty state for days without calls. [Updated Queue](screenshots/reception-queue-summary-1440.png)
3. **Doctor’s consultation.** The live worklist showed individual visit states, and the chart showed notes and current observations. The updated worklist adds assigned-visit counts. The wider chart brings dated glucose and vitals readings into the consultation with keyboard-selectable ranges and textual data. [Updated Clinical Workspace](screenshots/doctor-glucose-trends-1440.png)

The visual review covered the existing live desktop screens and the updated Chromium views. Keyboard and responsive checks are recorded in the test report. Physical device and screen-reader testing remain open. [Contracts](API_CONTRACTS.md) · [Verification](TEST_REPORT.md#doctor-and-reception-dashboards-7-december-2026)

## Patient health trends, 7 December 2026

- Added color-coded glucose, heart rate and blood pressure cards to Summary. Health trends opens from Summary and Records with blood glucose, HbA1c, heart rate, blood pressure, blood oxygen, temperature and weight. The detail view has 7-, 30- and 90-day filters, a glucose average and a readings table. [Portal screen](../src/app/features/patient-trends.html) · [Design system](DESIGN_SYSTEM.md)
- Added a scoped read-only measurement API and Dexie version 40. The seed and migration retain historical dates from the workspace reference day. [Typed measurements](../src/app/domain/health-measurements.ts) · [API contract](API_CONTRACTS.md) · [Storage](MOCK_DATA_ARCHITECTURE.md)
- Verified browser reload, keyboard selection, ownership, disabled facility access, light and dark appearance, and a version 39 profile migration. Physical iPhone Safari and VoiceOver remain unverified. [Verification](TEST_REPORT.md#patient-health-trends-7-december-2026) · [Summary](screenshots/health-trends-summary-390.png) · [Blood glucose](screenshots/glucose-trends-390.png) · [Blood pressure in dark mode](screenshots/blood-pressure-trends-dark-390.png)

## Benchmarked patient portal implementation, 7 December 2026

- Applied the selected Summary, Care and Live queue board to the existing Angular portal. Summary now opens the latest available laboratory report directly. Care groups appointment states and keeps patient booking, passes, rescheduling, cancellation and earlier visits accessible. [Delivered screens](CORE_CARE_DELIVERY.md#routes-and-shared-records)
- Added the patient-scoped Live queue view. Check-in opens the appointment identified by the API. The token and visit progression come from the existing appointment and queue data. [Design QA](../design-qa.md)
- Verified Node 24.22.3, Angular and CDK 22.3.2, CLI and build 22.3.0, TypeScript 6.0.3 and RxJS 7.8.2. The exact versions remain pinned. [Angular compatibility](https://angular.dev/reference/versions) · [Verification](TEST_REPORT.md#benchmarked-patient-portal-implementation-7-december-2026)

## Apple Health and Fitness visual benchmark, 7 December 2026

- Inspected both Apple iOS 27 Summary illustrations beside the previous TrueCare mockups. Created and inspected a six-image side-by-side comparison of the Apple references and the earlier and revised TrueCare screens.
- Created four revised boards with 12 patient screens, including a compact light Summary and a dark live queue. Verified the PNG files and documentation links. The artefacts are static design references. [Comparison findings and revised screens](design-references/patient-pwa/benchmarked/README.md)

## Patient PWA visual references, 7 December 2026

- Created six light appearance boards covering 12 patient screens and a three-frame dark appearance storyboard for opening an appointment pass. The set uses iOS system typography and grouped navigation patterns with original TrueCare workflows and graphics. [Screen boards and route mapping](design-references/patient-pwa/README.md)
- Reviewed the generated visuals, checked the PNG files and local links, and checked the proposed foreground color pairs. The route map records the current dialogs, and the storyboard provides motion and reduced-motion targets for future implementation. [Generation prompts](design-references/patient-pwa/image-prompts.md)

## Synthetic profiles and report exports, 7 December 2026

- Populated 2,500 tenant-scoped registry profiles with names, dates of birth, city, language and fictional contacts. The PWA and Patient Registry share the profile card and typed contract. [Profile card](../src/app/features/patient-profile-card.ts) · [Mock data architecture](MOCK_DATA_ARCHITECTURE.md)
- Linked the Meridian patient’s signed visit to a released lipid panel, abdominal ultrasound, prescription, patient-managed letter, invoice and receipt. Added a booked review and retained the original seeded and locally written records. [Seed](../src/app/mocks/patient-profile-seed.ts) · [OpenAPI](openapi.yaml)
- Added specimen, measurement, reference range and reviewer details for released laboratory results. Imaging reports show technique, findings and impression. Both report types download as A4 PDFs with matching identifiers. [Patient PWA](CORE_CARE_DELIVERY.md) · [Verification](TEST_REPORT.md#synthetic-profiles-and-report-exports-7-december-2026)
- Verified 47 Chromium journeys and 74 unit and contract tests across full and focused runs, including the existing-profile migration, dashboard access and PWA offline reload. Physical iPhone Safari testing remains open. [Profile screenshot](screenshots/demo-profile-390.png) · [Laboratory report screenshot](screenshots/demo-lab-report-390.png)

## Product audit and dashboard redesign, 7 December 2026

- Reworked the patient Summary around a date-led care card, direct actions, report and bill highlights, and a floating navigation dock. Aligned mobile sheets, focus states, light and dark palettes and reduced-motion transitions across patient screens. The staff sidebar, dashboards, charts, controls and sign-in share the updated typography and colors. [Design and routes](CORE_CARE_DELIVERY.md)
- Added clinician draft charts and a signature lock, assigned laboratory progress and published findings, a patient wait estimate based on same-day queue calls, and posted payment history with consistent invoice dates. [Mock contracts](openapi.yaml)
- Added partial dispensing across in-date lots and returns credited to the original charge. Dexie version 38 adds visit charts and permits multiple pharmacy invoices while retaining earlier medication records. Verified a version 37 browser profile could return a unit against its original dispensing after upgrade. [Pharmacy tests](../src/app/mocks/core-care.spec.ts)
- Updated release verification to open the installed app bundle, reload the visited Records view offline, check the static cache and recover on reconnect. [Release check](../scripts/verify-release.mjs)
- Passed 46 Chromium journeys and 73 unit and contract cases across the full and focused runs. Completed the 60-entry-point layout and accessibility audit, all three builds and release verification. Windows WebKit stalled during local database testing. [Test report](TEST_REPORT.md#product-audit-and-dashboard-redesign-7-december-2026) · [Screenshots](CORE_CARE_DELIVERY.md#browser-screenshots)

## Patient portal redesign, 7 December 2026

- Rebuilt the patient navigation around Summary, Care, Records, Updates and Sharing. Summary shows an upcoming appointment or current stay, released reports, follow-ups and bills. Removed the wellness tracker UI and API while preserving existing synthetic database records. [Delivery register](CORE_CARE_DELIVERY.md)
- Applied system typography, light and dark palettes independent of the logo, accessible focus and touch states, and reduced-motion support. [Patient theme](../src/_patient-theme.scss) · [Browser screenshots](CORE_CARE_DELIVERY.md#browser-screenshots)
- Passed 72 unit and contract tests, 45 Chromium tests, all three builds and release verification. Checked all 13 patient views in both appearances. The portal component stylesheet still exceeds its warning budget. [Test report](TEST_REPORT.md#patient-portal-redesign-7-december-2026)

## Core care and patient PWA, 6 December 2026

- Extended the enterprise application’s shared appointments, queue, laboratory, prescriptions, admissions and billing records. The five patient tabs, longitudinal timeline, check-in, measurements, goals and bill actions are on the existing routes. The [delivery register](CORE_CARE_DELIVERY.md) records changed routes, retained workflows, contracts, release boundaries and outstanding acceptance.
- Added patient ownership, stale edit, duplicate check-in, failed payment and diagnostic charge contract cases in [core-care.spec.ts](../src/app/mocks/core-care.spec.ts). Added browser journeys for mobile wellness, dark appearance, connectivity feedback and cross-workspace QR check-in in [patient-care.spec.ts](../e2e/patient-care.spec.ts).
- Verified 72 domain and contract checks, 43 Chromium tests, the three builds, release isolation, and static PWA caching after an online visit under service worker control. [Test report](TEST_REPORT.md#core-care-and-patient-pwa-6-december-2026) · [Patient and staff screenshots](CORE_CARE_DELIVERY.md#browser-screenshots)

## Dashboard and workflow completion audit, 28 November 2026

- Audited routed screens, local commands and existing assertions across [all 36 dashboards](DASHBOARD_REGISTRY.md#dashboard-completion-audit) and [all 15 numbered product workflows](WORKFLOW_SPECIFICATIONS.md#connected-workflow-completion-audit). Added per-dashboard and per-workflow implementation and acceptance checklists, plus cross-dashboard handoff journeys.
- Added a [sequenced implementation plan](FRONTEND_IMPLEMENTATION_STATUS.md#implementation-plan-from-the-completion-audit) and [earlier catalogue reconciliation](PRODUCT_SCOPE.md#earlier-catalogue-reconciliation). Shared facility and permission rules come first, followed by outpatient and inpatient work through payment, specialty and enterprise handoffs, and product-wide acceptance. The catalogue still requires exact screen and requirement mapping. Full acceptance remains open.
- Reran 68 domain and contract tests and 41 Chromium checks, including the 36 primary dashboard roles at all four widths. All passed. The [test report](TEST_REPORT.md#completion-audit-rerun) and [accessibility report](ACCESSIBILITY_REPORT.md) describe verification limits and link representative screenshots. Verified updated local documentation links, dashboard and workflow checklist counts, and whitespace.

## Hospital and India workflow gap closure plan, 28 November 2026

- Added the [pending frontend gap closure plan](WORKFLOW_SPECIFICATIONS.md#pending-frontend-gap-closure-plan), with delivery order and acceptance scenarios for clinic, inpatient, diagnostics, pharmacy, cashier, claims, emergency, downtime and quality workflows.
- Documented simulated ABHA registration, scheme and claims handling, local-language and assisted access, and optional maternity and public-sector scenarios. Pilot states, languages, schemes and specialties still need to be confirmed.
- Linked the plan from the [enterprise brief](ENTERPRISE_FRONTEND_BRIEF.md#16-complete-connected-business-workflows), [implementation checkpoint](FRONTEND_IMPLEMENTATION_STATUS.md#continuation-checkpoint) and [dashboard register](DASHBOARD_REGISTRY.md). All work items remain pending. Verified documentation links and whitespace. The [existing browser evidence](TEST_REPORT.md) applies to the current app.

## Advanced administration development plan, 28 November 2026

- Added the [pending plan](TENANT_CONFIGURATION.md#pending-advanced-administration-plan) for facility templates, per-module configuration, named staff with combined duties, temporary cover and delegated administration.
- Linked delivery order and acceptance criteria from the [enterprise brief](ENTERPRISE_FRONTEND_BRIEF.md#10-multi-tenancy-and-configurable-modules), [continuation checkpoint](FRONTEND_IMPLEMENTATION_STATUS.md#continuation-checkpoint), [dashboard register](DASHBOARD_REGISTRY.md), and [onboarding workflow](WORKFLOW_SPECIFICATIONS.md).
- All planned capabilities remain pending. Validated 17 updated documentation links and heading targets and ran `git diff --check`. The [current administration screen](screenshots/platform-desktop.png) and [authorization matrix](AUTHORIZATION_MATRIX.md) document the existing behavior.

## Frontend progress report, 28 November 2026

- Added a plain-language [frontend progress report](TrueCare%20Frontend%20Progress%20Report.docx) covering all 36 enterprise dashboards, their working demo workflows, and the remaining frontend work. The equally weighted dashboard review scored 95 of 144 points (about 66%). The earlier app at the workspace root has its own catalogue and is summarized separately.
- Re-ran the enterprise app's 68 business-rule and contract tests and 41 Chromium checks. All passed, including coverage of all 36 dashboards at 390, 768, 1024 and 1440 pixels. Reviewed all six report pages in a Word render. [Test evidence and screenshots](TEST_REPORT.md) · [Accessibility evidence](ACCESSIBILITY_REPORT.md)
- Exact screen and requirement coverage still needs a mapping from the earlier catalogue to the enterprise app. Full workflow and accessibility acceptance remains open. [Dashboard registry](DASHBOARD_REGISTRY.md) · [Screen inventory](SCREEN_INVENTORY.md)

## Account recovery and signed health history, 28 November 2026

- Added account profiles and enrolled patient password management. Changing or resetting a password revokes open sessions. Recovery uses a one-time code saved by the patient in the evaluation browser profile. [Account settings](../src/app/features/account-settings.html) · [Recovery](../src/app/features/account-recovery.html)
- Added coded conditions, allergies and past procedures to assigned consultations. Clinicians can withdraw drafts. Patients see the remaining entries from signed completed visits at their facility. [Health history](../src/app/features/health-history.html) · [OpenAPI](openapi.yaml)
- Chromium upgraded a version 33 database, restored and revoked a legacy session, and populated the example allergy from an existing signed encounter. [Mock data architecture](MOCK_DATA_ARCHITECTURE.md) · [Migration](../src/app/mocks/database.ts)
- Passed 68 unit and contract tests, 41 Chromium checks, three builds and release verification. All 36 dashboard routes passed role and reflow checks. [Test report](TEST_REPORT.md) · [Accessibility report](ACCESSIBILITY_REPORT.md)

## Patient document intake and demo settlement, 28 November 2026

- Expanded the patient document catalogue and added a selection review for attaching up to five PDF and TXT samples together. A duplicate or invalid file leaves the entire batch unrecorded. [Document intake](../src/app/features/patient-documents.html) · [OpenAPI](openapi.yaml)
- Connected My care Bills to the same payment ledger used by Finance. Patients can confirm their outstanding balance and download a demo receipt. Ownership, stale balances, insurance holds, closed collection days and concurrent writes are checked before posting. [Portal bills](../src/app/features/portal.html) · [Contract tests](../src/app/mocks/patient-portal.spec.ts)
- Passed 66 contract and domain tests and 40 distinct Chromium checks across the regression and focused reruns. All 36 primary dashboards opened under their assigned roles and reflowed at all four target widths. [Test report](TEST_REPORT.md) · [Mobile document batch](screenshots/document-batch-390.png) · [Mobile demo receipt](screenshots/portal-payment-390.png)
- The brief gives baseline counts of 137 screens and 171 requirements. The individual catalogue entries are needed for full coverage verification. Implementation gaps remain in the dashboard and workflow registers. [Implementation status](FRONTEND_IMPLEMENTATION_STATUS.md) · [Dashboard registry](DASHBOARD_REGISTRY.md)

## Patient notification preferences, 28 November 2026

- Added facility-specific choices for appointment and follow-up updates and for lab and imaging reports. Saving updates the inbox across tabs. Re-enabling a category restores its history and read status. [Preferences dialog](../src/app/features/patient-notification-preferences.html) · [OpenAPI](openapi.yaml)
- Added version checks for competing saves and kept the choices scoped to the signed-in patient. The Chromium upgrade from version 32 to 33 defaulted both categories on and preserved an existing read receipt after toggling a category. [Mock adapter](../src/app/mocks/patient-notifications.ts) · [Migration](../src/app/mocks/database.ts)
- Passed 64 unit and contract tests, 34 Chromium journeys, all three builds and release verification. The new dialog passed keyboard, reflow and mobile axe checks. [Test report](TEST_REPORT.md) · [Mobile notification preferences](screenshots/notification-preferences-390.png)
- General file intake and additional notification categories remain open. [Dashboard registry](DASHBOARD_REGISTRY.md)

## In-app patient notifications, 27 November 2026

- Added an inbox under My care for appointment bookings, changes, arrivals, follow-ups and published laboratory and imaging reports. Patients can filter unread updates, acknowledge one or all, and open the relevant care view. [Inbox](../src/app/features/patient-notifications.html) · [Mobile notifications](screenshots/notifications-390.png)
- Joined care events to their current facility and patient records. Read receipts preserve the first read time, and facility invalidations sync open tabs. Chromium verified that upgrading from version 31 to 32 surfaces an existing appointment event and preserves its new receipt after reload. [Mock adapter](../src/app/mocks/patient-notifications.ts) · [OpenAPI](openapi.yaml)
- Passed 63 unit and contract tests, 33 Chromium journeys, all three builds and release verification. Browser checks covered patient isolation, read state across tabs, reflow and keyboard focus. [Test report](TEST_REPORT.md) · [Accessibility report](ACCESSIBILITY_REPORT.md)
- General file intake, notification preferences and additional update categories remain open. [Dashboard registry](DASHBOARD_REGISTRY.md)

## Caregiver matching for family profiles, 27 November 2026

- Added facility-scoped, single-use caregiver codes to My care. Patients choose a relationship and grant appointment and document access separately. The evaluation shares records across tabs in one browser profile. [Family link form](../src/app/features/family-link.html) · [OpenAPI](openapi.yaml)
- Added tenant and facility checks for newly enrolled caregivers. The contract covers unauthorised, replaced, expired and reused codes, duplicate and self-links, and kiosk check-in with a delegated appointment pass. Chromium verified that upgrading from version 30 to 31 preserves existing grants. [Mock command](../src/app/mocks/family-link.ts) · [Contract tests](../src/app/mocks/family-link.spec.ts)
- Passed 61 unit and contract tests, 32 Chromium journeys, all three builds and release verification. The new journey covered reload, keyboard focus, reflow and mobile axe checks. General file intake and notifications remain open in the Patient & Family workspace. [Test report](TEST_REPORT.md) · [Mobile linked family profile](screenshots/family-link-390.png) · [Dashboard registry](DASHBOARD_REGISTRY.md)

## Facility enrollment invitations, 27 November 2026

- Added invitation management to the Patient Registry. Reception and clinic staff can issue 24-hour or seven-day invitations, copy a new code and revoke unused invitations at their assigned facility. History and audit identify invitations by reference. [Invitation workspace](../src/app/features/patient-invitations.ts) · [OpenAPI](openapi.yaml)
- Verified the version 29 to 30 upgrade in Chromium. It preserved a prior claim and allowed an unused sample invitation to enroll a patient. New invitations enforce expiration and revocation in the claim transaction. [Migration](../src/app/mocks/database.ts) · [Contract tests](../src/app/mocks/invitations.spec.ts)
- Passed 59 unit and contract tests, 31 Chromium journeys, all three builds and release verification. The invitation journey also passed a focused rerun with clipboard and mobile table checks. [Test report](TEST_REPORT.md) · [Mobile invitation history](screenshots/patient-invitations-390.png)

## Demo sign-in password, 27 November 2026

- Rotated the shared password for all 43 built-in accounts. The mock sign-in and hosted sign-in page use the same value. Invitation-based patient enrollment continues to use a password chosen by the patient. [Credentials](../src/app/mocks/credentials.ts) · [Hosted sign-in screenshot](screenshots/cloudflare-demo-sign-in.jpg)
- Lint, formatting, 57 unit and contract tests, all three builds and release verification passed. The contract rejects the previous password and accepts the new password for every built-in account. Chromium passed the invited enrollment, public booking and clinic access journeys. [Contract cases](../src/app/mocks/rest.spec.ts) · [Release verification](../scripts/verify-release.mjs)

## Public Cloudflare evaluation, 27 November 2026

- Preserved the existing commit history at [TCH-Healthcare on GitHub](https://github.com/vishalbachhav244/TCH-Healthcare). Added a separate Angular build for the public synthetic demo and kept the local evaluation and inactive release configurations. [Build configuration](../angular.json) · [Deployment guide](DEPLOYMENT_GUIDE.md)
- The hosted build reuses the evaluation interceptor and only activates at its assigned HTTPS origin. Its sign-in displays synthetic sample credentials. [Hosted evaluation](../src/app/core/evaluation.hosted.ts) · [Sign-in](../src/app/features/sign-in.html)
- Release verification checks the inactive bundle, loopback and hosted origin restrictions, rejected credentials, patient sign-in, reload and restricted workspace access. [Verification script](../scripts/verify-release.mjs)
- Cloudflare Pages built `main` from GitHub using Node 24.22.3. Verified the public sign-in, patient session after reload, restricted administrator route and direct links to Find care and the kiosk. Lint, formatting, 56 unit and contract tests, all three builds and release verification passed. [Live demo](https://tch-healthcare-demo.pages.dev) · [Sign-in screenshot](screenshots/cloudflare-demo-sign-in.jpg)
- Three Playwright journeys passed against Cloudflare, covering invited patient enrollment, care discovery and booking, and document upload, sharing and withdrawal. These journeys include keyboard, responsive and automated accessibility checks. The enrollment test now waits for the sign-in page before filling its Account ID field. [Browser scenarios](../e2e/operations.spec.ts)
- The local Chromium pass completed 29 of 30 journeys. The document scenario timed out during the full run and passed on an isolated local rerun and against Cloudflare.
- GitHub access for the Cloudflare Workers and Pages app was approved and saved for `TCH-Healthcare` under selected-repository access. The Pages production branch is `main`.
- Production healthcare operations still require the backend and authoritative access controls. [Deployment guide](DEPLOYMENT_GUIDE.md)

## Imaging and discharge record exchange, 27 November 2026

- Added published imaging reports and released discharge summaries to the patient consent picker. New approvals carry the selected source version. The exchange rejects drafts, stale versions and mismatched patient, facility or clinical relationships. [Patient consent](../src/app/features/patient-sharing.ts) · [Exchange adapter](../src/app/mocks/interoperability.ts)
- Added recipient previews with source and release details. Shared discharge summaries present the course, destination and follow-up without patient identity or bed details. Revocation clears both preview types in an open recipient tab. [Recipient workspace](../src/app/features/record-requests.html)
- Opened saved laboratory and document grants from a version 29 database in Chromium. Imaging and discharge reuse the existing grant store and require no database migration. [OpenAPI](openapi.yaml) · [Test evidence](TEST_REPORT.md)
- Passed 56 contract and domain tests, 30 Chromium journeys, keyboard and responsive checks, both builds and release verification. [Test report](TEST_REPORT.md) · [Accessibility report](ACCESSIBILITY_REPORT.md)
- Raw imaging exchange and external record import remain open. [Implementation status](FRONTEND_IMPLEMENTATION_STATUS.md) · [Shared imaging report](screenshots/shared-imaging-1440.png) · [Shared discharge summary](screenshots/shared-discharge-390.png)

## Patient enrollment and live QR scanning, 27 November 2026

- Added invitation-based patient enrollment. The adapter validates facility and tenant, creates a separate synthetic patient and credential, claims the invitation and starts a patient session in one transaction. Registration resumes a selected booking when its facility matches the invitation. [Registration screen](../src/app/features/patient-registration.ts) · [Registration adapter](../src/app/mocks/registration.ts)
- Added a shared live QR camera scanner for the kiosk and reception. It starts on request, decodes frames in the browser without audio, fills the existing pass field and releases the stream. Image and manual code entry remain available. [Camera scanner](../src/app/features/live-pass-camera.ts)
- Verified the version 28 to 29 upgrade in Chromium. An existing session and appointment pass survived, and a separate patient registered with an invitation from the matching facility and tenant. [Migration](../src/app/mocks/database.ts) · [OpenAPI](openapi.yaml)
- Passed 54 contract and domain tests, 30 Chromium journeys, mobile axe and responsive checks, both builds and release verification. [Test report](TEST_REPORT.md) · [Accessibility report](ACCESSIBILITY_REPORT.md)
- Camera tests use a simulated Chromium stream. Physical-device acceptance and invitation administration remain open. [Mobile enrollment](screenshots/patient-registration-390.png) · [Mobile camera with simulated frame](screenshots/kiosk-camera-390.png)

## Public discovery, booking and kiosk check-in, 27 November 2026

- Added Find care with published facility and clinician search, specialty filters, available dates and times, and a booking selection that survives patient sign-in. Confirmation rechecks the patient facility scope and current slot and writes the shared appointment. [Discovery workspace](../src/app/features/care-discovery.ts) · [Public adapter](../src/app/mocks/public-care.ts)
- Added self-service check-in with pass code or QR image entry. The kiosk and reception share arrival validation and token allocation. The kiosk shows only the assigned token and clears the receipt after 45 seconds. [Kiosk workspace](../src/app/features/check-in-kiosk.ts) · [Arrival transaction](../src/app/mocks/arrival.ts)
- Added versioned platform controls for directory publication and kiosk access. Schema version 28 preserved a saved appointment pass, family grant and facility configuration versions during a Chromium upgrade. Inactive facilities stayed hidden. [Migration](../src/app/mocks/database.ts) · [OpenAPI](openapi.yaml)
- Passed 52 contract and domain tests, 28 Chromium journeys, responsive and keyboard checks, both builds and release verification. [Test report](TEST_REPORT.md) · [Accessibility report](ACCESSIBILITY_REPORT.md)
- Live camera scanning and patient self-registration remain open. The two patient demo accounts can book at Meridian Medical Centre. [Implementation status](FRONTEND_IMPLEMENTATION_STATUS.md) · [Find care](screenshots/find-care-1440.png) · [Kiosk receipt](screenshots/kiosk-token-390.png)

## Patient family profiles, 27 November 2026

- Added Family profiles to My care. Rajesh can give Ananya 24 hours or 7 days of access to appointments, documents or both. Ananya can book within the facility schedule, issue a separate family pass and preview or download available document versions. [Family workspace](../src/app/features/family-access.ts) · [Adapter](../src/app/mocks/family-access.ts)
- Enforced account, facility, tenant, relationship, version and permission checks. Revocation closes open family content. Reception rejects outdated family passes while the patient's own pass stays valid. [Authorization matrix](AUTHORIZATION_MATRIX.md) · [Contract tests](../src/app/mocks/rest.spec.ts) · [Browser journey](../e2e/operations.spec.ts)
- Added schema version 27 and seven OpenAPI operations. Chromium upgraded an existing version 26 database, preserved a saved document and appointment pass, and created an inactive family relationship. [Migration](../src/app/mocks/database.ts) · [OpenAPI](openapi.yaml)
- Passed 50 contract and domain tests, 26 Chromium journeys, responsive and keyboard checks, both builds and release verification. [Test report](TEST_REPORT.md) · [Accessibility report](ACCESSIBILITY_REPORT.md)
- Family access currently uses one pre-verified synthetic relationship at Meridian Central. Family onboarding, public discovery and kiosk check-in remain open. [Implementation status](FRONTEND_IMPLEMENTATION_STATUS.md) · [Desktop family profiles](screenshots/family-profiles-1440.png) · [Mobile family pass](screenshots/family-pass-390.png)

## Patient documents and exchange, 27 November 2026

- Added the patient document library and sample-file picker. A patient can load a supplied PDF or TXT, preview provenance, download the file or withdraw their upload. The adapter validates exact sample bytes and keeps one immutable catalogue reference. [Patient library](../src/app/features/patient-documents.ts) · [Document adapter](../src/app/mocks/patient-documents.ts)
- Added release and withdrawal of attendance notes from assigned signed visits. The released note appears in the patient’s library. [Signed visit documents](../src/app/features/clinical-visit-documents.ts)
- Extended the exchange to exact document versions. Recipient previews clear live on source withdrawal, and a subsequent denied request is audited. [Exchange adapter](../src/app/mocks/interoperability.ts) · [OpenAPI](openapi.yaml)
- Verified schema version 26 in Chromium with a saved laboratory grant and approved draft. The new document library opened, and the existing grant still opened its laboratory report. Poppler opened the supplied one-page PDF. [Migration](../src/app/mocks/database.ts) · [Test evidence](TEST_REPORT.md)
- Passed 48 domain and contract tests, 25 Chromium journeys, both builds and release verification. [Mobile patient document](screenshots/patient-document-390.png) · [Desktop shared document](screenshots/shared-document-1440.png)
- Family access, general file intake, public discovery, kiosk check-in and additional exchange formats remain open. [Implementation status](FRONTEND_IMPLEMENTATION_STATUS.md)

## Enterprise Analytics and Automation, 27 November 2026

- Added D35 `/work/analytics` for facility date windows, specialty breakdowns, appointment volume, queue wait, net collections and aggregate CSV. Report queries validate facility and tenant relationships. [Analytics workspace](../src/app/features/analytics.ts) · [Report adapter](../src/app/mocks/analytics.ts)
- Added D36 `/work/automation` for a default-paused facility policy, daily quota and redacted usage. Clinicians generate, edit the format and decide on synthetic administrative drafts from their own signed visits. [Automation workspace](../src/app/features/automation.ts) · [Policy and draft adapter](../src/app/mocks/automation.ts)
- Added schema version 25 and 5 OpenAPI operations. A Chromium migration preserved a saved campaign and enquiry, opened both new roles and showed the initial paused policy. [Migration](../src/app/mocks/database.ts) · [OpenAPI](openapi.yaml)
- Verified 36 workspace mappings to registered Angular routes. Passed 46 domain and contract tests, 24 Chromium journeys, both builds and release verification. [Test evidence](TEST_REPORT.md) · [Analytics report](screenshots/analytics-1440.png) · [Mobile automation activity](screenshots/automation-390.png)
- All 36 dashboard IDs now have working routes with partial workflow coverage. Saved reports, additional automation policies, richer draft authoring and full feature acceptance remain open. [Implementation status](FRONTEND_IMPLEMENTATION_STATUS.md)

## CRM and Marketing & Engagement, 27 November 2026

- Added D33 `/work/crm` for registered-patient enquiries, agent assignment, contact history and slot-checked booking. Cancelling a linked appointment returns the enquiry to the worklist and updates conversion. [CRM workspace](../src/app/features/crm.ts) · [CRM adapter](../src/app/mocks/crm.ts)
- Added D34 `/work/marketing` for conversion by source and local campaign simulations. Patient preferences govern current audience eligibility. Facility engagement can be withdrawn from both staff workspaces while patients keep access to their preferences. [Marketing workspace](../src/app/features/marketing.ts) · [Patient preferences](../src/app/features/contact-preferences.ts)
- Added schema version 24 and 11 OpenAPI operations. Chromium confirmed the upgrade preserved saved support and transport operations and established the new role memberships. [Migration](../src/app/mocks/database.ts) · [OpenAPI](openapi.yaml)
- Passed 44 domain and contract tests, 22 Chromium journeys, both builds and release verification. [Test evidence](TEST_REPORT.md) · [CRM enquiries](screenshots/crm-1440.png) · [Mobile campaign register](screenshots/marketing-390.png)
- Coverage is 34 dashboard IDs with working routes and partial workflows. Unregistered leads, broader referral intake, feedback and campaign scheduling remain open. [Implementation status](FRONTEND_IMPLEMENTATION_STATUS.md)

## Hospital Support and Patient Transport, 27 November 2026

- Added D31 `/work/hospital-support` for housekeeping and structured sterile supply and dietary requests. A vacated bed enters the work queue on transfer or discharge. Marking it ready updates the Admissions bed board. [Workspace](../src/app/features/hospital-support.ts) · [Bed adapter](../src/app/mocks/inpatient.ts)
- Added D32 `/work/patient-transport` for admission-linked dispatch, pickup and handoff. Each unit serves one active trip. The original pickup must still be current when the unit reaches the patient. An active transit holds bed transfer and discharge until handoff. [Workspace](../src/app/features/patient-transport.ts) · [Transport adapter](../src/app/mocks/transport.ts)
- Added 6 OpenAPI operations and schema version 23. A Chromium upgrade preserved the existing biomedical work and let Support release a previously saved bed from Cleaning. Both new roles could sign in. [OpenAPI](openapi.yaml) · [Migration](../src/app/mocks/database.ts)
- Passed 42 domain and contract tests, 21 Chromium journeys and both builds. [Test evidence](TEST_REPORT.md) · [Mobile hospital support](screenshots/hospital-support-390.png) · [Transport dispatch](screenshots/transport-1440.png)
- Coverage is 32 dashboard IDs with partial routes and 4 open. Patient meal planning, sterile supply processing records, emergency transport and fleet management remain open. [Implementation status](FRONTEND_IMPLEMENTATION_STATUS.md)

## Workforce and Biomedical Engineering, 27 November 2026

- Added D29 `/work/workforce` for a searchable staff directory, dated shift roster and attendance. A current assignment is required to schedule or check in, and an overlap is rejected across branches without revealing the other roster. [Workspace](../src/app/features/workforce.ts) · [Contract tests](../src/app/mocks/rest.spec.ts)
- Added D30 `/work/biomedical` for an equipment register and versioned work orders. Linked imaging rooms become unavailable when maintenance opens. Radiology can cancel affected bookings and resumes scheduling and acquisition after release. [Workspace](../src/app/features/biomedical.ts) · [Radiology adapter](../src/app/mocks/radiology.ts)
- Added the typed API contracts and schema version 22. Verified in Chromium that the upgrade retained the supplier and lot records, enabled both new roles and populated linked equipment. [OpenAPI](openapi.yaml) · [Migration](../src/app/mocks/database.ts)
- Passed 40 domain and contract tests and 20 Chromium journeys. Both builds and the release verification passed. [Test report](TEST_REPORT.md)
- Coverage is 30 dashboard IDs with partial routes and 6 open. Credentialing, payroll, preventive service scheduling and linked room setup at newly provisioned sites remain open. [Implementation status](FRONTEND_IMPLEMENTATION_STATUS.md) · [Test evidence](TEST_REPORT.md) · [Mobile shift roster](screenshots/workforce-390.png) · [Biomedical work orders](screenshots/biomedical-1440.png)

## Inventory and Procurement, 27 November 2026

- Added D27 `/work/inventory` for medication lot balances, physical counts, requisitions, goods receipt and receipt history.
- Added D28 `/work/procurement` for separate requisition approval, supplier selection, purchase order issue and receiving status. An order can receive multiple batches or partial quantities. Each receipt and count updates the shared Pharmacy ledger.
- Updated supply and stock contracts, the scoped adapters and Angular workspaces, Pharmacy ledger display, schema version 21 and OpenAPI. Verified the V20 to V21 upgrade with preserved stock and Finance records and both new role memberships.
- Coverage is 28 dashboard IDs with partial routes and 8 open. Non-pharmacy stores, supplier onboarding and multi-line purchasing remain open. [Implementation status](FRONTEND_IMPLEMENTATION_STATUS.md) · [Test evidence](TEST_REPORT.md) · [Procurement](screenshots/procurement-1440.png) · [Receiving](screenshots/receiving-390.png)

## Finance and Insurance, 27 November 2026

- Added D25 `/work/finance` for facility posting-day totals, medication return decisions and collection close. Cashier and patient bills reflect the refund resolution. Hospital and network metrics use net collections.
- Added D26 `/work/insurance` for policy coverage, preauthorisation, preparation, submission and approved payer settlement. An open claim holds patient collection. A recorded payer payment leaves the remaining patient portion available for settlement.
- Updated access, typed contracts, finance and insurance adapters, cashier and portal views, schema version 20 and OpenAPI. Verified the V19 to V20 upgrade with preserved payment data and a medication return from the previous schema.
- Coverage is 26 dashboard IDs with partial routes and 10 open. Payer rules, appeals, remittances, full reconciliation and accounting exports remain open. [Implementation status](FRONTEND_IMPLEMENTATION_STATUS.md) · [Test evidence](TEST_REPORT.md) · [Finance](screenshots/finance-390.png) · [Insurance](screenshots/insurance-1440.png)

## Pharmacy receiving and returns, 27 November 2026

- Extended D22 with batch receipts, supplier returns, patient returns, and a stock movement ledger. The lot projection separates on-hand stock from quarantined units. Dispensing reads the same on-hand ledger.
- Connected D12 medication history and D24 invoice balances. A patient return applies the eligible unpaid credit to its original medicine invoice. Paid amounts requiring review remain visible. The original charge and settlement are preserved.
- Updated the pharmacy domain, stock and invoice adapters, typed API, Pharmacy, Revenue Cycle and patient views, and OpenAPI. Verified schema 18 to 19 against a legacy lot, dispense and invoice and recorded a new return from that dispense.
- Coverage remains 24 dashboard IDs with partial routes and 12 open. Quarantine disposition, linked procurement receipts, reconciliation, partial fills and payment review resolution remain open. [Implementation status](FRONTEND_IMPLEMENTATION_STATUS.md) · [Test evidence](TEST_REPORT.md) · [Stock ledger](screenshots/pharmacy-ledger-1440.png) · [Medication history](screenshots/patient-medications-390.png)

## Radiology and Blood Bank, 26 November 2026

- Added D21 `/work/radiology` for imaging orders, room scheduling, acquisition and report release. The assigned outpatient clinician can order a study and read its released summary. The patient portal shows its own released report.
- Added D23 `/work/blood-bank` for admission-linked component requests, inventory, recorded review, reservation and issue. An open request blocks discharge. Expired units cannot be reserved or issued. Releasing a reservation restores the unit’s stock state.
- Updated route and role configuration, the typed API, radiology and blood bank domain and mock adapters, consultation, ward and patient views, and OpenAPI. Verified the V17 to V18 upgrade with a preserved encounter, inpatient ledger and invoice and working diagnostic memberships.
- Coverage is 24 dashboard IDs with partial routes and 12 open. Imaging attachments, configurable equipment, report corrections, blood testing records and stock receiving and returns remain open. [Implementation status](FRONTEND_IMPLEMENTATION_STATUS.md) · [Test evidence](TEST_REPORT.md) · [Modality schedule](screenshots/radiology-schedule-1440.png) · [Imaging report](screenshots/imaging-report-390.png) · [Blood Bank review](screenshots/blood-bank-review-390.png)

## Discharge documentation and inpatient billing, 26 November 2026

- Extended D14 and D19 with a versioned discharge draft, physician sign-off, a release gate and a read-only summary. D12 can view and download its own released summaries. Admissions without an assigned care team retain their administrative discharge path.
- Added V17 bed history and frozen inpatient ledgers. Transfers preserve their ward rate. The cashier can review charges, issue one invoice per discharged stay and record a local settlement. Same-day transfers use the highest occupied ward rate. Legacy transfers record only verified coverage and require acknowledgement before invoicing. Already discharged legacy admissions keep their records without generated charges.
- Changed the discharge and bed-charge domain, ward and inpatient mock adapters, typed API, and the physician, Admissions, Revenue Cycle and patient screens. Added OpenAPI operations, expanded the contract and Chromium journeys, and checked the V16 to V17 migration with an occupied bed, a transfer event, a closed admission and a prior consultation invoice.
- Coverage is 22 dashboard IDs with partial routes and 14 open. Inpatient service orders as charge sources, deposits, tax rules, receipts and discharge amendments remain open. [Implementation status](FRONTEND_IMPLEMENTATION_STATUS.md) · [Test evidence](TEST_REPORT.md) · [Mobile discharge summary](screenshots/discharge-summary-390.png) · [Bed charge ledger](screenshots/inpatient-billing-1440.png)

## Emergency, ICU and Operation Theatre, 26 November 2026

- Added D16 `/work/emergency`, D17 `/work/critical-care` and D18 `/work/operation-theatre`. Emergency records clinician-assigned priorities and requests admission. ICU uses occupied critical-care beds for its census and persists reviews and step-down requests. Theatre supports room booking and readiness through recovery.
- Reused existing admission creation and bed allocation. Bed Management surfaces ICU step-down requests and resolves them when an admission leaves the critical-care ward. Open theatre cases block discharge until completed or cancelled.
- Updated the acute care contracts and adapter, shared workspace and Bed Management surfaces, schema version 16, role scopes and the OpenAPI contract. Verified the version 15 upgrade against an occupied bed and a persisted care team.
- Coverage is 22 dashboard IDs with partial routes and 14 open. Discharge documentation and inpatient charges remain in the current milestone. [Implementation status](FRONTEND_IMPLEMENTATION_STATUS.md) · [Test evidence](TEST_REPORT.md) · [Emergency](screenshots/emergency-390.png) · [ICU](screenshots/critical-care-1440.png) · [Theatre](screenshots/operation-theatre-1440.png)

## Inpatient physician and nursing workspaces, 26 November 2026

- Added D14 `/work/inpatient-physician` and D15 `/work/nursing-station` with assigned admissions, ward filters, care team context, rounds, orders, task transitions and observations.
- Added versioned care-team assignment in Bed Management. Physician orders and nurse tasks are linked. Completing a task records its observation in the same transaction. Discharge checks that linked tasks are closed. Facility inpatient controls govern route, navigation, data and writes in both workspaces.
- Updated the ward-care domain and adapter, Beds and ward-care components, schema version 15, the OpenAPI contract and cross-role verification. Existing user-created admissions retain their ward and admission state during upgrade. Named fixture assignments populate the sample worklists.
- Coverage is 19 dashboards with partial routes and 17 open. Emergency, ICU, theatre, discharge documentation and inpatient billing remain in the M4 checkpoint. [Implementation status](FRONTEND_IMPLEMENTATION_STATUS.md) · [Test evidence](TEST_REPORT.md) · [Physician workspace](screenshots/inpatient-physician-1440.png) · [Mobile nursing station](screenshots/nursing-station-390.png)

## Returning-patient scheduling and follow-up, 26 November 2026

- Added a prior-clinician suggestion derived from the selected patient’s latest verified, completed visit at the current facility. Added recent signed observations and a specialty filter within the assigned clinician’s consultation dialog.
- Restricted appointment, queue and dashboard responses to operational data. Only the assigned clinical worklist includes encounter records.
- Added follow-up requests linked to signed encounters. Reception and patients can book within the requested date window. Booking, rescheduling and cancellation use the existing appointment rules and retain the request and visit relationship. Cancellation reopens the request while the date window remains active.
- Updated `src/app/domain/continuity.ts`, the clinical, appointment and portal surfaces, the scope-checked mock adapter, schema version 14 and `docs/openapi.yaml`.
- This extends D10, D12 and D13. The next clinical workspace checkpoint covers D14 and D15. [Implementation status](FRONTEND_IMPLEMENTATION_STATUS.md) · [Test evidence](TEST_REPORT.md) · [Clinical history and follow-up](screenshots/consultation-continuity-desktop.png) · [Mobile follow-up](screenshots/follow-up-390.png)

## Appointment waitlist and clinician schedules, 26 November 2026

- Added Scheduling within D10. Reception can add and withdraw patient requests and convert an available time into an appointment. Authorized facility leads can block and release clinician time. Existing appointments prevent overlapping blocks.
- Added persisted waitlist entries and schedule exceptions in schema version 13. Staff booking, rescheduling, waitlist conversion and the patient portal use the same blocked-slot rules. Cross-tab changes update availability.
- Changed `src/app/features/scheduling.*`, staff booking and patient portal surfaces, `src/app/domain/scheduling.ts`, the scheduling adapters and `docs/openapi.yaml`. The contract and browser suites cover access boundaries, duplicate requests, concurrent conversion and reload persistence.
- Delivery still includes 17 of 36 dashboard IDs with partial coverage. Returning-clinician suggestions, follow-up, recurring schedules and the remaining dashboard work stay open. [Implementation status](FRONTEND_IMPLEMENTATION_STATUS.md) · [Test evidence](TEST_REPORT.md) · [Scheduling screenshot](screenshots/scheduling-1440.png)

## Interoperability and clinical governance, 26 November 2026

- Added connector administration, distinct recipient workspaces and the patient Record sharing tab. Matching codes are recipient-specific and single-use. A grant covers one published laboratory report version for a set duration. Pausing a connector or revoking a grant clears the recipient’s open preview.
- Added Medical Director and Quality & Compliance workspaces. A flagged report can be acknowledged or referred. A referral opens a de-identified, facility-scoped case with a recorded owner, status history and structured resolution.
- Changed the Angular routes and workspace access, `src/app/domain/interoperability.ts`, `src/app/domain/governance.ts`, the corresponding feature and mock adapters, and `docs/openapi.yaml`. Added contract scenarios in `src/app/mocks/rest.spec.ts` and Chromium journeys in `e2e/operations.spec.ts`.
- The implementation ledger records 17 dashboards with partial routes and 19 still open. [Implementation status](FRONTEND_IMPLEMENTATION_STATUS.md)
- [Run results](TEST_REPORT.md) · [Interoperability](screenshots/integrations-desktop.png) · [Patient record sharing](screenshots/record-sharing-390.png) · [Clinical governance](screenshots/clinical-governance-desktop.png) · [Quality register](screenshots/quality-register-desktop.png)

## Continuation, 26 November 2026

- Added distinct subscription, platform operations, healthcare network and pharmacy workspaces.
- Implemented facility activation and versioned per-facility roles with fresh authorization in commands. Added slot availability, appointment changes and queue recall, skip, requeue and transfer.
- Connected clinical prescription signing to pharmacy stock and separate patient invoices.
- See the [implementation status](FRONTEND_IMPLEMENTATION_STATUS.md) for remaining work and the [test report](TEST_REPORT.md) for verification.

## 26 November 2026

- Created the standalone Angular frontend from the latest attached brief. The project has a new `AGENTS.md` and its own Git history.
- Implemented local identity and scope boundaries, Angular HttpClient interception, Dexie persistence and typed workflow events.
- Added organization and facility provisioning, versioned inpatient entitlements, executive overview, patient registry, appointments, queue and signage, clinician worklist, bed management, laboratory, cashier and patient portal.
- Added the responsive design system, local variable font, reduced-motion behavior and an evaluation-only asset service worker.
- Reconciled the 36 dashboard IDs, documented the routes and published the current API contract.
- The [test report](TEST_REPORT.md) contains commands and results. The [implementation status](FRONTEND_IMPLEMENTATION_STATUS.md) identifies the next work and major gaps.

## 11 December 2026: doctor workspace

- `/work/clinical` now shows the next patient (call, begin, continue) and a "Needs you" list of ready results, unsigned visits and draft prescriptions. Results stay listed for three days because there is no read marker yet.
- The consultation is one screen: the day's patients, the visit, and the patient's record. Phones switch between "Consultation" and "Patient". "Sign and call next" signs and calls the next waiting token.
- New mock endpoints: `GET /clinical/day`, `GET /clinical/glance`, `POST /clinical/call` (`docs/openapi.yaml`).
- Checks: 84 unit tests passed; full browser run 50 passed and 1 failed (patient health history contrast measured during a fade-in; passed when rerun alone); new `e2e/doctor-day.spec.ts` passed.
- Not built: note autosave, favourite orders, repeat last prescription, triage vitals and reason for visit. Not checked on a physical iPhone.

## 11 December 2026: clinic day detail

- Five synthetic patients wait for the demo clinician with a reason for visit, symptoms, desk vitals, allergies, conditions, reported medicines and earlier visits (`mocks/clinic-seed.ts`, Dexie version 41). A browser profile seeded on an earlier day needs its demo data cleared to see them.
- Day view: next-patient card, expandable waiting room, "Needs you". Consultation: today's intake, section jumps, quick phrases, a first note filled from the intake, trends and past visits. Next patient now sits above the daily counts.
- High and Low markers use demo adult ranges and are not clinical advice.
- Checks: lint clean, 84 unit tests, 51 of 52 browser tests; the one failure (analytics empty period, caused by seeded history dates) passed after moving those dates. axe WCAG 2.2 AA on day, visit, note and patient views at 390, 820 and 1440: no violations.

## 11 December 2026: doctor app menu

- Clinicians now have Today, Patients, Schedule, Inbox and Me. See [DOCTOR_APP.md](DOCTOR_APP.md). The drafting screen left the menu; its route is unchanged.
- New mock endpoints: `clinical/patients`, `clinical/schedule`, `clinical/inbox`, `clinical/results/review` (Dexie version 42 stores reviews). Seeded follow-ups and coming-week bookings.
- Checks: lint clean, 84 unit tests. Full browser run 51 of 53; a missing table in the review transaction and a seeded booking that blocked the clinician-leave test were fixed, and those tests passed on rerun with the doctor tests. axe on the new screens at 320, 390, 820 and 1440: no violations.
- `node_modules` was found partly written (Angular CLI chunks missing) and was restored with `npm ci`; the lockfile is unchanged.

## 11 December 2026: fifteen days either side

- `mocks/clinic-history.ts` adds reason, vitals, notes, medicines and earlier visits for the demo clinician's last 15 days, two draft prescriptions to sign, and bookings for the next 15 days (Sundays off). Dexie version 43.
- Schedule shows 31 days and opens a visit with its note and the patient's record. Patients shows the next or last visit.
- Checks: lint clean, 84 unit tests, 52 of 53 browser tests; the one sideways-scroll failure on Schedule was fixed and passed on rerun.

## 11 December 2026: end-to-end milestones

- Front desk (`/work/front-desk`), triage (`/work/triage`, account `opdnurse`), referrals and addenda, report amendment, inpatient medicine chart, bill statement with discounts and advances. Dexie versions 44 to 46.
- Checks: lint clean, production build (existing budget warnings), 84 unit tests, 58 of 58 browser tests with two workers.
- Remaining gaps are listed in `GAP_ASSESSMENT.md`.

## 11 December 2026: remaining gaps, second pass

- Clinician patient record: family history, immunizations and a filterable timeline. Front desk: missed-appointment follow-up. Finance: advances counted in daily collections. Dexie versions 47 and 48.
- Checks: lint clean, 84 unit tests, 60 of 60 browser tests.
- Open: configurable tax, consent for several records or a category, external import, remaining inpatient charge sources, physical-device and screen reader checks.

## 11 December 2026: consent, outside records and inpatient charges

- One consent can cover several records. An upload can name the outside provider and is marked not verified. Billing can add tariff services to a discharged admission before invoicing.
- Open: tax rules, category-wide consent, automatic charging from inpatient orders, physical-device and screen reader checks.

## 11 December 2026: type-wide consent, ward dose charges and layout fixes

- A consent can include all other records of the shared type, up to ten. Discharge adds one bill line per medicine for the doses recorded as given. Front desk age no longer wraps on its own on phones, and a steady vital trend draws mid-chart.
- Checked front desk, patient record and inpatient accounts at 390 and 1440 for sideways overflow: none.

## 11 December 2026: payment method and network comparison

- Counter settlements record Cash, Card or UPI, and daily collections total each. Network performance compares with the same day a week earlier and exports CSV. Updated stale entries in the implementation status.

## 11 December 2026: ward vital signs

- Nursing observations take optional temperature, pulse, blood pressure, oxygen saturation and breathing rate, checked for plausible ranges. Readings outside the usual adult range are marked on the chart. Not done: a shift roster on the nursing station.

## 11 December 2026: bed turnaround and invoice search

- Hospital support shows average bed turnaround for the last 30 days and who started each task. The invoice list has a name or ID search, a status filter and paging.

## 11 December 2026: corrective actions on quality cases

- The coordinator who owns a quality case adds corrective actions with due dates and marks them done. Overdue actions are marked, and a case cannot be resolved while an action is open.

## 12 December 2026: recurring shifts and emergency readings

- A roster shift can repeat for up to 14 days, and the whole repeat is refused if any day overlaps an existing shift. Emergency assessments take optional bedside readings, kept as a dated list and flagged when outside the usual range.
- Fixed a bug found by the full run: a success banner that replaced one still on screen stayed hidden, because its fade had already finished. Banners now replay their animation when the text changes.

## 12 December 2026: stock count approvals

- A stock count that changes the ledger by more than 5 units is held as a request. The stores officer who counted cannot approve it. A second stores user (new demo account `storeshead`) approves or rejects it on the new "Count approvals" view. Approving writes the count adjustment to the ledger, and rejecting leaves the ledger unchanged. Approval is refused if stock moved after the count was taken.

## 12 December 2026: planned transport trips

- A transport request can carry a planned date and time (IST, up to 7 days ahead, quarter-hour slots). Both are needed or neither. The dispatch queue sorts by planned time, shows "Planned for", and notes when the planned time has passed on a request still waiting.

## 12 December 2026: CRM callers who are not registered

- A CRM coordinator can capture an enquiry from a caller with a name and a 10-digit mobile number, without a patient record. The enquiry can be assigned and contacted like any other, but it cannot be booked until a coordinator links a registered patient, which also checks for a duplicate open enquiry for that specialty.

## 12 December 2026: bill and payment notifications

- Patients now get a "New bill available" update when an invoice is issued and a "Payment received" update when a payment is recorded. Both link to Bills and can be switched off with a new "Bills and payments" preference. Older saved preferences count as on.

## 12 December 2026: preventive service schedule for equipment

- Biomedical staff can set a service interval (90, 180 or 365 days) and the last service day for an available asset. The register shows when service is due, marks it due soon (within 30 days) or overdue, and counts due or overdue equipment. Releasing a preventive service work order resets the last service day.
- Open issue: two older browser tests ("takes the doctor from a waiting patient to a signed visit on one screen" and "filters scoped analytics and downloads an aggregate report") passed earlier on 12 December 2026 and failed from about 05:50 IST, on the committed code as well as on this batch. They look time-of-day dependent and are not caused by this change. Not yet diagnosed.
- Update: the two browser tests noted above (doctor day and scoped analytics) pass again at 09:45 IST on the same code, so the earlier failures were tied to the time of day the suite ran (around 05:00 to 06:00 IST), not to the code. The cause is not yet known; a time-of-day dependency in the demo data or the application clock is the likely place to look.

## 12 December 2026: reopening a closed collection day

- Finance can reopen a closed collection day within 7 days by giving a reason of 10 to 200 characters. The day unlocks for corrections, the earlier close (counted amount, who and when) stays in a visible "Reopened before" history, and the day is reconciled and closed again as before.

## 12 December 2026: premium phone polish (concept C)

- Today's plan on the patient Summary now draws concentric gradient rings for medicines taken, visit check-in and an open bill, with the same figures kept as text beside them (new `PlanRings`).
- The patient dock highlight now glides between destinations with a spring instead of each tab painting its own.
- The full health trend chart can be scrubbed by finger or pointer, showing the nearest reading and its date.
- The installed app (home-screen launch only, once per session) shows a short launch screen. Browser tabs are unaffected.
- Design concepts A, B and C were shared as mock-ups first; only parts that fit the existing iOS-style shell were built. Not built yet: a live-activity pill and dark ambient glow. Not checked: a physical iPhone and the installed launch screen.
