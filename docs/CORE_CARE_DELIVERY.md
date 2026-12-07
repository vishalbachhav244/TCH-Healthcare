# Core care and patient PWA

The enterprise application in this repository is the implementation target. The earlier application in the parent directory is a separate project.

## Routes and shared records

| Route | Changes |
| --- | --- |
| `/work/portal` | Summary shows today’s care or the next appointment, the latest published laboratory report, and the sum of outstanding balances. The five-tab bottom bar uses query state. The account menu contains the patient profile, settings and installation guidance. |
| `/work/portal?view=trends` | Summary highlights glucose, heart rate and blood pressure. The full view is available from Summary or Records. It charts seven measurements in 7-, 30- and 90-day ranges and provides each reading in a table. The URL preserves the measurement and period across reloads. |
| `/work/portal?view=visits` | Care separates upcoming and past appointments and groups booking and discovery actions. Expand an appointment for its pass and change actions. Earlier visits remain in a disclosure. |
| `/work/portal?view=queue&appointment=…` | Same-day check-in opens the ticket detail. An explicit appointment ID resolves only within the current patient’s scoped portal data. The location card shows the clinician and specialty. The wait estimate uses the clinician’s same-day call history and shows an unavailable state when the sample is insufficient or outdated. |
| `/work/portal?view=health` | Records opens the published timeline, reports, health history, signed prescriptions, documents and patient profile. Existing Records deep links still open the library. |
| `/work/portal?view=profile`, `/work/patients` | The PWA and Patient Registry show the scoped personal and alternate-contact details for the synthetic patients. |
| `/work/portal?view=records` | Released laboratory and imaging reports include patient identity, reference, timestamp and reviewer. Structured laboratory panels show specimen results and sample reference intervals. Imaging can show technique, findings and impression. Both download as labeled synthetic PDFs. |
| `/work/portal?view=notifications` | Updates shows the existing appointment and report notifications, filters and notification preferences. Old Activity links open Updates. |
| `/work/portal?view=sharing` | Existing record requests, limited grants and revocation remain available with links to family access and contact preferences. |
| `/work/portal?view=billing` | Itemized invoices show the same posting date as the bill list and include posted cashier, insurer and simulated portal payments. Pending and failed simulations preserve the balance and stay out of posted payment history. |
| `/work/clinical` | Assigned clinicians can save visit notes and structured observations, view the patient timeline, and follow lab orders through publication. Consultation signature locks the chart. |
| `/kiosk/:facility` | The appointment-pass flow remains available alongside a facility QR that the signed-in patient can scan from the portal. |
| `/work/laboratory` | Publishing a result in the evaluation workspace creates its itemized charge in the same transaction. The order ID determines the invoice reference. |
| `/work/pharmacy` | Pharmacists can fill part of a signed prescription, resume across in-date lots and credit or review returns against the original dispensing. Patient medications show the dispensed and remaining quantities. |
| `/work/billing` | Cashiers can post partial or full amounts against the current balance. Diagnostic and pharmacy invoices have separate eligibility from consultation invoices. |

The patient timeline joins eligible signed consultations, coded history, laboratory and imaging reports, prescriptions, discharge summaries, documents and follow-ups. Patient consultations expose entries without internal clinical observations. Clinicians need an assigned encounter. Patient uploads stay in the patient view unless shared through an authorized exchange. The timeline displays each record’s facility and source. Staff and patient views reuse `PatientTimeline`. `LivePassCamera` and the existing image decoder provide the camera and file paths.

The existing registry and invitations, waitlist, consultation signing, laboratory review, radiology, stock and dispensing, ward assignment, nursing tasks, discharge release, finance, claims, notifications and record exchange continue through their original routes and contracts. HR, procurement and SaaS subscription work retained their existing implementations.

## Design references

The patient portal uses system typography, compact grouped cards and a matte bottom bar informed by iOS Health and Fitness. Summary identifies today’s appointment, a released report and bills on three separate surfaces. The Live queue groups the token, number of patients ahead and estimated wait. The palette follows the device appearance. [TrueCare reference and comparison](design-references/patient-pwa/benchmarked/README.md) · [Apple tab bar guidance](https://developer.apple.com/design/human-interface-guidelines/tab-bars)

The layout supports safe areas, touch targets, keyboard focus and browser back navigation. Mobile dialogs open as bottom sheets. Page entrances, sheet transitions and press feedback respect the OS reduced-motion setting. TrueCare uses its own icons and layout. [Layout](https://developer.apple.com/design/human-interface-guidelines/layout) · [Typography](https://developer.apple.com/design/human-interface-guidelines/typography) · [Motion](https://developer.apple.com/design/human-interface-guidelines/motion)

The staff experience keeps assigned worklists and operational statuses visible and opens the clinical record in the current encounter. [athenaOne encounter workflow](https://www.athenahealth.com/sites/default/files/media_docs/athenaOne-Service-Description.pdf#page=73)

## Browser screenshots

| Patient PWA | Staff |
| --- | --- |
| [Summary at 390 px](screenshots/redesign-summary-390.png), [dark appearance](screenshots/redesign-summary-dark-390.png) and [desktop](screenshots/redesign-summary-1440.png) | [Hospital overview](screenshots/redesign-hospital-overview-1440.png) |
| [Care](screenshots/redesign-care-390.png) and [Records in dark appearance](screenshots/redesign-records-dark-390.png) | [Clinician worklist](screenshots/core-clinician-worklist-1440.png) and [longitudinal record](screenshots/core-clinician-timeline-1440.png) |
| [Updates](screenshots/redesign-updates-390.png) and [Sharing](screenshots/redesign-sharing-390.png) | [Inpatient billing](screenshots/core-inpatient-billing-1440.png) |
| [Dark invoice and payment history](screenshots/redesign-invoice-dark-390.png) | [Clinician laboratory orders](screenshots/redesign-clinician-lab-orders.png) and [partial pharmacy dispensing](screenshots/redesign-pharmacy-partial.png) |
| [Patient profile](screenshots/demo-profile-390.png) and [released lipid panel](screenshots/demo-lab-report-390.png) | Shared profile details appear in the Patient Registry dialog. |

## Local data and Spring Boot handoff

**DEMO ONLY — backend will enforce.** The typed `Api` uses the local evaluation interceptor. Dexie version 38 adds an encounter-keyed outpatient chart and allows multiple medication invoices per prescription. Earlier dispensing records still resolve to their original lot and invoice. Charts are queried separately from the appointment and patient timeline data. The retired wellness table stays in migration 36 to preserve existing evaluation records. Scope derives from the current session, facility and linked record identifiers. Same-origin tabs receive facility invalidations.

The [OpenAPI contract](openapi.yaml) specifies the timeline, patient appointment changes, check-in, finance and publication changes under `/api/v1`. Spring Boot will need transactional repositories for visit, queue, order, bill and consent lifecycles, plus server-side authorization, authenticated patient and facility relationships, idempotent commands, opaque arrival passes, auditable record versions and access receipts, real-time invalidation and server-generated financial documents. A facility QR identifies the evaluation site and a booking is still required. A real facility-presence check would need server-issued, expiring credentials.

Local and hosted evaluation builds cache static app assets and visited chunks. The worker has no API data cache. The portal displays update-ready and connectivity notices. Installation is browser-dependent. An uncached route can still require a connection. Clinical sources, external sharing, payments, outbound messages and clinician-reviewed documentation assistance remain simulated. The app has no HealthKit or wearable data feed.

Angular 22.3.2 framework, compiler and CDK packages are locked with Angular CLI and build 22.3.0, the latest stable versions available for those packages at the time of implementation. Verification uses Node 24.22.3, TypeScript 6.0.3 and RxJS 7.8.2. [Angular compatibility matrix](https://angular.dev/reference/versions)

## Acceptance still open

| Requested scenario | Evidence in this phase |
| --- | --- |
| A · New outpatient | The Chromium regression covers registration, booking, queue, consultation, a persisted visit chart, laboratory ordering, invoice and cashier settlement. Prescription dispensing and the patient receipt are exercised in separate journeys. |
| B · Returning outpatient | Chromium covers prior-care lookup, signed history, and patient and reception follow-up booking against the existing patient. |
| C · Diagnostics | The local REST contract follows one assigned order through collection, processing, entry, reviewer authorization and publication to the clinician and patient. It also verifies the linked charge and separately covers partial settlement. The browser regression exercises laboratory collection and imaging release. |
| D · Inpatient | Chromium covers assignment, nurse and physician activities, unsigned discharge rejection, signed release, bed ledger invoice and patient visibility after settlement. |
| E · Record sharing | Chromium covers matching, limited published-record grants, live revocation and blocked future access. The separate exchange contract covers recipient and record-version checks. |
| F · Patient PWA | Chromium covers booking, facility QR image recognition, live queue and reload. Published reports, signed prescriptions, posted payments and downloads have separate browser and contract coverage. The release script verifies offline reload of the visited Records view. |
| G · Tenant restrictions | The browser suite opens all 36 role dashboards and checks the clinic’s disabled inpatient route. REST contracts reject a mismatched tenant or unowned patient record. |
| H · Failure handling | The new tests cover invalid QR, duplicate check-in, stale appointment changes and failed payments. The retained suites cover unavailable slots, bed conflicts and revoked or expired grants. |

These checks provide evidence for the paths exercised. The complete set of brief variants and the additional functionality below remain open.

| Area | Remaining work |
| --- | --- |
| Registry and longitudinal care | Broader patient demographics, identifiers, correction and addendum workflows, source-specific records and consented cross-facility timeline aggregation. |
| OPD and clinical work | Dedicated triage before consultation, expanded assessment, procedure and referral worklists, and more encounter states. |
| Diagnostics and pharmacy | Numerical results, clinician alerts and acknowledgments, amendments, general attachments, dose and regimen fields, and ward prescribing. |
| Inpatient and finance | Complete charge categories, deposits and taxes, settlement exceptions with distinct clearance roles, and printable financial documents. |
| Patient portal | Broader record categories and sources, medication schedules, PDF invoices and additional release and notification types. |
| Acceptance | Physical iOS and Android installation, camera and assistive-technology testing, and the full set of requested journey variants. |

See the [progress ledger](PROGRESS.md), [workflow specifications](WORKFLOW_SPECIFICATIONS.md) and [backend readiness register](BACKEND_INTEGRATION_READINESS.md).
