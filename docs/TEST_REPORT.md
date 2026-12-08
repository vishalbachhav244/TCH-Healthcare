# Test report

## Preview styling and Summary, 8 December 2026

| Check | Evidence |
| --- | --- |
| Sign-in | The in-app preview recovered its form layout at 319 px. Chromium checked layout, reflow and the submit control at 320, 390, 760, 768 and 1440 px. |
| Patient Summary | At 390 × 844 px, the latest report and bill fit above the bottom navigation. The report opens with keyboard input and returns focus on Escape. Health trends remains available below the booking action. |
| Patient and staff layout | The light and dark portal checks passed with the selected axe rules. All 36 role dashboards passed their scoped route and reflow checks. |
| Regression and release | 15 Chromium journeys and 4 focused unit tests passed. ESLint, test TypeScript, all three builds, install assets and offline reload checks passed. |

[Mobile sign-in](screenshots/restored-sign-in-390.png) · [Mobile Summary](screenshots/restored-summary-390.png)

## Doctor and Reception dashboards, 7 December 2026

| Check | Evidence |
| --- | --- |
| Staff workflow | Chromium verified that keyboard selection filters the appointment worklist, the selected status survives reload, check-in and call update the queue counts, the assigned doctor can open and filter the patient’s trends, and Reception is denied the doctor’s route. |
| Existing workflows | Three focused Chromium journeys passed, including the staff workflow above, the signed follow-up handoff, and the patient-to-Reception QR check-in. |
| Layout and accessibility | The staff workflow checked page reflow at 390, 768, 1024 and 1440 px. The selected WCAG axe rules reported zero violations on the 390 px Reception queue and open consultation. |
| Static and release checks | ESLint, test TypeScript, Angular release and evaluation builds, and PWA release verification passed. The OpenAPI document contains 223 unique operation IDs. The existing portal stylesheet and QR dependency warnings remain. |

Toolchain stays pinned to Angular and CDK 22.3.2, CLI and build 22.3.0, Node 24.22.3, TypeScript 6.0.3 and RxJS 7.8.2. [Angular compatibility](https://angular.dev/reference/versions)

## Patient health trends, 7 December 2026

| Check | Evidence |
| --- | --- |
| Chromium patient regression | Nine journeys passed for the trends flow, scope, reflow, accessibility and existing patient care, records, document and payment workflows. The trends flow verified 390, 768, 1024 and 1440 px, range and metric selection after reload, keyboard focus and the selected WCAG axe rules in both themes. |
| IndexedDB migration test | The Dexie 39-to-40 migration populated 87 dated readings for the fictional patient. Reopening the test database preserved the seeded history and the existing patient profile. |
| Evaluation contract | Tests exercise the date window, paired blood pressure, patient and tenant isolation, staff denial and a deactivated facility. |
| PWA release check | The hosted evaluation build and release verification passed. The install assets and offline recovery checks passed. The existing portal stylesheet and QR dependency warnings remain. |

[Mobile Summary](screenshots/health-trends-summary-390.png) · [Glucose in light mode](screenshots/glucose-trends-390.png) · [Blood pressure in dark mode](screenshots/blood-pressure-trends-dark-390.png)

## Benchmarked patient portal implementation, 7 December 2026

| Check | Result |
| --- | --- |
| Unit and contract tests | 77 passed with two Vitest workers. After changing the check-in route to use the confirmed appointment, all eight focused queue and care contract tests passed. |
| Chromium patient regression | Thirteen focused journeys passed across two runs, covering bookings, queue access, invalid codes, QR check-in, capability withdrawal, records, payments, account recovery, family consent and notification preferences. A separate Chromium smoke check entered a scheduled pass manually and verified the token after reload. The responsive checks include 390, 768, 1024 and 1440 px. All 15 patient views passed the selected axe rules in both appearances. |
| Static verification | ESLint and Prettier passed. The evaluation build passed with the existing QR CommonJS warnings and a 7.77 kB portal stylesheet warning. |
| Design comparison | Compared screenshots captured at 390 × 844 with the selected three-panel board. [Visual QA](../design-qa.md) |

The broad Chromium run was interrupted after the parallel run encountered timeouts, a reload during the audit, and one appointment selector that needed updating for the new layout. The focused reruns confirmed the revised appointment journey and recovered the account, family and notification cases. Physical iPhone Safari and VoiceOver remain unverified.

## Synthetic profiles and report exports, 7 December 2026

| Check | Result |
| --- | --- |
| Unit and contract tests | 74 cases passed across the full and focused runs. The queue test now runs with a fixed clock, and the radiology contract checks publication against the earlier reports in the patient's record. |
| Chromium regression | 47 journeys passed across the full run and five serial reruns. Covered keyboard focus after registry and report dialogs, dashboard scope, medication and invoice changes, booking, documents, and report exports. |
| Dashboard and PWA reflow | All 36 role dashboards opened under their assigned accounts at 390, 768, 1024 and 1440 px. All 14 patient views passed reflow and selected axe rules in light and dark appearance. |
| Synthetic profile and care data | Verified 2,500 seeded profiles, unique reserved-domain emails, linked encounters, structured results, prescription directions, posted invoice and receipt, and a booked review. A different patient and staff outside the requested tenant could not read the records. |
| Browser profile upgrade | Started with a new browser profile on the public version 38 build, made a sample booking and loaded the version 39 candidate on the same origin. The existing session and booking remained usable, and the new profile and report appeared. |
| Report exports | Chromium downloaded the released lipid panel and abdominal ultrasound. Both files opened in Poppler. Visual inspection verified patient and report identifiers, facility, dates and reviewer, plus the laboratory table and imaging sections. |
| Standalone and offline PWA | Release verification checked the app manifest, install icons and cache, offline reload of a visited Records view, and resume after reconnect. |

Physical iPhone installation and Safari acceptance remain unverified.

## Product audit and dashboard redesign, 7 December 2026

| Check | Result |
| --- | --- |
| Full Chromium regression | 46 passed with `--fully-parallel --workers=3`, including outpatient chart persistence, partial dispensing and return, inpatient and consent handoffs, and the patient booking, notifications, files and payment flows. |
| Static checks | ESLint, Prettier and application and test TypeScript checks passed. |
| Dashboard entry points | Opened all 36 role dashboards using their assigned accounts and checked reflow at 390, 768, 1024 and 1440 px. |
| Responsive and accessibility audit | 60 route and view checks, including the 36 dashboards, 13 patient views and 11 access and utility screens. Across 73 appearance checks there were 438 viewport checks at 375, 390, 430, 768, 1024 and 1440 px. No horizontal page overflow or violations in the selected WCAG 2.0, 2.1 and 2.2 axe rules were observed. |
| Unit and contract tests | All 73 cases passed across the full regression and a focused rerun of `core-care.spec.ts`. The rerun covered the corrected fixture payload and longer test timeout. |
| OpenAPI | 217 operations with unique IDs. The contract suite verified internal references. |
| Browser profile upgrade | Chromium opened a profile created by the public version 37 app, upgraded it to version 38 and returned medication against the original legacy dispensing. |
| Release builds | Inactive production, loopback evaluation and hosted evaluation all built successfully. The 6.58 kB portal component stylesheet exceeds its 4 kB warning budget. QR dependencies still emit CommonJS warnings. |
| PWA installation and offline recovery | Chromium verified the standalone manifest, install icons, service worker control, offline reload of a visited Records view, and the return online. The worker cache contains shell assets and no API responses. |
| WebKit | The Windows Playwright WebKit environment timed out during a native IndexedDB write probe and stayed on evaluation sign-in. Physical iPhone installation and Safari acceptance remain unverified. |

The [delivery register](CORE_CARE_DELIVERY.md) maps the eight acceptance journeys to their evidence, links [current screenshots](CORE_CARE_DELIVERY.md#browser-screenshots) and lists the open frontend features. The [screen inventory](SCREEN_INVENTORY.md) identifies the implemented routes and in-route surfaces. The separately referenced canonical catalogues were unavailable for row-by-row reconciliation.

## Patient portal redesign, 7 December 2026

| Check | Result |
| --- | --- |
| ESLint, Prettier and spec TypeScript | Passed. |
| Unit and contract tests | 72 passed across 10 files with `--maxWorkers=1 --testTimeout=60000`. The retired wellness endpoints reject access and preserve existing synthetic browser records. |
| Full Chromium regression | 45 passed with `--fully-parallel --workers=3`, including all 36 role dashboards and the patient booking, check-in, document, notifications and payment journeys. |
| OpenAPI | 214 unique operation IDs and 1,789 resolved internal references. |
| Responsive layout | Chromium verified all 13 patient views at 390, 768, 1024 and 1440 px in light and dark appearance. |
| Accessibility | All 13 patient views passed the selected WCAG 2.0 A and AA and WCAG 2.1 AA axe rules at 390 px in both appearances. A separate journey verified keyboard focus after dock navigation and dialog dismissal, browser history and the offline notice. |
| Production, evaluation and hosted evaluation builds | Passed on Node 24.22.3. The portal component stylesheet was 5.46 kB against its 4 kB warning budget. The QR dependencies still emit CommonJS warnings. |
| Release boundary | Passed for inactive production, loopback-only evaluation and hosted synthetic sign-in. |

[Patient screenshots](CORE_CARE_DELIVERY.md#browser-screenshots)

## Core care and patient PWA, 6 December 2026

| Check | Result |
| --- | --- |
| ESLint, Prettier and spec TypeScript | Passed. |
| Domain and contract tests | 72 passed across 10 files with Node 24.22.3. The successful serial run used `--maxWorkers=1 --testTimeout=60000` after shorter concurrent runs timed out. |
| OpenAPI | 216 operations with unique IDs and resolved internal references. |
| Production, evaluation and hosted evaluation builds | Passed. Initial assets were about 398–401 kB raw and 102–103 kB estimated transfer. The existing QR libraries emit CommonJS warnings. The portal component stylesheet is 667 bytes over the 4 kB warning budget. |
| Release boundary | Passed for inactive production, loopback-only evaluation and authorized hosted sign-in. |
| Evaluation PWA cache | Chromium verified standalone manifest icons, worker control, offline reload after an online visit under worker control, and recovery. The cache contained the application shell and had no API entries. A route first loaded before worker control still needs an online visit to populate its lazy chunks. |
| Full Chromium regression | 43 passed in a clean run with `--fully-parallel --workers=2`, including all 36 role dashboards. |
| Focused Chromium journeys | Patient wellness and navigation, patient-to-reception QR check-in, inpatient discharge and billing, and patient invoice and simulation outcomes passed. |
| Responsive and axe checks | Patient reflow at 375, 390, 430, 768, 1024 and 1440 px. Summary and Activity passed the selected axe tags in Chromium, with separate dark appearance coverage for Activity. |

The [delivery register](CORE_CARE_DELIVERY.md) links patient and staff screenshots and maps the requested scenarios to their evidence and open variants.

## November baseline

Verification ran locally on 28 November 2026 with Node 24.22.3 and Chromium. The browser suite used separate contexts and the full fixture profile.

| Check | Result |
| --- | --- |
| `npm run lint` | Passed |
| `npm run format:check` | Passed |
| Spec TypeScript check | `tsc --noEmit -p tsconfig.spec.json` passed. |
| `npm test -- --testTimeout 45000` | All 68 contract and domain tests passed across 9 files. The new contracts covered recovery code replacement and replay, session revocation, assignment and facility denial, and signed history release and withdrawal. |
| `npm run e2e -- --fully-parallel --workers=2` | All 41 Chromium checks passed, including recovery, live session revocation and signed health history. |
| `npm run build` | Passed. Initial assets approximately 390 kB raw and 100 kB estimated transfer. |
| `npm run build:evaluation` | Passed. Initial assets approximately 393 kB raw and 101 kB estimated transfer. |
| `npm run build:hosted-evaluation` | Passed. Initial assets approximately 393 kB raw and 101 kB estimated transfer. The builds retain existing CommonJS warnings from the QR dependencies. |
| `npm run verify:release` | Passed. The default build blocks evaluation routes and excludes local credentials, sample invitations and persistence. The evaluation build rejects non-loopback access, including enrollment, recovery, account settings, the directory and the kiosk. The hosted fixture account opened its read-only profile. |
| `npm audit` | Zero reported advisories in the baseline run. This continuation introduced no dependency changes. |
| Browser-local migration | Verified 33 to 35 in Chromium. A legacy session restored and was revoked after changing the password. An existing signed encounter supplied the sample allergy. Earlier checks preserved a notification receipt, an appointment event, a family grant and invitation claims in versions 29 through 33. |
| Persisted consent compatibility | Opened a saved laboratory grant and a saved patient document grant from a version 29 Chromium database. Its schema version stayed at 29. |
| Sample PDF | Poppler `pdfinfo` parsed one US Letter page from the generated PDF 1.4 sample. |
| OpenAPI | 208 operations, unique IDs and checked internal references. |
| Dashboard route coverage | All 36 primary routes loaded under their assigned roles and fit 390, 768, 1024 and 1440 px in the full regression run. |
| Scheduling at 390 px | Loopback Chromium with a synthetic waitlist request passed reflow and selected WCAG axe checks. |

## Completion audit rerun

On 28 November 2026, the completion audit reran the existing suites against the enterprise app using Node 24.22.3. All 68 domain and contract checks passed across nine files. All 41 Playwright checks passed in Chromium with two workers. The suite opened all 36 primary dashboard screens and checked reflow at 390, 768, 1024 and 1440 pixels. The lab browser coverage exercised specimen collection and the patient Reports view in separate actions. Authorization and publication were exercised by a contract test using a seeded order. The [dashboard audit](DASHBOARD_REGISTRY.md#dashboard-completion-audit) and [workflow audit](WORKFLOW_SPECIFICATIONS.md#connected-workflow-completion-audit) list the pending acceptance cases.

## Browser journeys

- Register an invited patient, change their password, reject the previous password, and use a saved recovery code to reset it. Verify sign-out in the other tab and sign in with the recovered password. [Mobile account settings](screenshots/account-settings-390.png) · [Mobile account recovery](screenshots/account-recovery-390.png)

- Draft a condition and a past procedure in the assigned visit. Withdraw the procedure and verify the patient cannot see the remaining draft. Sign the visit and verify the condition appears live and survives reload. [Mobile health history](screenshots/health-history-390.png)

- Review an intake batch containing a PDF, a TXT and an invalid file. Reject the initial batch, remove the invalid selection by keyboard, submit the remaining files together and verify both after reload. [Mobile document batch](screenshots/document-batch-390.png)

- Open a seeded outstanding bill, confirm a demo payment and verify the Finance payment count changes in another tab. Reload My care and download the persisted receipt. [Mobile demo receipt](screenshots/portal-payment-390.png)

- Hide an appointment category and verify the inbox updates in two tabs. Reject a stale preference save, reload the latest options, and verify that enabling appointments restores the prior read status. Check persistence after reload, keyboard focus, responsive layout and mobile axe rules. [Mobile notification preferences](screenshots/notification-preferences-390.png)

- Open an empty patient inbox, book two appointments in another tab and verify both updates appear live. Verify a second patient still has an empty inbox. Acknowledge one update by keyboard and the other with the bulk action, then confirm both read states after reload. Check mobile reflow, axe rules and focus when opening Appointments. [Mobile notifications](screenshots/notifications-390.png)

- Register a caregiver, generate a matching code, link an Adult child relationship and wait for the patient’s separate appointment grant. Verify documents stay unavailable and access survives reload. Check keyboard focus, reflow and mobile axe rules. [Mobile linked family profile](screenshots/family-link-390.png)

- Issue and copy a facility enrollment invitation. Revoke it, reject its registration attempt and claim a second invitation through the public form. Verify that the staff register updates across tabs, retains history after reload and fits the action column at 390 px. [Mobile invitation history](screenshots/patient-invitations-390.png)

- Publish an imaging report and release a signed discharge summary through their existing clinical workflows. Grant each exact version to a matched recipient, verify the shared content and revoke access with each preview open. Verify both previews clear without a reload.

- Select a visit at Sunrise Clinic and open enrollment with the facility prefilled. Reject a password mismatch and a facility mismatch. Claim an invitation, return to the selected time and book. Reload the appointment, deny the staff route, reject a repeated invitation and sign in with the new account.
- Deny camera permission and verify the manual field remains available. Use a simulated live video feed to scan an appointment pass and verify the camera releases on cancel, detection and reception dialog close. Confirm the kiosk check-in and verify focus restoration.

- Find a published clinician by city, facility and specialty. Open appointment selection with Enter and verify focus restoration with Escape. Choose an available time, carry it through patient sign-in and confirm it. Reload My care and verify the visit persists.
- Open a kiosk at an enabled facility, reject an invalid image, decode a QR pass and issue one token. Verify reception sees the arrival and a duplicate submission is rejected. Advance the kiosk clock to clear the receipt and revoke kiosk access in an open tab.

- Use Enter to open a family grant and Escape to restore focus. Share documents first and verify the caregiver cannot book. Reload, download the exact PDF, enable appointments, book a visit and issue a family pass. Revoke while the document preview is open, verify it closes and restores focus to the heading, and verify reception rejects the pass.

- Reject a non-catalogue document, upload the downloaded synthetic PDF and verify its exact bytes after portal reload. Grant the document version to a matched recipient, preview it, then withdraw the upload and clear the recipient’s live preview.
- Switch Analytics from a 7- to 14-day window and download the aggregate CSV. Verify its schema and row count, open the specialty report, check the historical empty state and switch to the authorized North facility.
- Enable draft generation as supervisor, generate one draft as the assigned clinician and verify the quota. Reload and inspect source context, save an administrative format edit and pause generation. Approve the pending draft and check the supervisor receives its outcome without the source observation.
- Capture a referral enquiry, assign an agent and keep the work hidden before assignment. Record a missed contact and then a successful one, reload and book a live slot. Verify conversion in Marketing. Draft an Email campaign at zero opt-ins, allow and withdraw permission in the portal, reject the withdrawn audience and run after the patient opts in again. Verify the result after reload and withdraw the facility engagement entitlement.
- Find an active staff member, schedule a shift and reject an overlap. Record check-in, reload, check out and verify the shift is scoped to its facility. Deny this account’s direct navigation to Biomedical Engineering.
- Request stock as Stores. Approve it as Procurement and issue a purchase order to an eligible supplier. Reject over-receiving, then record two partial receipts, reload receipt history and post a physical stock count. Verify the purchase order status and Pharmacy ledger after each handoff.
- Place an imaging order in consultation. Check reserved room times, cancel a second order and filter the modality schedule. Open a Biomedical work order and verify Radiology blocks acquisition live. Reload the equipment register, record the check and release the equipment. Complete acquisition and report review, then verify the released report after patient reload.
- Submit a component request from the assigned ward, verify the discharge gate and exclude an expired unit from selection. Require the review confirmation, reserve and issue a unit after reload, then verify ward status and stock.
- Record an unassessed emergency arrival, assign priority explicitly and request admission. Allocate ICU, record and reload a review, request step-down and transfer to a regular ward. Schedule theatre, reject an overlap and block discharge until the case is complete. Reload the case and a different theatre date, then discharge and verify the emergency disposition closes.
- Admit a patient and assign a physician and nurse. Record a round and complete a linked nursing task. Reject unsigned discharge, transfer to critical care, draft and sign the summary, and confirm that it is withheld until discharge. Download the released summary and issue a bed ledger invoice. Record settlement and verify the paid balance in the patient portal.
- Suggest a returning patient’s previous clinician in intake. Check in using the patient’s pass, filter signed visits by specialty and sign a consultation. Release an attendance note and open it in the patient’s portal. Request follow-up, book within the window, cancel at reception and rebook after the request reopens.
- Add a patient to a clinician’s waitlist. From an executive tab, block the day and verify both reception and the patient portal lose the available times. Release the block, book an open time from the waitlist, and confirm the appointment persists after reload. Reject an overlapping block and patient access to the staff route.
- Match a recipient with a patient-issued code, grant one report version, preview it, pause and resume the connector, then revoke access. Check that access disappears on the recipient’s open screen and the patient’s decision survives reload.
- Refer a flagged laboratory result using the keyboard, claim the redacted case, require a resolution and close it. Verify that status updates in the original worklist, the case history survives reload, and the Medical Director cannot open the quality register. Create and filter a facility case.
- Create an organization and a facility, stage a staff role, activate the facility and revoke the scoped role in an open staff tab. Withdraw the inpatient capability from the open bed, physician, nursing, theatre, cashier, Blood Bank, Hospital Support and Patient Transport views. Verify Biomedical can then register an asset in Outpatient.
- Compare hospital facilities, time ranges and metrics. Export the patient-flow CSV and persist an alert acknowledgement. Check responsive layout, keyboard navigation and axe rules.
- Confirm that a clinic omits bed occupancy and rejects direct access to a disabled bed route.
- Review a subscription, reject an incompatible downgrade and drill into authorized network departments.
- Open, investigate, resolve and reload a platform incident.
- Register a patient, reschedule the visit and decode the replacement pass. Check in, reject replay, call the token on a separate display tab, recall, skip, requeue and transfer it. Finish the consultation and issue an invoice. Record coverage and claim stages, reject authorisation above the requested amount, post the approved share and record the patient remainder.
- Dispense a signed prescription from an unexpired lot, check the stock reduction and confirm the resulting cashier charge.
- Receive a batch, return units to the supplier and dispense from the received stock. Reject excess patient return quantity, credit an unpaid return, and settle the adjusted charge. Process a later return through Finance, verify refund status in the cashier and patient portal, reject a mismatched count and reload the reconciled day.
- Request admission and allocate a bed. Dispatch an available ambulance, record pickup and reload the in-transit trip. Verify discharge is blocked until handoff, complete handoff and verify unit availability. Discharge the admission, then start and complete housekeeping and verify the bed returns to the available list.
- Queue a sterile set request and a dietary request. Cancel the dietary request, begin work on the sterile set request and reload. Filter by service, complete the request, verify both history records and deny direct transport access to the Support coordinator.
- Collect a specimen as a technician and open a patient-owned appointment pass and records tabs on mobile. Check mobile axe rules and reflow.

## Known verification limits

Angular reports CommonJS optimisation warnings for the lazy QR encoder and reader dependencies. Cross-browser validation, manual assistive technology review, full API payload validation, accessibility checks on every route, and the outstanding dashboard workflows remain open.

See [accessibility report](ACCESSIBILITY_REPORT.md) and [implementation status](FRONTEND_IMPLEMENTATION_STATUS.md).

[Desktop overview](screenshots/overview-1440.png) · [Mobile overview](screenshots/overview-390.png) · [Patient home](screenshots/patient-390.png) · [Platform administration](screenshots/platform-desktop.png)

[Subscriptions](screenshots/subscriptions-desktop.png) · [Network performance](screenshots/network-desktop.png) · [Platform operations](screenshots/platform-operations-desktop.png) · [Pharmacy](screenshots/pharmacy-desktop.png)

[Integrations](screenshots/integrations-desktop.png) · [Patient record sharing](screenshots/record-sharing-390.png) · [Clinical governance](screenshots/clinical-governance-desktop.png) · [Quality & Compliance](screenshots/quality-register-desktop.png)

[Desktop scheduling](screenshots/scheduling-1440.png) · [Mobile scheduling](screenshots/scheduling-390.png)

[Consultation continuity](screenshots/consultation-continuity-desktop.png) · [Mobile follow-up](screenshots/follow-up-390.png)

[Inpatient physician](screenshots/inpatient-physician-1440.png) · [Mobile nursing station](screenshots/nursing-station-390.png)

[Mobile emergency](screenshots/emergency-390.png) · [Critical care](screenshots/critical-care-1440.png) · [Operation Theatre](screenshots/operation-theatre-1440.png)

[Mobile discharge summary](screenshots/discharge-summary-390.png) · [Bed charge ledger](screenshots/inpatient-billing-1440.png)

[Modality schedule](screenshots/radiology-schedule-1440.png) · [Mobile imaging report](screenshots/imaging-report-390.png) · [Mobile Blood Bank review](screenshots/blood-bank-review-390.png)

[Pharmacy stock ledger](screenshots/pharmacy-ledger-1440.png) · [Mobile patient medication history](screenshots/patient-medications-390.png)

[Insurance settlement](screenshots/insurance-1440.png) · [Mobile finance reconciliation](screenshots/finance-390.png)

[Purchase order register](screenshots/procurement-1440.png) · [Mobile receiving history](screenshots/receiving-390.png)

[Mobile shift roster](screenshots/workforce-390.png) · [Biomedical work orders](screenshots/biomedical-1440.png)

[Mobile hospital support](screenshots/hospital-support-390.png) · [Transport dispatch](screenshots/transport-1440.png)

[CRM enquiries](screenshots/crm-1440.png) · [Mobile campaign register](screenshots/marketing-390.png)

[Analytics report](screenshots/analytics-1440.png) · [Mobile automation activity](screenshots/automation-390.png)

[Mobile patient document](screenshots/patient-document-390.png) · [Desktop shared document](screenshots/shared-document-1440.png)

[Desktop family profiles](screenshots/family-profiles-1440.png) · [Mobile family pass](screenshots/family-pass-390.png)

[Find care](screenshots/find-care-1440.png) · [Mobile kiosk receipt](screenshots/kiosk-token-390.png)

[Mobile patient enrollment](screenshots/patient-registration-390.png) · [Mobile camera with simulated frame](screenshots/kiosk-camera-390.png)

[Shared imaging report](screenshots/shared-imaging-1440.png) · [Shared discharge summary](screenshots/shared-discharge-390.png)
