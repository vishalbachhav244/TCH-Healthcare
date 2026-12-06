# Core care and patient PWA

The enterprise application in this repository is the implementation target. The earlier application in the parent directory is a separate project.

## Routes and shared records

| Route | Changes |
| --- | --- |
| `/work/portal` | The Summary, Health, Care, Activity and Sharing navigation uses the existing patient route and URL query state. The context menu contains account settings and installation guidance. |
| `/work/portal?view=visits` | Patient booking, rescheduling, cancellation, same-day check-in, queue position and active stays read and update the existing appointment, queue and admission records. Reception handles walk-in verification. |
| `/work/portal?view=health` | Health category browsing opens measurement history, the published timeline, reports, health history, signed prescriptions and documents. |
| `/work/portal?view=activity` | Steps, walking distance and activity minutes appear with manual measurements, daily goals and time filters. |
| `/work/portal?view=sharing` | Existing record requests, limited grants and revocation remain available with links to family access and contact preferences. |
| `/work/portal?view=billing` | Itemized invoice display and text export. Success posts to the shared ledger. Pending and failed simulations are separately recorded and preserve the balance. |
| `/work/clinical` | The existing consultation panel includes the patient timeline. It opens under the assigned encounter with date, category, clinician and department filters. |
| `/kiosk/:facility` | The appointment-pass flow remains available alongside a facility QR that the signed-in patient can scan from the portal. |
| `/work/laboratory` | Publishing a result in the evaluation workspace creates its itemized charge in the same transaction. The order ID determines the invoice reference. |
| `/work/billing` | Cashiers can post partial or full amounts against the current balance. Diagnostic and pharmacy invoices have separate eligibility from consultation invoices. |

The patient timeline joins eligible signed consultations, coded history, laboratory and imaging reports, prescriptions, discharge summaries, documents and follow-ups. Patient consultations expose entries without internal clinical observations. Clinicians need an assigned encounter. Patient uploads stay in the patient view unless shared through an authorized exchange. The timeline displays each record’s facility and source. Staff and patient views reuse `PatientTimeline`. `PatientWellness` supplies the category list, pin editor, metric chart, manual entry, date controls and goal rings. `LivePassCamera` and the existing image decoder provide the camera and file paths.

The existing registry and invitations, waitlist, consultation signing, laboratory review, radiology, stock and dispensing, ward assignment, nursing tasks, discharge release, finance, claims, notifications and record exchange continue through their original routes and contracts. HR, procurement and SaaS subscription work retained their existing implementations.

## Design references

The Apple Health support screenshot shows compact provenance, grouped information and highlights with sparse chart axes. The Fitness screenshot uses an explicit value and goal next to its rings. TrueCare uses a system font stack, grouped sections, its existing teal identity, three original activity goals and a foreground view of upcoming or active care. [Apple Health](https://www.apple.com/health/) · [Health app guide](https://support.apple.com/en-in/104997) · [Health Summary and highlights](https://support.apple.com/guide/iphone/view-your-health-data-iphe3d379c32/26/ios/26) · [Fitness summary](https://support.apple.com/en-euro/guide/iphone/iph4c34a8a95/ios)

The layout allows for safe areas and browser back navigation. Tab targets are sized for touch. Metric charts show their period and units and include recorded values below. The chart scales to the observations shown and labels example values separately from manual entries. [Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/) · [Layout](https://developer.apple.com/design/human-interface-guidelines/layout) · [Materials](https://developer.apple.com/design/human-interface-guidelines/materials) · [Charts](https://developer.apple.com/design/human-interface-guidelines/charts)

The staff experience keeps assigned worklists and operational statuses visible and opens the clinical record in the current encounter. [athenaOne encounter workflow](https://www.athenahealth.com/sites/default/files/media_docs/athenaOne-Service-Description.pdf#page=73)

## Browser screenshots

| Patient PWA | Staff |
| --- | --- |
| [Summary at 390 px](screenshots/patient-summary-390.png) and [1440 px](screenshots/patient-summary-1440.png) | [Reception queue](screenshots/core-reception-queue-1440.png) |
| [Health measurement](screenshots/patient-health-detail-390.png) and [Activity in dark appearance](screenshots/patient-activity-dark-390.png) | [Clinician worklist](screenshots/core-clinician-worklist-1440.png) and [longitudinal record](screenshots/core-clinician-timeline-1440.png) |
| [Patient queue after check-in](screenshots/patient-queue-390.png) and [payment receipt](screenshots/core-patient-payment-390.png) | [Inpatient billing](screenshots/core-inpatient-billing-1440.png) |

## Local data and Spring Boot handoff

**DEMO ONLY — backend will enforce.** The frontend uses its existing typed `Api` and `HttpClient` evaluation interceptor. Dexie migrations 36 and 37 add patient wellness and unposted simulation attempts. Existing records are retained. Scope is derived from the current session, facility and linked record identifiers. Same-origin tabs receive facility invalidations without record contents. Same-scope portal refreshes retain their current content during the read, while switching scopes loads the new authorization context. Example wellness entries are derived from the saved seed date. Manual measurements, goals and pin order persist with a version check.

The [OpenAPI contract](openapi.yaml) specifies the timeline, wellness, patient appointment changes, check-in, finance and publication changes under `/api/v1`. Spring Boot will need transactional repositories for visit, queue, order, bill and consent lifecycles, plus server-side authorization, authenticated patient and facility relationships, idempotent commands, opaque arrival passes, auditable record versions and access receipts, real-time invalidation and server-generated financial documents. A facility QR identifies the evaluation site and a booking is still required. A real facility-presence check would need server-issued, expiring credentials.

Local and hosted evaluation builds cache static app assets and visited chunks. The worker has no API data cache. The portal displays update-ready and connectivity notices. Installation is browser-dependent. An uncached route can still require a connection. Clinical sources, external sharing, payments, outbound messages and clinician-reviewed documentation assistance remain simulated. The app has no HealthKit or wearable data feed.

Angular 22.3.2 framework, compiler and CDK packages are locked with Angular CLI and build 22.3.0, the latest stable versions available for those packages at the time of implementation. Verification uses Node 24.22.3, TypeScript 6.0.3 and RxJS 7.8.2. [Angular compatibility matrix](https://angular.dev/reference/versions)

## Acceptance still open

| Requested scenario | Evidence in this phase |
| --- | --- |
| A · New outpatient | The Chromium regression covers registration, appointment booking, queue, consultation, invoice and cashier settlement. Prescription dispensing and the patient receipt are exercised in separate journeys. |
| B · Returning outpatient | Chromium covers prior-care lookup, signed history, and patient and reception follow-up booking against the existing patient. |
| C · Diagnostics | The local REST contract verifies reviewer-only publication, patient visibility, one charge per order and partial settlement. The browser regression covers laboratory collection and separate imaging release. |
| D · Inpatient | Chromium covers assignment, nurse and physician activities, unsigned discharge rejection, signed release, bed ledger invoice and patient visibility after settlement. |
| E · Record sharing | Chromium covers matching, limited published-record grants, live revocation and blocked future access. The separate exchange contract covers recipient and record-version checks. |
| F · Patient PWA | Chromium covers booking, facility QR image recognition, live queue and reload. Published reports, signed prescriptions, invoice downloads and payments are exercised in separate browser journeys. |
| G · Tenant restrictions | The browser suite opens all 36 role dashboards and checks the clinic’s disabled inpatient route. REST contracts reject a mismatched tenant or unowned patient record. |
| H · Failure handling | The new tests cover invalid QR, duplicate check-in, stale appointment changes, invalid measurements and failed payments. The retained suites cover unavailable slots, bed conflicts and revoked or expired grants. |

These checks provide evidence for the paths exercised. The complete set of brief variants and the additional functionality below remain open.

| Area | Remaining work |
| --- | --- |
| Registry and longitudinal care | Broader patient demographics, identifiers, correction and addendum workflows, clinical vitals, source-specific records and consented cross-facility timeline aggregation. |
| OPD and clinical work | Dedicated triage, fuller structured assessment and treatment, procedure and referral worklists, and additional encounter states. |
| Diagnostics and pharmacy | Numerical results and amendments, general attachments, enriched dose and regimen fields, medication reminders and partial dispensing. |
| Inpatient and finance | Complete charge categories, deposits and taxes, settlement exceptions with distinct clearance roles, and printable financial documents. |
| Patient portal | Broader record categories and sources, queue wait estimates, medication schedules and dose tracking, PDF invoices, and additional release and notification types. |
| Acceptance | Physical iOS and Android installation, camera and assistive-technology testing, and the full set of requested journey variants. |

See the [progress ledger](PROGRESS.md), [workflow specifications](WORKFLOW_SPECIFICATIONS.md) and [backend readiness register](BACKEND_INTEGRATION_READINESS.md).
