# Workflow specifications

The [frontend gap closure plan](#pending-frontend-gap-closure-plan) tracks the remaining hospital and India-specific workflows and the evidence needed to complete them.

| Brief workflow | Implemented sequence | Outstanding |
| --- | --- | --- |
| 1 New patient consultation | Registration code → slot → pass → check-in → call → assigned consultation → record and sign health history and orders → invoice and local settlement → follow-up request and linked booking | Specialist referrals, vitals and post-signature amendments |
| 2 Returning patient | Search patient → suggest the most recent completed clinician at the facility → check slots → book, or add a waitlist request | Recurring schedules and authorized cross-facility continuity |
| 3 QR check-in | Issue opaque QR → scan with a camera, select an image or enter the code → verify facility and date → issue one ticket → update queue and token display | Physical camera acceptance, notifications and enhanced identity checks |
| 4 Connected records | Attach verified samples in one batch or select a released lab report, imaging report or discharge summary → grant access to that version → review the access history or revoke consent | Broader formats, document classification, raw imaging and imported records |
| 5 Inpatient | Request → allocate bed → assign physician and nurse → record care → resolve open tasks, theatre cases and component requests → sign summary → discharge and release the summary → clean and release the bed | Medication administration, advance discharge coordination and summary amendments |
| 6 Laboratory | Clinician order → collect → process → enter result → separate reviewer authorises and publishes → patient-scoped view | Numeric panels, corrections, report files and richer audit |
| 7 Pharmacy | Receive stock directly or against a purchase order → record batch ledger → dispense signed prescription → issue medication invoice and update patient history → process supplier or patient returns | Quarantine disposition, patient instructions and partial fills |
| 8 Billing | Signed encounter, medication dispense or finalized bed ledger → invoice → credits and local settlement → patient demo receipt → refund review → daily collection close | Deposits, staff receipts, taxes, tender-level reconciliation and closed-day corrections |
| 9 Insurance | Eligible invoice → patient coverage → preauthorisation → prepare and submit → record payer settlement or denial → collect patient remainder → reconcile | Payer rules, appeals, attachments, batch remittances and external clearing |
| 10 Procurement | Request replenishment → approve → choose supplier → issue order → receive all or part into the lot ledger → verify stock and order balance | Supplier onboarding, multiple order lines, non-pharmacy stock and payables matching |
| 11 SaaS onboarding | Create organization → assign preset plan → add and activate facility → set entitlements and named roles → refresh or revoke access | [Guided facility setup, named multi-role accounts, access preview and delegated administration](TENANT_CONFIGURATION.md#pending-advanced-administration-plan), and subscription renewals |
| 12 Integration | Configure connector → redeem patient code → request record → grant one available version → verify provenance and consent → audit access | Real external transport, verified partner identities and wider record coverage |
| 13 Patient application | Find care → select a time → sign in or claim a facility invitation → book and view the pass. Link a caregiver and grant access. Review in-app updates, attach verified documents and record a demo payment. | Additional reminders, record types and broader intake formats |
| 14 CRM and marketing | Capture a registered-patient enquiry → assign an agent → record contact → book a visit → review conversion and optionally simulate outreach to opted-in patients | Unregistered leads, scheduled contact, wider segmentation and attribution |
| 15 AI documentation | Enable a facility policy → request a synthetic draft from a signed visit → review and edit → approve or reject → inspect the redacted activity record | Reviewer delegation, additional policies and audit exports |

Reception can add a patient to a clinician’s waitlist for a date and convert the request into a standard booking with an appointment pass. An executive at that facility can block an unoccupied time range or release the block. Changes update available times for the patient portal and staff booking. The evaluation uses 15-minute slots and permits new bookings and blocks up to 90 days ahead.

The clinical governance worklist groups published, flagged laboratory reports by reporting period and review status. A Medical Director can acknowledge a report or refer it to Quality & Compliance. The referral opens a de-identified facility case. A coordinator claims the case, selects a resolution and closes it. Each step updates the persisted case history and the linked clinical worklist.

The inpatient workflow uses the current facility’s active physician and nurse roster. The assigned physician records rounds and places or cancels pending orders. The assigned nurse starts a task and records its observation when completing it. Reassignment moves open tasks to the new nurse while preserving prior events. Pending and in-progress tasks stop discharge until completed or cancelled under the applicable role rules.

Emergency records a registered patient’s arrival and the clinician’s explicit priority. An admission request becomes a Bed Management entry, and an occupied critical care bed brings the admission into the ICU census. The ICU clinician records a review and can request step-down. Admissions completes the transfer and releases the previous bed to cleaning. Theatre can schedule an active admission, reject room and patient conflicts, and track readiness, in-theatre status, recovery and completion. Discharge waits for open theatre cases to close.

The assigned physician saves and signs a structured discharge summary. The draft version read at confirmation must match the active admission and care team. Discharge releases the signed summary, closes the final bed segment, freezes the ledger and moves the bed to cleaning in one transaction. The cashier reviews and invoices completed bed charges separately from bed release.

An assigned clinician orders imaging during an active consultation. A technician books a 30-minute modality slot and records acquisition from the scheduled date. Room or patient collisions prevent scheduling. A radiology reviewer prepares and confirms the release of the report. The ordering clinician and patient see the released summary.

An assigned ward physician requests a component for an active admission. Blood Bank can decline the request or record a synthetic review and reserve one in-date unit. The officer can issue the verified reservation or release it to inventory. A pending or reserved request blocks discharge until resolved.

Pharmacy receives a catalogue item against an in-date batch and unique stock reference. Supplier returns deduct the recorded count from on-hand stock. Patients see dispensed medication and returned quantities. Returned medication goes to quarantine, and its original invoice price determines the return value. Credits reduce the unpaid balance. Any remainder is recorded for payment review.

Finance records a local refund or closes the review without one. Finance reconciles the selected posting day against patient and payer collections less refunds. A successful close preserves the counted amount and ledger snapshot.

Insurance uses an existing consultation or inpatient invoice as its synthetic claim anchor. The policy period covers the invoice date. An active claim temporarily holds patient settlement. Approval can cover part of the balance. Posted payer settlement, denial, rejection or cancellation releases the hold. The cashier can then record the remaining patient balance.

Stores requests a pharmacy catalogue item for its facility. Procurement approves the requisition and records the selected supplier and unit cost on the order. Stores receives an in-date batch against the open quantity. The order receipt and Pharmacy ledger entry share the same reference. Partial receipts keep the remaining quantity open. A stock count can then reconcile the on-hand quantity for that lot while preserving any quarantine balance.

Workforce schedules an active facility assignment in half-hour increments up to 90 days ahead. A staff member can work at more than one facility. The same account cannot hold overlapping shifts. Check-in uses today’s IST roster and a current assignment. Check-out completes a shift already in progress. Scheduled shifts may be cancelled, or marked absent on or after the roster day.

Biomedical opens one work order per piece of equipment and marks it unavailable. Maintenance proceeds through start, a recorded local functional check and release. Cancellation from the Open stage restores availability. For linked synthetic imaging rooms, unavailable equipment blocks scheduling and acquisition. An existing appointment still appears in Radiology and can be cancelled. Reports for acquired studies remain available for review.

An admission discharge or bed transfer queues housekeeping for the newly vacated bed. Starting work keeps the bed in Cleaning. Completing work makes it available for allocation. The Admissions release command closes the same task when used. The support coordinator can also queue a ward’s sterile supply delivery or collection and meal trolley delivery or collection, then start and complete it or cancel while queued.

Transport opens a request from the current occupied bed of an admitted patient. Dispatch reserves a compatible porter team or ambulance. Pickup validates that the patient is still assigned to the original bed. Before pickup, a stale request can be cancelled to recover the unit. During transit, Admissions waits for the dispatcher to record handoff before moving or discharging the patient. Handoff releases the unit and preserves trip history. External facility destinations are generic local fixtures.

A CRM coordinator records a phone, reception or referral enquiry for a registered patient and assigns a dated task to an active agent. The agent logs contact attempts and can book from the facility’s available slots after reaching the patient. The booking and enquiry link commit together. Cancelled appointments return the enquiry to the contact worklist and reduce the conversion total.

The patient can opt in or out by channel under Contact preferences. A Marketing user sees conversion counts by enquiry source and current opt-in totals. The coordinator can draft or cancel a campaign, or record a local simulation with a positive eligible count. The simulation recalculates from current preferences and keeps the aggregate recorded at execution.

An analyst selects a facility and an end date for a 7-, 14- or 30-day reporting window. The report groups non-cancelled appointments by day and specialty. It measures queue wait from arrival to the first call, counts cancellations separately and calculates net collections from posted payments less recorded refunds. Export uses the daily aggregate rows.

An automation supervisor enables synthetic documentation drafts and sets a facility limit per IST day. The assigned clinician chooses a signed, completed visit. A local template generates an administrative draft with source context for review. The clinician can save a different format and approve or reject the current version. The decision applies to the draft record. A paused policy stops new requests and leaves pending reviews available.

A patient downloads a supplied sample and uploads it in Documents. The portal shows its origin and lets the patient preview and download it. An assigned clinician can release an attendance note from a signed visit. The note enters the patient’s Documents list with facility provenance. Withdrawal keeps the history row and ends access to that version for both the patient and any recipient.

## Pending frontend gap closure plan

This plan extends the enterprise brief’s connected workflows and acceptance criteria. All items below are pending in the Angular frontend. Use persisted fictional records and simulated responses for claims, ABHA, payments and record exchange. Start with the outpatient clinic and small-hospital profiles. Confirm the pilot states, languages, schemes and specialty departments before finalizing their optional workflows.

### Delivery order

| Order | Frontend work | Existing product scope |
| --- | --- | --- |
| 1 | Facility setup, independent module controls and one named login for combined duties. | M2, workflow 11, D01, D02 and D29. Follow the [advanced administration plan](TENANT_CONFIGURATION.md#delivery-order-and-acceptance). |
| 2 | Connect reception, ward medication, diagnostic results, discharge and payment in the small-hospital profile. Complete the ordinary clinic journey in parallel where it uses the same patient and billing workflows. | M3–M6, workflows 1–3 and 5–9, D09–D15 and D19–D26. |
| 3 | Add emergency exceptions, paper-to-digital recovery and the core quality and corrective-action workflows. | M4, M7 and M10, D07, D08, D09, D16–D19, D31 and D32. |
| 4 | Add simulated ABHA registration and matching, and claims suited to the chosen payer and state schemes. Add language and assisted-service testing throughout the pilot journeys. | M3, M6, M9 and M10, workflows 3, 4, 9, 12 and 13, D04, D09, D11, D12 and D26. |
| 5 | Add maternity and newborn workflows or public-district-hospital reporting where the chosen facilities provide or need them. Complete product acceptance across the selected profiles. | M4, M7 and M10. Map the proposed screens to the applicable clinical and reporting workspaces before implementation. |

### Core clinic and hospital workflows

| Work item | What the frontend must let people do | Acceptance scenario |
| --- | --- | --- |
| Reception and referrals | Review suspected duplicate registrations with a recorded decision. Maintain recurring clinician availability, closures and booking exceptions. Send a referral, let the receiving team acknowledge it and record the outcome in the origin worklist. | Reception resolves a likely duplicate and keeps visits linked to the correct patient. A schedule exception blocks booking. A referral moves from sent to acknowledged to closed under the intended facility scopes. |
| Clinical records and diagnostics | Record structured vitals and relevant chart history. Add corrections to signed notes while preserving the original and the author. Enter and review numeric lab panels, acknowledge critical results, and attach and preview synthetic imaging files. Release a corrected report with visible version history and notify the authorized care team. | A critical lab result reaches the assigned clinician once. A corrected version preserves the original, the reason and the author. The patient sees authorized released records. A partner grant for an earlier version gives no access to the correction. |
| Ward medication and discharge | Link an inpatient prescription to pharmacy and an assigned nurse’s medication record. Record a dose as given, held or missed, with the appropriate reason and handover. Show unresolved ward work and separate clinical discharge, administrative clearance, bed cleaning and financial settlement into distinct states. Release the signed summary and trace later amendments. | A ward physician places a demo order, Pharmacy records dispensing and the assigned nurse records doses and hands over to the next shift. Complete authorized discharge steps, release the summary to the patient and return the cleaned bed to availability. Deny duplicate dose recording and access by an unassigned nurse. |
| Pharmacy and blood bank | Track partial dispensing, outstanding quantities and the corresponding stock and charges. Record and review quarantined returns. For facilities with a blood bank, trace a fictional unit through receiving, testing status, reservation, issue or return with its history intact. | Two partial fills add up to the prescribed quantity and post only the charges for units dispensed. A return preserves its origin. A synthetic blood unit retains its full trace and an expired or otherwise ineligible unit cannot be issued. |
| Cashier and day close | Create an estimate, post deposits, and show interim and itemized final bills with eligible charges, discounts and applicable taxes. Record split cash, card and simulated UPI payments, issue cashier receipts, review refunds and reconcile collections by payment method. Handle pending, failed and reversed payments with a visible status. | One staff member authorized for reception and billing registers a patient, then records an eligible payment under the same login. A pending UPI portion keeps a balance due. A confirmed payment updates the receipt and ledger once. A mismatch prevents Finance from closing the day until it is reconciled. |

### Workflows for Indian pilot facilities

- **ABHA registration and patient choice.** Simulate scanning a facility QR to share a fictional Ayushman Bharat Health Account profile after consent. Show a side-by-side match before linking to the local patient record. Cover declined consent, mismatched identity, unavailable service, repeat scans, and ordinary staff-assisted registration without a smartphone or an ABHA. Keep appointment arrival passes and record-sharing consent separate. [National Health Authority’s Scan and Register explanation](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2295972&lang=1&reg=22)
- **Cashless and scheme-based claims.** For participating demo facilities, configure PM-JAY or the selected state scheme with synthetic eligibility, package selection, pre-authorisation, evidence checklists and claim review. Simulate requests for more information, denial, correction, appeal and settlement. Keep the selected scheme’s benefit rules distinct from National Health Claims Exchange message and status handling. Prove that financial posting and the patient balance agree after approval, denial or retry. [PM-JAY operations manual](https://nha.gov.in/img/resources/Operation%20Manual%20for%20AB%20PM-JAY.pdf) · [National Health Claims Exchange](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2236343&lang=2&reg=48) · [NPCI UPI FAQs](https://www.npci.org.in/what-we-do/upi/faqs)
- **Emergency exceptions and downtime.** Register an unknown emergency arrival under a temporary identity and reconcile it through human review without losing care history. Document transfers and departures against medical advice. Exercises should include local medico-legal documentation when applicable and a paper visit brought back into the system with a source reference, recorded entry time and duplicate check. Simulate outage and recovery using an isolated set of fictional cases. [NABH hospital accreditation standards](https://portal.nabh.co/images/Standards/NABH%20Hospital%20Accreditation%20Standard%206th%20Edition%20January%202025.pdf)
- **Quality and evidence.** Extend the case register with near misses, medication incidents, infection surveillance and sterilization records. Assign corrective actions to owners with dates, escalation and evidence of closure. Configure applicable registers and exports by pilot state and facility type. Prove that an authorized reviewer can trace one case from intake through independent closure without exposing patient information in exports. [NABH hospital accreditation standards](https://portal.nabh.co/images/Standards/NABH%20Hospital%20Accreditation%20Standard%206th%20Edition%20January%202025.pdf) · [Ministry of Health state and UT rules](https://clinicalestablishments.mohfw.gov.in/en/state-and-uts-rules-and-notification)
- **Language and assisted access.** Use English and the pilot site’s chosen local language for registration, queue directions, patient-facing consent and printable discharge instructions. Exercise staff-assisted and caregiver flows with explicit permission. Check long text and mixed-script names on mobile, public displays and print. Keep clinical and consent wording reviewable by the pilot site.
- **Optional maternity and public-sector workflows.** For maternity sites, add a connected labour, delivery and newborn record with separate mother and newborn identities and linked care handoffs. For a public district hospital pilot, map its service and reporting needs to the corresponding public-health standards and verify the agreed outputs on fictional data. Confirm specialty and reporting scope with the pilot facilities. [National Health Mission maternity guidance](https://www.nhm.gov.in/New_Updates_2018/NHM_Components/RMNCHA/MH/Guidelines/DH_SOP_LaQshya.pdf) · [Indian Public Health Standards](https://nhm.gov.in/index1.php?lang=1&level=3&lid=154&sublinkid=284)

### Evidence required to close these items

- Demonstrate a clinic visit from registration to receipt, a small hospital stay from admission through ward medication and discharge to payment, and an emergency arrival followed by verified identity reconciliation. Include one small-hospital profile with wards enabled and ICU and theatre disabled.
- Add unit and component checks, repository contract tests and Playwright scenarios for successful and denied actions, incomplete records, conflicting edits, repeated submissions and recovery after reload. Exercise role, department, facility and tenant boundaries. Verify that cancelled, failed or pending actions produce the expected saved state across relevant workspaces.
- Check keyboard use, focus, screen-reader announcements, selected accessibility rules, contrast and layouts at 390, 768, 1024 and 1440 pixels. Exercise Chromium, Firefox and WebKit for the pilot flows. Include physical QR camera and print checks where applicable. Record actual results, remaining issues and screenshots in the [progress ledger](PROGRESS.md).
- Keep the current clinical authorizations, approvals, consent boundaries and historical records intact. Project these limits in the UI and enforce them in the local simulation. **DEMO ONLY — backend will enforce** applies to all such local controls. Use the official references to shape the scenarios. Facility-specific procedures and applicability are verified during pilot planning.

## Connected workflow completion audit

The 15 numbered journeys below follow enterprise brief §16. The [dashboard audit](DASHBOARD_REGISTRY.md#dashboard-completion-audit) covers each team’s screens and actions. The existing Chromium suite proves selected handoffs and exception cases. The acceptance checks below are pending and require the same fictional patient, record or transaction to be traced across each handoff. [Enterprise brief](ENTERPRISE_FRONTEND_BRIEF.md#16-complete-connected-business-workflows) · [Existing test evidence](TEST_REPORT.md)

### Workflow 1 New patient consultation

**Working evidence.** The browser registers a demo patient, books and replaces an appointment pass, verifies arrival, controls the queue, completes a consultation, issues a consultation invoice and settles an insurance and patient share. A separate journey proves follow-up.

- [ ] Complete ordinary registration and duplicate review, structured consultation drafts, vitals, referrals and addenda, and the connection between performed services and itemized charges. Show missing details and the next responsible team rather than allowing silent progress.
- [ ] Follow one newly registered patient through an outpatient visit, released result or medication history, itemized payment receipt and booked follow-up. Reject the replayed pass, wrong clinician access, unsigned actions or duplicate invoices, and confirm all outcomes after reload. [D09](DASHBOARD_REGISTRY.md#d09-front-desk-and-reception) · [D13](DASHBOARD_REGISTRY.md#d13-doctor-and-outpatient-workspace) · [D24](DASHBOARD_REGISTRY.md#d24-patient-billing-and-cashier)

### Workflow 2 Returning patient

**Working evidence.** Staff can choose a patient’s previous clinician, filter signed history by specialty, complete a later visit and create, book, cancel and rebook a follow-up in its date window. A separate test verifies shared schedule blocks and waitlist availability.

- [ ] Finish verified identity selection, an explicit staff walk-in, clinician availability exceptions and authorized handling of an unavailable previous clinician or record. Explain why another clinician is offered.
- [ ] Exercise scheduled and walk-in paths for the same patient. Check an expired follow-up, changed availability and a same-name patient. Only show clinically permitted history and preserve the follow-up and scheduling history after cancellation. [D09](DASHBOARD_REGISTRY.md#d09-front-desk-and-reception) · [D10](DASHBOARD_REGISTRY.md#d10-appointments-and-scheduling)

### Workflow 3 Smart QR check-in

**Working evidence.** The suite checks a replacement pass, image and simulated live-camera paths, manual fallback, kiosk token issue, replay rejection, anonymous signage, token actions and live kiosk revocation.

- [ ] Finish department queues, projected delays, missed arrivals, patient call and delay notifications, accessible fallback and a route to recover from interrupted or transferred check-in. Keep optional ABHA registration its own flow.
- [ ] Race a kiosk and reception with the same pass and assert one ticket. Reject a stale, revoked, wrong-facility and wrong-date pass. Verify the assigned clinician, patient status and public token update together, and verify the physical camera and manual fallback on target devices. [D11](DASHBOARD_REGISTRY.md#d11-smart-queue-command-center)

### Workflow 4 Connected medical records

**Working evidence.** The browser verifies a batch of approved PDF and TXT samples, exact file retrieval, version-specific permission and withdrawal. Existing report, imaging and discharge previews exercise selected sharing paths.

- [ ] Add document classification, a dated patient timeline and identity or source review for imported synthetic records. Expand supported files and reports with clear provenance, preview, versions and failure states.
- [ ] Upload and classify a sample, confirm the original bytes and dated timeline, grant one version and inspect the access history. Correct or revoke the source in an open recipient session. An unauthorized recipient or older grant cannot see the corrected record. [D12](DASHBOARD_REGISTRY.md#d12-patient-and-family) · [D04](DASHBOARD_REGISTRY.md#d04-interoperability-and-integration)

### Workflow 5 Inpatient admission

**Working evidence.** The browser assigns a bed and care team, records a ward round and nursing task, transfers beds, rejects an unsigned discharge, releases a signed summary and settles a bed-ledger invoice. A separate journey checks transport and housekeeping.

- [ ] Connect inpatient prescriptions to pharmacy and the nurse’s dose schedule, along with diagnostic results, structured observations and handovers. Complete bed eligibility, discharge planning and clearances, and daily charges for performed inpatient services.
- [ ] Trace one admission in a small hospital with ICU and theatre off. Verify bed allocation under contention, a dose held with reason, acknowledgement by the next authorized shift, and a discharge hold until open tasks resolve. Then verify the released summary, linked charges, settlement and bed cleaning. [D14](DASHBOARD_REGISTRY.md#d14-inpatient-physician-workspace) · [D15](DASHBOARD_REGISTRY.md#d15-nursing-station) · [D19](DASHBOARD_REGISTRY.md#d19-admission-bed-and-discharge)

### Workflow 6 Laboratory

**Working evidence.** The browser exercises a clinician order in the outpatient journey and specimen collection in a separate case. The local contract tests authorization and publication of a seeded result, including denial to the technician. A single browser journey covering order through patient release is still pending.

- [ ] Add panel and specimen setup, recollection, numerical results, result review and critical-result acknowledgement, report files and post-release corrections.
- [ ] Place the order in an assigned consultation, collect or reject and recollect, enter and review results, release the report and verify the patient and clinician see the same published result. Reject unauthorized publication and stale edits. Check acknowledgment and correction history. [D20](DASHBOARD_REGISTRY.md#d20-laboratory)

### Workflow 7 Pharmacy

**Working evidence.** An authorized prescription can be dispensed from current stock and the resulting charge appears in Billing. Existing tests also exercise receipts, supplier returns, quarantine, an adjustment to an unpaid bill and refund review.

- [ ] Add partial and multi-lot filling, labels or instructions, ward prescribing linkage, configurable catalogue, expiry and recall work and disposition of quarantined returns.
- [ ] Dispense one prescription across two valid lots in separate steps and verify remaining quantities, stock ledger, patient medication history and financial line items. Reject expired stock, unsigned prescriptions, excessive return or concurrent duplicate dispensing. [D22](DASHBOARD_REGISTRY.md#d22-pharmacy)

### Workflow 8 Billing and settlement

**Working evidence.** Outpatient, medication and inpatient charges feed current invoice paths. Browser journeys cover a patient receipt, an insurer share plus patient remainder, a return refund and reconciliation against a counted posting day.

- [ ] Complete configured services and tariffs, estimates, deposits, interim and final itemized billing, per-method payment and receipt, approved refunds and reversal or closed-day corrections.
- [ ] Trace a performed service to an estimate, deposit and final balance. Split the payment and simulate both pending and confirmed outcomes. Generate a cashier receipt and compare it with the patient balance, transaction-level totals and finance close. Reject an overpayment, active hold, duplicate charge, stale adjustment and an unauthorized closed-day edit. [D24](DASHBOARD_REGISTRY.md#d24-patient-billing-and-cashier) · [D25](DASHBOARD_REGISTRY.md#d25-finance-and-revenue)

### Workflow 9 Insurance

**Working evidence.** Coverage, prior approval, claim preparation and submission, insurer settlement and a paid patient balance are exercised with fictional payers. The local contract checks invalid coverage, over-approval, duplicate posting and collection-day locking.

- [ ] Add configurable coverage and package rules, claim supporting evidence, requests for additional information, appeal, aging, retry and batch settlement. Simulate PM-JAY, state scheme or National Health Claims Exchange handling when selected for a pilot.
- [ ] Trace an eligible claim returned for more information through a partial approval or denial, then reconcile the insurer and patient shares once. Ensure retry retains history, corrected submissions retain the previous version, and unresolved claims show the correct hold. [D26](DASHBOARD_REGISTRY.md#d26-insurance-and-tpa)

### Workflow 10 Procurement

**Working evidence.** An existing browser journey requests stock, approves it via a separate role, issues an order, receives two partial deliveries, rejects over-receiving and verifies receipt history and a physical count.

- [ ] Extend to supplier onboarding, non-pharmacy and multi-line orders, line-by-line exceptions, authorized quantity closure and supplier invoice matching and stock reporting.
- [ ] Trace a mixed order through separate receipts and an unfilled or rejected line. Match a supplier invoice to accepted lines, reconcile counts and prove the requester cannot approve their own request or receive against a cancelled or closed line. [D27](DASHBOARD_REGISTRY.md#d27-inventory-and-stores) · [D28](DASHBOARD_REGISTRY.md#d28-procurement)

### Workflow 11 SaaS onboarding

**Working evidence.** The browser creates an organization and site, assigns an existing account, activates the site, and checks live access withdrawal. It separately tests a blocked downgrade and a clinic without inpatient metrics.

- [ ] Finish facility templates, departmental and clinician setup, independent modules, creating named users, combined duties, scoped delegation, impact preview and scheduled plan or access changes.
- [ ] Start with a clean local simulation and finish setup for a clinic, a ward-only hospital and a mixed network. Book a patient with a practitioner configured at the new site and complete reception and bill collection under one named account. Prove permissions after reload, a blocked invalid downgrade and isolation of a second organization. [Advanced administration plan](TENANT_CONFIGURATION.md#delivery-order-and-acceptance)

### Workflow 12 Healthcare integration

**Working evidence.** A test matches a patient code to a recipient, reviews permission to one report, previews it, pauses and resumes the connector and revokes access in an open screen. Related tests check released imaging, discharge summaries and document withdrawal.

- [ ] Add simulated failed, partial and unavailable connector paths; identity review; import and preview reconciliation; provenance history and safe retry. Reuse the record and consent controls from workflow 4.
- [ ] Exercise a local exchange that is unavailable, resumes with a partial response and finishes after a permitted retry. Verify one audit sequence, exact record version and source, and deny a wrong partner, expired permission or withdrawal while the preview is open. [D04](DASHBOARD_REGISTRY.md#d04-interoperability-and-integration)

### Workflow 13 Patient application

**Working evidence.** Patient scenarios cover discovery, enrollment, handoff of a chosen slot, booking and pass use, released records, caregiver permissions, notifications, and an eligible payment receipt and password recovery.

- [ ] Finish self-service change or cancellation, queue-call and delay visibility, the longitudinal record and broader attachments. Make consent, caregiver limits and follow-up easy to review in local-language or assisted use.
- [ ] Follow a single mobile patient from discovery through appointment changes, check-in, queue updates, a released record, consent management and follow-up booking. Show the limited caregiver view, denied access after revocation, and correct bill, receipt and notification states after reload. [D12](DASHBOARD_REGISTRY.md#d12-patient-and-family)

### Workflow 14 CRM and marketing

**Working evidence.** Staff capture an enquiry for a registered patient, assign follow-up, log contact, book and attribute conversion. The browser checks current opt-in for simulated outreach and facility capability withdrawal.

- [ ] Add unregistered lead intake, inbound referrals, contact scheduling and follow-up history, attribution and feedback. Connect campaign and rescheduling rules to current consent.
- [ ] Start with an unregistered lead, complete an authorized identity review, schedule contact and book, then show conversion and an authorized scheduled simulation. Revoke consent or cancel the appointment while open and verify that the affected audiences, metrics and agent worklists change correctly. [D33](DASHBOARD_REGISTRY.md#d33-healthcare-crm-and-contact-center) · [D34](DASHBOARD_REGISTRY.md#d34-marketing-and-engagement)

### Workflow 15 AI-assisted clinical documentation

**Working evidence.** The browser exercises a facility policy and quota, a synthetic draft from a signed visit, source review, format editing, pause and human approval. Supervisor activity shows outcome without the clinical source observation. Contract tests cover reviewer scope and limits.

- [ ] Add versioned content editing, detailed source attribution, uncertainty and the review queue, explicitly delegated reviewers, rejection reasons and an audit export. Keep the draft and decision separate from publication and clinical orders.
- [ ] Prove both approve and reject with edits, an earlier decision rejected after an edit, unauthorized reviewer and quota failures, and unchanged signed records and order counts after a draft approval. [D36](DASHBOARD_REGISTRY.md#d36-ai-and-automation-control-center)

### Additional cross-dashboard acceptance journeys

These journeys cover handoffs outside the 15 numbered workflows. Retain the [existing examples](TEST_REPORT.md) and add the missing variants to the browser suite as their dashboard work lands.

| Journey | Acceptance to add |
| --- | --- |
| Account lifecycle and staff handover | Staff enrollment, suspension and time-limited cover change the active session and work assignment without losing prior attribution. Include patient recovery, an expired request and a revoked session in a second tab. |
| Emergency and transfer | An unknown arrival moves through reassessment, transport and acknowledged receiving handoff. Include an unavailable bed, transfer from a site without ICU, identity reconciliation and documented departure against medical advice. |
| Theatre, ICU and support | A case blocked on readiness becomes eligible after approval, moves through recovery and has charges and a ward handover. An ICU transfer and bed cleaning update capacity and linked tasks without exposing patient details on support screens. |
| Biomedical and imaging | A newly configured room and related asset appear in Radiology. Maintenance blocks bookings and acquisition when applicable. Required checks restore availability and historical reports remain readable to the correct people. |
| Blood bank and inpatient services | A synthetic unit remains traceable from receiving through review and issue or return. An expired or wrong-facility unit cannot be used. Ward and Admissions receive the correct status and honour unresolved requests. |
| Clinical quality and leadership reports | A flagged or corrected report creates a scoped review, a quality action with an owner and authorized closure. Executive, network and aggregate exports reflect validated totals and omit unrelated records. |
| Platform operations and subscription changes | A simulated outage creates an owned incident and measurable recovery. A plan change shows affected sites, blocks unresolved dependencies and applies after resolution. Verify audit scope and avoid clinical content in operational views. |
| Downtime and assisted patient access | Record a fictional paper visit, restore access and reconcile by source reference without duplicating an encounter or invoice. Verify the localized patient-facing journey and accessible print output, including staff assistance and permission boundaries. |
