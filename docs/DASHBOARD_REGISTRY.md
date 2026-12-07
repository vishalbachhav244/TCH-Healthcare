# Dashboard registry

The 36 dashboard IDs come from the latest enterprise brief. “Partial” indicates a working route with the listed responsibilities still outstanding. “Open” indicates an unimplemented dashboard.

Follow the [frontend gap closure plan](WORKFLOW_SPECIFICATIONS.md#pending-frontend-gap-closure-plan) for changes that span several dashboards, including ward medication, discharge, claims, and emergency recovery.

| ID | Dashboard | Route | Status | Remaining requirements |
| --- | --- | --- | --- | --- |
| D01 | SaaS Super Admin | `/work/platform` | Partial | [Advanced administration](TENANT_CONFIGURATION.md#pending-advanced-administration-plan), including facility templates, module controls, department setup, named multi-role staff and delegated administration |
| D02 | Customer Success & Subscriptions | `/work/subscriptions` | Partial | Renewals, plan authoring, [plan eligibility and change previews](TENANT_CONFIGURATION.md#facility-templates-and-module-controls), and billing integration |
| D03 | Platform Operations | `/work/platform-operations` | Partial | Service health probes, alert ownership, escalation and audit exports |
| D04 | Interoperability & Integration | `/work/integrations`, `/work/record-requests` | Partial | Endpoint validation, production transport adapters and external record import |
| D05 | Healthcare Network Executive | `/work/network` | Partial | Trend comparisons, longer reporting periods and network exports |
| D06 | Hospital Executive | `/work/overview` | Partial | Staff capacity, approvals and deeper analytics |
| D07 | Medical Director | `/work/clinical-governance` | Partial | Peer review, additional clinical indicators and approvals |
| D08 | Quality & Compliance | `/work/quality` | Partial | Corrective actions, escalations and wider compliance audit |
| D09 | Front Desk & Reception | `/work/patients` | Partial | Duplicate adjudication, contact data boundary and appointment history |
| D10 | Appointments & Scheduling | `/work/appointments`, `/work/scheduling` | Partial | Recurring schedules, calendar views and resource availability |
| D11 | Smart Queue Command Center | `/work/queue`, `/display/:facility`, `/kiosk/:facility` | Partial | Physical camera acceptance, delay notifications and queue performance reports |
| D12 | Patient & Family | `/work/portal`, `/find-care`, `/register` | Partial | Additional notification categories and record types, broader intake formats |
| D13 | Doctor / OPD Workspace | `/work/clinical` | Partial | Expanded structured chart, vitals, post-signature corrections and specialist referrals |
| D14 | IPD Physician Workspace | `/work/inpatient-physician` | Partial | Inpatient prescribing, expanded charting and post-signature amendments |
| D15 | Nursing Station | `/work/nursing-station` | Partial | Medication administration, detailed vitals and shift roster |
| D16 | Emergency / Casualty | `/work/emergency` | Partial | Emergency observations, ambulance coordination and external transfers |
| D17 | ICU & Critical Care | `/work/critical-care` | Partial | Detailed monitoring, medication and escalation tracking |
| D18 | Operation Theatre | `/work/operation-theatre` | Partial | Team scheduling, theatre checklists and procedural documentation |
| D19 | Admission, Bed & Discharge | `/work/beds` | Partial | Advance discharge coordination, administrative clearances and bed turnaround reporting |
| D20 | Laboratory / LIMS | `/work/laboratory` | Partial | Numeric panels, reporting files, corrections and richer audit |
| D21 | Radiology & Imaging | `/work/radiology` | Partial | Image and file viewer, modality admin and report corrections |
| D22 | Pharmacy | `/work/pharmacy` | Partial | Catalogue authoring, linked purchase orders, quarantine disposition, reconciliation and partial fills |
| D23 | Blood Bank | `/work/blood-bank` | Partial | Donor intake, testing records, inventory receiving, returns and traceability exports |
| D24 | Patient Billing & Cashier | `/work/billing` | Partial | Deposits, taxes, discounts, receipts, refunds and invoice pagination |
| D25 | Finance & Revenue | `/work/finance` | Partial | Tender-level reconciliation, payment receipts, adjusting closed days and accounting exports |
| D26 | Insurance & TPA | `/work/insurance` | Partial | Payer rules, retries and appeals, attachments, batch remittance and claim aging |
| D27 | Inventory & Stores | `/work/inventory` | Partial | Non-pharmacy items, bin and location transfers, quarantine disposition and count approval |
| D28 | Procurement | `/work/procurement` | Partial | Supplier onboarding, multi-line orders, outstanding balance closure and payables matching |
| D29 | HR & Workforce | `/work/workforce` | Partial | [Named staff onboarding and temporary cover](TENANT_CONFIGURATION.md#named-staff-accounts-and-combined-duties), credentialing, multi-day shift patterns and payroll |
| D30 | Asset & Biomedical Engineering | `/work/biomedical` | Partial | Preventive service calendar, device safety records, and linked room setup for newly provisioned sites |
| D31 | Hospital Support Services | `/work/hospital-support` | Partial | Staff assignments, sterile processing and inventory, patient meal planning and additional service categories |
| D32 | Ambulance & Patient Transport | `/work/patient-transport` | Partial | Emergency pickups, scheduling, fleet and crew administration, and receiving-facility records |
| D33 | Healthcare CRM & Contact Center | `/work/crm` | Partial | Unregistered leads, inbound referrals, contact scheduling and contact channels |
| D34 | Marketing & Engagement | `/work/marketing` | Partial | Feedback, scheduling, advanced segmentation and multi-touch attribution |
| D35 | Enterprise Analytics & BI | `/work/analytics` | Partial | Saved report configurations, multi-facility comparison, custom measures and scheduled exports |
| D36 | AI & Automation Control Center | `/work/automation` | Partial | Additional automation policies, reviewer delegation, richer draft authoring and audit exports |

## Dashboard completion audit

This audit uses the enterprise brief, routed views, local commands and current test assertions. All 36 primary screens have browser coverage for the intended role and four viewport widths. The current behavior described below includes code-supported actions. The browser and contract suites cover selected paths, and each pending acceptance scenario still needs evidence before its dashboard can be closed. The [connected workflow audit](WORKFLOW_SPECIFICATIONS.md#connected-workflow-completion-audit) tracks handoffs across dashboards.

### D01 SaaS Super Admin

Organizations can be created on a preset plan. An admin can add an inactive site, activate it, configure inpatient, engagement and public access, and assign or revoke one preset facility role for an existing account. The browser suite exercises activation, access revocation in an open tab and a disabled inpatient module. [Facility setup commands](../src/app/mocks/platform.ts)

- [ ] Create a guided draft and activation checklist with facility templates, departments, specialties, services, clinician and resource setup, and independent module settings. A newly created site needs an administrator to be able to finish setup with usable care locations and practitioners.
- [ ] Support named staff onboarding, compatible combined duties, delegated facility and network admins, impact and effective access previews, and searchable configuration history. Preserve independent eligibility, entitlement and permission checks. [Advanced administration plan](TENANT_CONFIGURATION.md#pending-advanced-administration-plan)
- [ ] Prove that a clean small hospital can open with wards but no ICU or theatre, an outpatient branch stays restricted, and one staff login can work in both reception and billing. Verify stale edits, delegation limits and loss of access in another open tab.

### D02 Customer Success and Subscriptions

Staff can search organizations, filter reviews due, record a review and change among preset plans. The downgrade guard rejects a Clinic transition while a facility still has inpatient operations.

- [ ] Add versioned plan and add-on configuration, expiry and renewal, pending changes and effective dates. Show the impact of a change on each facility, including modules, usage or capacity limits, dependent work, and the reason a change is blocked. Add local commercial history and statement previews where the brief calls for subscription billing.
- [ ] Prove renewal and a scheduled downgrade across branches. Reject a stale save and an incompatible downgrade. Once dependencies are resolved, show the new entitlement in the admin view and an open staff session while keeping historical records available to authorized users.

### D03 Platform Operations

The dashboard presents activity and an incident register. A platform operator can open an incident, investigate and resolve it, and see the status after reload.

- [ ] Add simulated service health with source and freshness, alert acknowledgement, ownership, severity and escalation, and a link from an alert to an incident and its activity. Add filters, time ranges and redacted audit export.
- [ ] Simulate a degraded service, recover it and close the linked incident. Verify event order, conflict handling, export scope, and the absence of clinical content in the operator’s activity.

### D04 Interoperability and Integration

Connector configuration has a local validation and enable/pause lifecycle. A matched partner can request a specific record version, preview it after patient permission, and lose access after revocation, pause or source withdrawal. Exchange roles and record content are separated.

- [ ] Add synthetic endpoint-check outcomes, retry policies, partial delivery, source-unavailable and import review screens, including an option to resolve unclear identity without auto-linking. Add an authorized provenance preview for imported assets and wider record types as their source viewers become available.
- [ ] Prove that a failed or partial exchange can be retried safely. Repeat a request with the wrong partner and an expired or revoked grant. Preserve its audit entry and deny an older grant access to a newly corrected version. Keep all connector traffic local.

### D05 Healthcare Network Executive

The network dashboard shows date-based facility comparisons and department drill-down for assigned locations. The current suite checks a drill-down from the network account and exclusion of an unrelated facility.

- [ ] Add date ranges and comparative trends for capacity, waiting, activity and collections, with consistent denominators and drill-down from aggregate to a permitted location. Add network export and show why a measure is unavailable or incomplete for a particular clinic or branch.
- [ ] Reconcile a full-period multi-facility report against its branch totals, including a day with zero activity or incomplete data. Verify that the dashboard, direct route and export exclude an unauthorized branch.

### D06 Hospital Executive

The overview has facility and date controls, patient flow, appointment and department activity, wait and financial measures, conditional bed measures, alerts and a summary export.

- [ ] Add resource and staffing availability, a pending approvals panel with delegated actions, department drill-down, clearly defined outpatient and inpatient indicators, and dated collection and occupancy history. Connect alerts and KPIs to the affected permitted worklists.
- [ ] Prove that a staffing change, appointment cancellation, bed transfer and posted payment affect the correct dated measures. Check deny paths for approvals, totals in exports and suppression of inpatient measures and actions for a clinic.

### D07 Medical Director

The worklist shows indicators and eligible flagged laboratory reports. A medical director can acknowledge a review or refer it to Quality and see the resulting case status.

- [ ] Add clinical documentation and overdue-review indicators, peer review assignment and outcome, escalation and policy approval. Link acknowledged and corrected reports to the right review version. Record reviewer, reason and decision history with role-appropriate access.
- [ ] Prove review and referral of a flagged result, visibility of a later correction and the linked corrective action, and denial of unauthorized access to the underlying record or Quality case details.

### D08 Quality and Compliance

Staff can open, filter, claim and resolve a case. The register preserves case history and receives de-identified referrals from the medical director.

- [ ] Add investigation milestones, reassignments, due dates, escalations and corrective actions with evidence and authorized closure. Add near misses, medication incidents, infection and sterilization follow-up, and a redacted export with facility-specific register settings.
- [ ] Prove that a case remains open with outstanding corrective work, escalation reaches the assigned role, closure evidence survives reload, and exports and cross-facility queries exclude unauthorized content.

### D09 Front Desk and Reception

Reception can search a facility’s patient registry, register a fictional profile by demo registration code, and issue or revoke single-use patient invitations. Appointments and queue actions live in linked reception workspaces.

- [ ] Add a full optional-field registration and safe demographic corrections; human review for duplicate candidates with a documented outcome and preserved source IDs; contact visibility controls; and a patient detail view with relevant appointment history, billing handoff and rapid keyboard actions. Add staff-assisted and ordinary walk-in paths that work without a smartphone.
- [ ] Prove resolve-versus-keep-separate decisions for possible duplicates, a contact correction with history, authorized handoff to scheduling or billing and rejection of a cross-tenant lookup. Exercise valid, expired and revoked enrollment invitations.

### D10 Appointments and Scheduling

Staff can book, reschedule and cancel appointments, use a previous clinician, convert a waitlist entry to a booking and manage clinician schedule blocks. Bookings and blocks affect the time choices shown to reception and patients.

The appointment summary counts the selected day’s appointments, pending check-ins, recorded arrivals and completed visits. Selecting a status card filters the table.

- [ ] Add recurring hours, breaks, holidays, leave, clinician and room availability, service duration, appointment history and a usable calendar. Add explicit staff walk-in and missed-appointment paths and a clear transition for a waitlist offer, expiry and withdrawal.
- [ ] Prove that a recurring exception suppresses affected slots in both booking surfaces, simultaneous saves cannot double-book a resource, rescheduling invalidates the old pass, and cancelling a follow-up reopens the correct request without losing history.

### D11 Smart Queue Command Center

Reception verifies opaque passes using code, image or camera. The kiosk issues a token and the public screen shows token-only updates. Staff can call, recall, skip, requeue and transfer, with replay rejection tested using a simulated video feed and QR images.

The queue summary shows waiting, called and in-consultation counts with the recorded median wait to first call.

- [ ] Add department lanes, capacity-aware wait estimates with a data boundary, manual or authorised priority and delay handling, missed-arrival status, patient-facing call and delay updates, and dated queue performance. Add kiosk and display diagnostics and manually verify physical camera and fallback behavior.
- [ ] Prove one token if reception and kiosk race, the right patient and doctor receive the transfer or delay, updates resume after reconnect, a disabled site exposes no display or check-in actions, and public screens never show patient identity.

### D12 Patient and Family

Patients can discover care, enroll and book, view passes and visit status, manage scoped caregiver and sharing grants, read released reports, medications and signed health history, attach verified PDF or TXT samples, see notifications, and record eligible demo payments with a receipt.

- [ ] Add appointment change and cancellation with policy feedback, a dated health timeline with more clinically released attachments and records, broader validated fictional document intake, fuller in-app notification categories and self-service follow-up. Provide patient-specific explanations for access denied, consent expired, unavailable and corrected records.
- [ ] Prove the complete journey on mobile with a patient and a caregiver with narrower access, including a corrected report, live revocation, claim-held bill and receipt reload. Check keyboard and screen-reader announcements, local-language and assisted flows, and patient access after consent or facility access changes.

### D13 Doctor and Outpatient Workspace

An assigned clinician can start a visit from the queue, choose an observation, enter health-history items, place lab and imaging orders, sign a prescription and complete the encounter. Signed history, attendance notes and a dated follow-up request connect to the patient and reception views. [Consultation screen](../src/app/features/access-worklist.html)

The clinical worklist groups the clinician’s checked-in, in-consultation and completed visits. The consultation chart opens 7-, 30- and 90-day trends with sources for each reading. [Measurement trends](../src/app/features/clinical-measurement-trends.html)

- [x] Add a persistent visit chart for the assigned clinician with notes, structured observations, signature lock and published laboratory findings. [Visit chart](../src/app/features/outpatient-chart.html)
- [ ] Add visit alerts, configurable specialty forms, referrals and signed-note addenda with the reason, author and original version.
- [ ] Prove that a clinician can open, draft, reload, complete and amend a visit, and that the patient and other departments see only eligible releases. Reject unassigned access, signing with missing required fields, duplicate orders and editing a signed entry in place.

### D14 Inpatient Physician Workspace

Physicians can see assigned admissions, record rounds, place ward orders, review observations and component requests, and draft and sign discharge summaries.

- [ ] Add a dated chart and care plan with inpatient prescriptions, order modification and cancellation, results from diagnostic and medication services, handoff between covering physicians, and controlled corrections to rounds and signed discharge documents.
- [ ] Prove that a new inpatient order reaches the correct pharmacy or diagnostic worklist and the ward team, and status changes return to the physician. Verify that changed assignment removes edit access and signed discharge history remains attributable.

### D15 Nursing Station

Assigned nurses can start and complete ward tasks, record observations and see physician rounds and orders. The browser journey exercises a linked task and observation during a stay.

- [ ] Add the medication administration record with due, given, held, missed and rescheduled doses, together with identifiers, reasons, responsible staff and shift handover. Add structured vital trends, acknowledged escalation, and a roster or coverage view linked to current assignments.
- [ ] Prove the handoff of due and held doses and a recorded observation across two authorized shifts. Reject duplicate dose completion, stale or revoked assignments, and completion against a different patient or admission.

### D16 Emergency and Casualty

The emergency workspace starts with a registered patient, records clinician-entered assessment or priority, and can close the visit or request admission. Access is currently tied to the general inpatient flag. [Arrival and assessment commands](../src/app/mocks/acute-care.ts) · [Workspace eligibility rules](../src/app/domain/workspaces.ts)

- [ ] Add unknown arrivals with a temporary identity and audited reconciliation, timestamped reassessments and escalation, staff-authored observation and handoff notes, ambulance linkage, external transfers and disposition exceptions. Distinguish emergency eligibility from the availability of a local inpatient bed or ICU, with facility-specific rules and authorization.
- [ ] Prove that a facility configured for emergency and transfer can accept an unknown arrival, document reassessment and transfer without a local bed, and resolve a probable identity match without losing records or exposing another facility’s patient data.

### D17 ICU and Critical Care

The census reflects occupied critical-care beds. The assigned workspace can record reviews, see history and send a step-down request that Admissions resolves by transfer.

- [ ] Add observation and intervention timelines with source and timestamps, ICU medication review, escalation acknowledgement, transfer readiness and handover. Provide structured monitoring with synthetic readings and traceable corrections. Keep licensed actions and unit eligibility separate from broader inpatient access.
- [ ] Prove that a clinician records attributed observations, an escalation is acknowledged and a step-down completes into an available bed. Reject a duplicate pending request, unauthorized review or an ICU route at a facility with ICU disabled.

### D18 Operation Theatre

Staff can book an active admission into a theatre, cancel early cases and move them through readiness, procedure and recovery. Room and patient collisions are checked, and an open case blocks discharge.

- [ ] Configure rooms, equipment, procedure categories and surgical teams with calendar availability. Add pre-procedure and recovery checklists with required sign-offs, procedure and anaesthesia documentation, consumable or implant use, linked charges, and delay and cancellation history.
- [ ] Prove that a missing sign-off or unavailable team or room prevents the relevant transition. Complete and sign the procedure and recovery record, post each approved charge once, and verify readiness for ward handoff and discharge.

### D19 Admission Bed and Discharge

Admissions can request a stay, allocate and transfer beds, assign staff, enforce open-work and signed-summary checks, discharge, and hand the bed to cleaning. Bed history feeds inpatient billing and the patient receives the released summary.

- [ ] Add configurable ward and bed inventory, holds, isolation and out-of-service states, transfer and discharge planning, clearance by the responsible teams, exception handling, and capacity and turnaround reporting. Make clinical readiness, administrative clearance, settlement and bed reuse distinct.
- [ ] Prove that competing allocations never occupy the same bed, an ineligible bed cannot be selected, a transfer retains charge segments, the summary stays private until release, and cleaning is required before bed reuse. Verify the same workflow with ICU and theatre disabled.

### D20 Laboratory

A clinician can order a sample test. The local workflow moves from order through collection, processing, result entry, authorization and publication. Current entry uses preset findings. Chromium collects a specimen and opens the patient Reports view. Contract tests exercise reviewer authority and publication from a seeded order. [Laboratory commands](../src/app/mocks/laboratory.ts) · [Chromium scenarios](../e2e/operations.spec.ts) · [Contract scenarios](../src/app/mocks/rest.spec.ts)

- [ ] Add configurable test and panel catalogue, accession labels and specimen history, rejection and recollection, numerical results with units and configured ranges, critical-result acknowledgement, report attachments and versioned corrections after release.
- [ ] Add one browser journey that follows the same order from the clinician’s request through laboratory work and separate authorization to the patient’s released report. Cover wrong role, rejected specimen, unacknowledged critical result, and version-correct publication and notification.

### D21 Radiology and Imaging

The ordering clinician can request an imaging study, a technician can schedule and acquire it, and a radiologist can publish the report. Equipment unavailability affects acquisition, and the release is visible to the clinician and patient.

- [ ] Add modality and room setup, cancellation and reschedule reasons, report attachments and an accessible viewer for synthetic imaging files, report templates, addenda, and a failed-file or unavailable-equipment path.
- [ ] Prove safe rescheduling during equipment downtime, a permitted view of the correct report and attachment, and a correction with preserved original. Deny technician release and access from a different patient, order or facility.

### D22 Pharmacy

The dispensing queue uses signed prescriptions and valid stock lots. Direct and purchase-order receipt paths populate the lot ledger. Supplier returns and patient quarantines update stock and eligible payment review or credits.

- [x] Support partial and multi-lot dispensing with remaining quantities and a separate charge tied to each original fill.
- [ ] Add medication catalogue administration, labels and instructions, recall handling, quarantine disposition, linked supplier returns and ward prescriptions.
- [ ] Prove partial dispense across lots and expiry rejection. Reconcile lot stock, medication history and only the charges for units dispensed. Verify quarantine prevents stock reuse and a return or retry cannot post the same movement or credit twice.

### D23 Blood Bank

An assigned ward can request a component. Blood Bank staff can document review, reserve or release a unit, and issue an eligible unit. Expiry and custody checks affect selection and the request status returns to the ward.

- [ ] Add fictional donor or external source receiving, unit and testing status, traceable unit labels, returns, discard and inventory adjustments. Add approval and audit exports scoped to the necessary unit and request identifiers.
- [ ] Walk a fictional unit from receiving and review to reservation, issue and return or discard. Prove that an expired, wrong-facility, already-issued or unreleased unit cannot be issued, and that transfers and history retain custody.

### D24 Patient Billing and Cashier

Cashier can issue eligible consultation and inpatient invoices and record local settlement. Pharmacy contributes medication charges and credits. Insurance can hold the account or leave a patient remainder. The patient portal can display and download a demo receipt for its eligible payments.

- [ ] Add an editable service and tariff catalogue, estimates, deposits, interim and itemized final bills, applicable taxes and discounts, search and paging, cashier-issued receipts, split cash, card and simulated UPI, adjustments and approved refunds. Include linked non-bed inpatient charges and clear eligibility and finality states.
- [ ] Prove a deposit, a split settlement including a pending or failed portion, the final receipt, and a later approved correction or refund. Reconcile exact amounts with patient and Finance views. Reject duplicate payment, overpayment, an active claim hold and unauthorized cross-facility settlement.

### D25 Finance and Revenue

Finance can review patient and insurer collections by posting date, resolve medication return payment reviews and close a day after matching the recorded count. Tests exercise rejected totals and visibility of an approved refund.

- [ ] Add reconciliation by payment method and payer, outstanding collection exceptions, documented corrections or reopening with approval, receipt access, accounting export and dated history. Represent reversals and late postings separately from the original payment.
- [ ] Prove that patient, payer, refund, reversal and cash/card/UPI subtotals reconcile to the underlying entries. Reject a mismatched close or an unapproved change to a closed date, and verify the approved adjustment in subsequent views and exports.

### D26 Insurance and TPA

Insurance staff can record fictional coverage, request and decide pre-authorisation, prepare and submit a claim and record settlement. A claim can hold the patient balance and release it after a valid outcome.

- [ ] Add configurable payer and package rules, evidence attachments, information requests, retry and appeal, rejected and partially approved outcomes, aging and batch remittance reconciliation. For eligible pilots, add simulated scheme eligibility and National Health Claims Exchange statuses as separate inputs.
- [ ] Prove a claim that returns for evidence, is approved in part, and leaves only the correct patient remainder. Reject an invalid payer or policy, over-approval and duplicate posting. Reconcile the resolved claim with Cashier and Finance across reloads.

### D27 Inventory and Stores

Stores can view pharmacy lot balances, record counts, request replenishment and receive full or partial purchase orders. Goods receipts update the shared lot ledger and procurement status.

- [ ] Add non-pharmacy stock, item and location administration, batch and serial rules where relevant, bin and facility transfers, approved count variances, quarantine disposition, and consumption and reorder reporting. Separate one facility’s available stock from stock in transit or quarantine.
- [ ] Prove a two-location transfer with receipt, a count requiring approval and a non-pharmacy purchase receipt reflected in stock and reporting. Reject over-receipt, an unauthorized location, and reuse of a previously posted stock reference.

### D28 Procurement

Procurement can approve or reject another account’s requisition, select an eligible supplier, issue a purchase order and track receiving. An order with receipts cannot be cancelled.

- [ ] Add supplier onboarding and status, multi-line orders with price and terms, partial and rejected delivery status by line, closure of an outstanding balance with reason, and purchase order and supplier invoice matching.
- [ ] Prove two separately received lines through Stores, a documented unfilled balance and approved matching. Reject self-approval, an ineligible supplier, an invalid line and order cancellation after any receipt.

### D29 HR and Workforce

The workforce view has an active staff directory and dated roster, shift scheduling, attendance and an overlap check across facility assignments.

- [ ] Link named staff onboarding and access status to the roster. Add credentials, expiry review, recurring and overnight shifts, leave, substitution, on-call coverage and payroll-related records or exports required by the scope. Assigning a roster shift should follow the relevant access and credential policy.
- [ ] Prove a temporary cover assignment across a shift boundary, rejected overlap or invalid credential, and correct handoff and attendance after access expires. Show each manager only the relevant departments and facilities. [Combined duties and temporary cover](TENANT_CONFIGURATION.md#named-staff-accounts-and-combined-duties)

### D30 Asset and Biomedical Engineering

Staff can register equipment, record and work a maintenance case and return an asset to service after a recorded functional check. Seeded assets linked to imaging rooms affect the Radiology schedule and acquisition.

- [ ] Configure room and asset links for newly added sites and modalities. Add preventive maintenance calendar, past-due queue, safety records, service contract history, maintenance cost and uptime reporting.
- [ ] Prove that a newly configured asset goes out of service, blocks imaging at the corresponding location, retains prior clinical reports, and returns only after the required check. Reject a stale case update or a change affecting another facility.

### D31 Hospital Support Services

Support staff can work housekeeping, sterile supply and dietary requests and view task history. Completing a housekeeping task releases the corresponding bed for allocation.

- [ ] Add staff assignment and handover, sterile item and batch processing, validated supply inventory use, patient meal planning and timing, and configured due times and escalation. Connect the relevant requesters and maintain safe record visibility in each service view.
- [ ] Prove safe bed release after cleaning, a sterile item traced through preparation and handoff, and a dietary update routed to the responsible team. Reject duplicate completion and disclosures beyond the assigned service scope.

### D32 Ambulance and Patient Transport

Dispatch works from an active inpatient admission. It reserves an available unit, records pickup and handoff and shows trip history. An in-transit trip can prevent discharge until handoff.

- [ ] Add emergency pickup and other eligible trip sources, scheduled journeys, fleet and crew administration, location and destination validation, receiving-facility acknowledgement and unavailable-unit, delayed, cancelled or failed-handoff states.
- [ ] Prove an emergency referral with no active admission, dispatch, reassignment before pickup and acknowledged handoff. Ensure a unit cannot be booked twice and that unauthorized users cannot retrieve a transport case.

### D33 Healthcare CRM and Contact Center

Staff can capture an enquiry for a registered patient, assign an agent, log contact attempts and book an available appointment. The booking contributes to Marketing conversion and cancellation can reopen the enquiry.

- [ ] Add unregistered leads, inbound referrals, review of potential duplicate leads before creating a patient, scheduled contact tasks, channel and permission records, reassignment, and accessible workload and history views.
- [ ] Prove an unregistered enquiry progresses from assigned follow-up to verified patient relationship, booking and conversion. Reject unauthorized access to an unassigned lead and verify cancellation and contact-permission changes update the appropriate teams.

### D34 Marketing and Engagement

The dashboard shows conversions by source and current Email or SMS opt-ins. Staff can create a campaign draft, simulate it against eligible consent and cancel it. Patient contact preferences feed the eligible audience.

- [ ] Add feedback and service recovery, configurable audience filters, scheduled local simulations, campaign reviews, status by cohort, and attribution across permitted touchpoints. Show what will be shared and under which consent before confirming.
- [ ] Prove feedback reaches an authorized owner and a scheduled simulation recomputes eligibility after an opt-out. Verify the excluded cohort remains excluded and campaign and conversion totals reconcile without exposing patient contact details.

### D35 Enterprise Analytics and Business Intelligence

The workspace offers facility-scoped 7-, 14- or 30-day reporting, dated activity and specialty breakdowns, and an aggregate CSV.

- [ ] Add saved report configurations, comparable facility and department views, configurable measures with documented denominators, freshness and partial-data labels, and a schedule simulation for aggregate exports. Provide a table alternative for charts.
- [ ] Reconcile a saved report across branches to source totals with an empty and a partial period. Verify that list, drill-down and export use the same filters and exclude an unauthorized facility and patient-level details.

### D36 AI and Automation Control Center

A supervisor can set a facility policy and quota. An assigned clinician can request a synthetic documentation draft from a signed visit, see its sources, edit its format and approve or reject it. A pause stops new generation. Supervisor activity stays redacted.

- [ ] Add configurable document policies, editable draft sections, source attribution and uncertainty cues, authorized reviewer delegation and versioned decisions. Add a redacted usage and review history export and dated limits. Keep clinical sign-off and orders outside draft generation.
- [ ] Prove draft generation, an edit to a new version, reviewer assignment and approval or rejection with recorded reason. Reject stale decisions, unassigned access and quota overflow. Demonstrate that approval alone cannot place an order or change a signed clinical record.

### Shared dashboard acceptance

- [ ] For each dashboard, check working navigation, role and facility boundaries, dependent-record scope and actual allowed actions across a clinic, small hospital, wider network and the relevant restricted role. Verify independent module disabling at direct routes, worklists, reports and linked actions.
- [ ] Check loading, legitimate empty data, errors and recovery, denied or disabled screens, successful saves, stale or duplicate actions, filters and paging. Verify persistence after reload and correct dependent views in another tab. Use realistic synthetic volumes and confirm exports match visible scopes.
- [ ] Check keyboard use and focus, screen-reader announcements, contrast and reflow at 390, 768, 1024 and 1440 pixels. Use the [accessibility report](ACCESSIBILITY_REPORT.md) and [existing browser and contract evidence](TEST_REPORT.md) to identify checks already covered. Add focused evidence for open cases rather than treating the route sweep as workflow acceptance.
