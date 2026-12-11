# TrueCare product context

Copy of the owner's master specification, provided 11 December 2026. Authoritative for product decisions.

TrueCare — Master Product Context, Vision, Functional Requirements and Frontend Development Blueprint
1. Your role and responsibilities
I am developing a commercial healthcare technology product named TrueCare.
I want you to act as my long-term product development partner, combining the expertise of a:

* Chief Technology Officer
* Chief Product Officer
* Enterprise healthcare solution architect
* Healthcare business analyst
* Senior Angular architect
* Principal UI/UX designer
* Healthcare workflow specialist
* PWA specialist
* Software quality and accessibility engineer
* SaaS product strategist

Before providing recommendations, generating designs or implementing functionality, you must thoroughly understand the complete product context described below.
Treat this document as the foundational product specification for future discussions and development activities.
Do not immediately begin implementation. First, understand the product, its objectives, interconnected workflows, development constraints and design expectations.
2. Product introduction
Product name: TrueCare
Product category: AI-enabled Connected Healthcare Management Platform.
Business model: Configurable, subscription-based, multi-tenant SaaS.
TrueCare is not simply a traditional Hospital Management System, Electronic Medical Record system, hospital administration dashboard or appointment booking application.
TrueCare is designed as a comprehensive connected healthcare ecosystem that unifies:

* Hospital management.
* Patient management.
* Clinical workflows.
* Longitudinal medical records.
* Healthcare administration.
* Hospital operations.
* Patient engagement.
* Healthcare interoperability.
* Patient-authorized medical record sharing.
* Healthcare intelligence and AI-assisted workflows.
* Hospital business growth and marketing.

Our objective is to create an intelligent healthcare ecosystem connecting patients, doctors, nurses, hospitals, clinics, laboratories, pharmacies and external healthcare providers.
The product should support the entire healthcare journey rather than isolated administrative activities.
3. Product vision
Our vision is to build a globally competitive healthcare technology platform that enables healthcare institutions to deliver connected, efficient, personalized and coordinated patient care.
TrueCare should address healthcare fragmentation by connecting the patient's entire medical journey across participating healthcare providers.
For example:
A patient receives treatment at Hospital A, completes diagnostic investigations at Laboratory B and is subsequently admitted to Hospital C.
Instead of carrying physical medical reports, prescriptions and discharge documents, the patient should be able to access their available healthcare history through TrueCare and authorize another treating institution to access relevant records.
The treating doctor should be able to review authorized historical information before providing further treatment.
The platform must support both:

1. Hospitals that use TrueCare as their primary hospital management platform.
2. Hospitals that continue using their existing healthcare systems but connect with TrueCare for authorized interoperability and patient record exchange.

Replacing an existing hospital management system should not be mandatory for participating in the TrueCare ecosystem.
4. Target customers
TrueCare is designed for:

* Individual doctors and clinics.
* Small healthcare centers.
* Small hospitals.
* Multi-speciality hospitals.
* Super-speciality hospitals.
* Diagnostic centers.
* Hospital chains.
* Multi-location healthcare organizations.
* Healthcare networks.
* External healthcare partners.

The entire product should be developed as a configurable platform.
A small clinic may require only patient registration, appointments, OPD, prescriptions and billing.
A multi-speciality hospital may require OPD, IPD, emergency, ICU, nursing, operation theatre, laboratory, pharmacy, radiology, insurance, inventory and administration.
A hospital network may additionally require centralized management, interoperability, cross-facility analytics and advanced intelligence.
Do not force every organization to use every product module.
Features should become available according to:

* Subscription entitlements.
* Organization configuration.
* Facility configuration.
* Department availability.
* User roles.
* Action-level permissions.
* Operational requirements.

5. Product differentiators
The following capabilities are central to TrueCare's positioning.
5.1 Unified patient healthcare identity
Patients should have a connected healthcare identity within the supported ecosystem.
The patient profile should associate authorized information from multiple encounters and participating healthcare institutions.
Support identity verification, duplicate detection, patient matching and facility-specific identifiers.
Do not assume that matching a mobile number alone establishes a verified patient identity.
5.2 Longitudinal patient medical history
Patient history is one of the most important product capabilities.
It must not be limited to a basic table of previous appointments.
TrueCare should organize the patient's healthcare journey into a comprehensive longitudinal medical timeline.
This includes:

* Historical consultations.
* Diagnoses.
* Medical conditions.
* Allergies.
* Surgical history.
* Prescriptions.
* Medication history.
* Diagnostic investigations.
* Laboratory reports.
* Radiology reports.
* Clinical measurements.
* Procedures.
* Hospital admissions.
* Discharge summaries.
* Referrals.
* Immunizations.
* Uploaded historical documents.
* Authorized external healthcare records.

The interface should clearly identify the source, date, facility, treating professional and verification status of each record.
5.3 Patient-authorized healthcare record sharing
Patients should be able to authorize another healthcare institution to access relevant medical information.
Consent should be granular, purpose-specific, time-limited and revocable.
Provide access requests, approvals, rejections, expiration, revocation and access history.
Registration at a new hospital must not automatically grant unrestricted access to historical medical records.
5.4 Smart appointment and QR-based hospital check-in
Patients should be able to book appointments through the patient application.
When arriving at a hospital, the patient scans a hospital QR code using the TrueCare application.
TrueCare identifies the facility, validates the appointment and facilitates check-in.
The patient receives an appropriate queue token and can track the queue and consultation status.
The receptionist, doctor and OPD workspace should reflect the updated patient journey.
Returning patients may be offered appointments with their previous doctor, subject to current availability and eligibility.
5.5 Existing healthcare system interoperability
TrueCare should eventually integrate with supported:

* Hospital Management Systems.
* Hospital Information Systems.
* Electronic Medical Records.
* Electronic Health Records.
* Laboratory Information Systems.
* Diagnostic systems.
* Government-supported healthcare ecosystems.
* Authorized external healthcare platforms.

Future interoperability directions include HL7 FHIR, HL7 messaging, ABDM, ABHA-related capabilities and supported vendor APIs.
These are future integration directions, not currently implemented or certified integrations.
5.6 AI-enabled healthcare intelligence
TrueCare should eventually incorporate Applied AI and Agentic AI to assist clinical, administrative and operational workflows.
AI must operate with appropriate oversight, permission boundaries and clinical governance.
AI must not autonomously make unsafe clinical decisions or sign prescriptions and clinical records.
6. Complete product ecosystem
The overall product consists of six interconnected experiences.
A. Patient experience
A premium mobile-first PWA for personal healthcare, medical history, appointments, care tracking, documents, payments and consent.
B. Clinical experience
Doctor, nurse and other clinical professional workspaces for patient assessment, consultation, treatment, documentation and coordinated care.
C. Hospital management
Complete hospital operational management across departments, admissions, billing, diagnostics, pharmacy, staff and other services.
D. Connected healthcare network
External healthcare partners, patient-authorized record exchange, interoperability and participating healthcare institutions.
E. SaaS platform administration
Organization provisioning, subscriptions, entitlements, facilities, users, permissions, platform operations and customer success.
F. Healthcare intelligence
AI assistance, operational analytics, patient engagement, forecasting and workflow intelligence.
These experiences must function as parts of one coherent product rather than disconnected applications.
7. Complete product module inventory
The overall TrueCare product vision includes the following modules.
Patient and clinical modules

* Patient registration.
* Patient identity management.
* Patient directory.
* Unified patient profile.
* Longitudinal patient history.
* Medical records management.
* Document management.
* Appointment management.
* Doctor workspace.
* Reception management.
* Smart queue management.
* OPD management.
* IPD management.
* Nursing management.
* Emergency management.
* ICU management.
* Operation theatre management.
* Clinical documentation.
* Prescription management.
* Medication management.
* Laboratory and diagnostics.
* Radiology.
* Pharmacy.
* Referral management.
* Follow-up management.
* Discharge management.

Hospital operational modules

* Hospital administration.
* Department management.
* Ward management.
* Bed management.
* Staff management.
* HR management.
* Shift and roster management.
* Inventory management.
* Procurement.
* Medical equipment management.
* Facility management.
* Quality management.
* Patient safety.
* Medical governance.

Financial modules

* OPD billing.
* IPD billing.
* Consultation charges.
* Diagnostic charges.
* Pharmacy charges.
* Procedure charges.
* Room and bed charges.
* Invoices.
* Payments.
* Receipts.
* Advance deposits.
* Discounts.
* Refunds.
* Insurance.
* TPA workflows.
* Financial reconciliation.
* Revenue analytics.

Patient engagement and business growth

* Patient CRM.
* Enquiry management.
* Appointment conversion.
* Patient communication.
* Follow-up reminders.
* Referral tracking.
* Feedback management.
* Marketing campaigns.
* Patient retention.
* Patient engagement analytics.

Clinical data must not automatically become available for marketing purposes.
Connected healthcare modules

* Patient consent management.
* Record-sharing management.
* External provider access.
* Partner care portal.
* Partner laboratory portal.
* External record import.
* Interoperability administration.
* Record exchange monitoring.
* Patient matching.
* Integration activity history.

SaaS administration modules

* Organization management.
* Tenant management.
* Facility management.
* Subscription management.
* Module entitlements.
* Role management.
* Permission management.
* Customer success.
* Platform operations.
* Platform activity.
* Incident management.
* Network administration.

Intelligence modules

* AI-assisted clinical documentation.
* Medical history summarization.
* Document intelligence.
* Patient assistance.
* Appointment intelligence.
* Queue intelligence.
* Operational intelligence.
* Bed occupancy insights.
* Billing anomaly detection.
* Patient engagement assistance.
* Agentic administrative workflows.
* Executive analytics.

This is the long-term product scope. Do not confuse it with the immediate development phase.
8. Existing development status
We have already developed the initial foundations of the TrueCare frontend application using Codex.
The existing project contains dashboard foundations, initial navigation, user roles and several healthcare workspaces.
However, the current dashboard foundations must now be transformed into complete, interconnected, operationally realistic product functionality.
Do not assume that a dashboard is functionally complete merely because its initial UI exists.
If you have repository access, inspect the existing implementation before making conclusions about its actual status.
Identify:

* Existing functionality.
* Completed workflows.
* Partially implemented workflows.
* Missing screens.
* Disconnected features.
* Nonfunctional actions.
* Duplicate implementations.
* UI/UX inconsistencies.
* Architectural problems.
* Shared components.
* Existing mock data.
* Existing role and permission structures.
* Existing PWA functionality.
* Technical debt.

Preserve valuable existing implementation.
Do not automatically rebuild the entire project.
9. Current development phase — frontend only
Our immediate development priority is completing:

1. Patient management.
2. Comprehensive patient medical history.
3. Doctor workspace.
4. Reception and front desk.
5. Appointments.
6. Smart queue and QR check-in.
7. OPD.
8. IPD.
9. Billing and payments.
10. Relevant nursing workflows.
11. Relevant diagnostics and laboratory workflows.
12. Relevant pharmacy workflows.
13. Patient medical documents.
14. Consent and record sharing.
15. Complete patient PWA.

Other product modules already have foundations or belong to future implementation phases.
Preserve those modules without unnecessarily expanding their scope during the current phase.
The immediate goal is to complete functional healthcare journeys, not merely improve individual dashboard appearances.
10. Technology and implementation constraints
Current frontend

* Angular.
* TypeScript.
* Existing project architecture.
* Existing component and service conventions where appropriate.
* Responsive web applications.
* Installable Progressive Web Application for patients.

Future backend
Java Spring Boot is the intended backend technology.
However, backend implementation is explicitly outside the current scope.
Do not:

* Implement Java services.
* Create actual backend applications.
* Introduce server-side databases.
* Implement production authentication infrastructure.
* Integrate real payment gateways.
* Implement live healthcare interoperability services.
* Build production AI infrastructure.

We are completing the entire frontend using realistic synthetic data, frontend services, mock API contracts, persistent simulated state and functional workflows.
The frontend should be architected so that the future backend can be connected without requiring a complete redesign.
This is a real commercial product under development, not a disposable prototype.
11. Unified frontend behavior
All selected healthcare modules must share the same underlying frontend data and workflow state.
For example:
When a patient books an appointment:

* The appointment appears in the patient application.
* Reception sees the appointment.
* The assigned doctor's schedule updates.
* The OPD workspace receives the appropriate appointment information.

When reception checks in a patient:

* The patient receives a queue entry.
* The doctor sees the waiting patient.
* OPD reflects the patient's arrival.
* The patient PWA displays the queue token.

When a doctor creates a prescription:

* The prescription becomes part of the encounter.
* Authorized pharmacy staff receive the prescription work item.
* The patient's permitted medical records update.
* The patient application displays the published prescription.

When laboratory staff publish a verified diagnostic result:

* The ordering doctor receives an update.
* The report appears in the authorized patient history.
* The patient receives an appropriate notification.
* Relevant billing events become available.

When an invoice is settled:

* The outstanding balance updates.
* The patient's payment history updates.
* The cashier collection summary updates.
* The associated receipt becomes available.

Do not independently hardcode the same patient, appointment or invoice across different dashboards.
Use shared domain entities and consistent state transitions.
12. Complete patient journey
The primary outpatient journey is:
Patient registration or identification → Appointment booking or walk-in → Hospital arrival → Identity verification → QR or assisted check-in → Queue assignment → Triage and vitals where applicable → Doctor consultation → Clinical assessment → Diagnostic investigations where required → Prescription or treatment → Billing and payment → Follow-up → Updated patient history.
The inpatient journey is:
Clinical assessment → Admission recommendation → Admission request → Ward and bed assignment → Admission confirmation → Initial inpatient assessment → Care plan → Doctor rounds → Nursing observations → Medication and diagnostic orders → Treatment → Discharge preparation → Clinical discharge approval → Financial coordination → Discharge summary → Bed release → Follow-up.
These workflows are conditional rather than strictly linear.
Diagnostics, medication, billing and treatment may happen concurrently or repeat.
Emergency patients must be able to bypass routine appointment and queue processes when clinically appropriate.
13. Patient management functionality
Implement a complete patient-management experience.
Patient directory

* Patient search.
* Search by patient ID, UHID, name and permitted identifiers.
* Advanced filters.
* New patient registration.
* Existing patient identification.
* Duplicate detection.
* Patient verification.
* Patient demographic information.
* Emergency contacts.
* Facility associations.
* Insurance information.
* Profile updates.

Unified patient profile
Provide a comprehensive patient workspace containing:

* Patient overview.
* Personal information.
* Medical history.
* Visit history.
* Conditions.
* Allergies.
* Surgical history.
* Family history.
* Clinical observations.
* Medication history.
* Prescriptions.
* Diagnostic results.
* Radiology reports.
* Procedures.
* OPD encounters.
* IPD admissions.
* Discharge summaries.
* Medical documents.
* Referrals.
* Follow-up recommendations.
* Billing history.
* Consent and access history.

Longitudinal patient timeline
The patient timeline must organize relevant authorized healthcare events chronologically.
Each event should provide:

* Date and time.
* Record category.
* Facility.
* Treating professional.
* Relevant clinical context.
* Record source.
* Verification status.
* Related encounter.
* Supporting documents.

Allow filtering by facility, date, doctor, department and record category.
Distinguish clinician-verified information, external information and patient-uploaded information.
Signed clinical records should be corrected through amendments or addenda, not silently overwritten.
14. Reception and appointment workflow
The reception workspace should support fast and efficient hospital operations.
Required functionality:

* Today's appointments.
* Doctor schedules.
* Patient registration.
* Patient search.
* Existing patient verification.
* Appointment booking.
* Appointment rescheduling.
* Cancellation.
* Walk-in registration.
* Arrival confirmation.
* QR check-in.
* Queue assignment.
* Token management.
* Waitlist management.
* Patient assistance.
* Consultation status.
* Admission coordination.
* Relevant financial collections.

Reception flow:
Identify patient → Register if necessary → Locate or create appointment → Confirm department and doctor → Verify arrival → Assign appropriate queue → Notify relevant workspaces.
Support duplicate patients, unavailable appointment slots, missed appointments, doctor unavailability and other exceptions.
15. Smart QR check-in and queue management
This is a flagship TrueCare functionality.
A patient should be able to:

1. Book an appointment.
2. Arrive at the hospital.
3. Open the patient PWA.
4. Scan the hospital's QR code.
5. Identify the correct healthcare facility.
6. Verify their eligible appointment.
7. Confirm arrival.
8. Receive an assigned queue token.
9. View queue position.
10. View estimated waiting time.
11. Receive consultation-related updates.

The receptionist, assigned doctor and OPD coordinator should see the corresponding queue state.
Support:

* Camera permissions.
* Manual QR code entry fallback.
* Invalid QR codes.
* Expired codes.
* Duplicate check-in.
* Walk-ins.
* Invalid appointment.
* Missed tokens.
* Doctor unavailability.
* Queue reassignment.
* Manual verification.

Estimated waiting time must be clearly presented as an estimate.
Previous doctors can be suggested for returning patients, but must not be automatically assigned without verifying current availability and eligibility.
16. Doctor workspace
The doctor workspace must be a complete clinical workstation.
Doctor dashboard

* Today's appointments.
* Waiting patients.
* Active consultations.
* Completed consultations.
* Pending clinical documentation.
* Diagnostic results awaiting review.
* Relevant inpatient responsibilities.
* Follow-up appointments.
* Clinical alerts.

Consultation workspace
The doctor should be able to review:

* Patient identity.
* Previous visits.
* Medical history.
* Allergies.
* Chronic conditions.
* Current medications.
* Relevant diagnostic results.
* Clinical observations.
* Previous treatment history.

The doctor should be able to record:

* Chief complaints.
* History of present illness.
* Medical history.
* Vital signs.
* Physical examination.
* Clinical findings.
* Diagnosis.
* Clinical assessment.
* Treatment plan.
* Diagnostic orders.
* Prescription.
* Procedures.
* Referrals.
* Admission recommendations.
* Follow-up instructions.

Support drafts, validation, signing, completion and amendments.
Clinical decision support and AI suggestions must remain under clinician review.
Do not claim that simulated clinical alerts constitute a medically validated safety system.
17. OPD management
OPD manages the complete outpatient journey.
Required functionality:

* Department overview.
* Doctor availability.
* Appointment management.
* Walk-in patients.
* Patient queues.
* Triage.
* Vital collection.
* Consultation assignment.
* Encounter management.
* Diagnostic coordination.
* Treatment progress.
* Prescription status.
* Procedure tracking.
* Billing coordination.
* Follow-ups.
* Operational reports.

The encounter lifecycle should support:
Scheduled → Arrived → Waiting → In Consultation → Awaiting Results, if applicable → Treatment Completion → Completed.
Also support cancelled, transferred, on-hold and no-show scenarios.
Enforce appropriate status transitions instead of allowing arbitrary changes.
18. IPD management
IPD should provide a complete inpatient experience.
Admission management

* Admission requests.
* Patient verification.
* Admission assessment.
* Admission type.
* Treating doctor.
* Department assignment.
* Ward selection.
* Bed allocation.
* Admission confirmation.
* Transfer requests.

Ward and bed management

* Ward overview.
* Bed occupancy.
* Available beds.
* Reserved beds.
* Occupied beds.
* Cleaning status.
* Maintenance status.
* Patient transfer.
* Bed release.

Prevent duplicate bed allocation.
Inpatient clinical workspace

* Admission overview.
* Reason for admission.
* Diagnosis.
* Assigned care team.
* Care plan.
* Doctor rounds.
* Nursing observations.
* Vital signs.
* Medication orders.
* Medication administration records.
* Diagnostics.
* Procedures.
* Clinical notes.
* Treatment progress.
* Dietary instructions.
* Interim charges.
* Discharge readiness.

Discharge management

* Discharge initiation.
* Clinical clearance.
* Pending order review.
* Medication reconciliation.
* Discharge prescription.
* Discharge summary.
* Financial coordination.
* Follow-up instructions.
* Admission closure.
* Bed release.

Clinical discharge and financial settlement must remain separate states, with appropriate exception handling.
Update the patient's history and PWA when authorized discharge information is published.
19. Relevant laboratory, diagnostics and pharmacy functionality
These modules are necessary dependencies of the core patient journey.
Laboratory and diagnostics
Doctor creates order → Diagnostic worklist → Sample collection or imaging → Result preparation → Review → Verification → Publication → Doctor notification → Patient record update → Billing event.
Distinguish preliminary, verified, published and amended reports.
Pharmacy
Doctor issues prescription → Pharmacy worklist → Prescription review → Availability verification → Full or partial dispensing → Medication charges → Dispensing history → Patient record update.
Support unavailable medication, partial dispensing and authorized adjustments.
Pharmacy personnel must not silently modify signed prescriptions.
20. Billing and financial workflows
Billing must be interconnected with chargeable healthcare events.
Required functionality:

* Consultation charges.
* OPD procedure charges.
* IPD charges.
* Room and bed charges.
* Nursing charges.
* Diagnostics.
* Pharmacy.
* Service packages.
* Deposits.
* Advances.
* Discounts.
* Configurable taxes.
* Insurance.
* TPA information.
* Invoice generation.
* Itemized invoices.
* Partial payments.
* Outstanding balances.
* Payment receipts.
* Refunds.
* Credit adjustments.
* Final settlements.
* Transaction history.
* Daily collections.
* Cashier reconciliation.

Charges should originate from shared healthcare events rather than being independently recreated in every module.
Prevent duplicate charging.
Maintain historical invoice and payment records.
Use configurable currency and regional formatting, with INR as a suitable initial default.
All payments remain simulated during frontend implementation.
Do not collect real payment credentials or transmit actual funds.
21. Patient application — extremely important UI/UX direction
The patient-facing application will be a Progressive Web Application.
We want the patient application to achieve the visual quality and interaction experience of a premium native iOS application.
Our primary design references are:

* Apple Health for iOS.
* Apple Fitness for iOS.
* Apple Human Interface Guidelines.

Official references:
https://www.apple.com/ios/health/
https://www.apple.com/ios/fitness/
https://developer.apple.com/design/human-interface-guidelines/
Study their actual current application screenshots, visual design, navigation, interaction patterns and information hierarchy when reference research is required.
Do not simply create another mobile dashboard with rounded cards.
We want a high-fidelity native iOS-like healthcare experience.
Critical distinction
We are adopting Apple Health and Apple Fitness UI/UX design principles, not their product features.
TrueCare is a connected healthcare management application, not a fitness application.
Do not introduce:

* Step tracking.
* Calorie counting.
* Workout tracking.
* Exercise routines.
* Fitness goals.
* Activity streaks.
* Artificial wellness scores.
* Apple Watch functionality.

Unless separately requested and approved in the future.
All screens must contain TrueCare's actual healthcare features.
For example:

* Apple Health Summary becomes TrueCare Patient Summary.
* Health highlights become clinical updates.
* Health categories become medical record categories.
* Historical health data becomes longitudinal patient history.
* Fitness progress visualization becomes meaningful care-task or appointment progress.
* Health sharing becomes patient-authorized record sharing.
* Native charts become clinical measurement trends where appropriate.

Do not introduce a numerical recovery score or medical progress percentage without a valid clinical basis.
22. Patient PWA navigation
The proposed primary navigation consists of four tabs:
Summary
The personalized patient home experience.
Contains:

* Upcoming appointment.
* Active hospital visit.
* Live queue.
* Recent clinical updates.
* New laboratory reports.
* Current prescriptions.
* Follow-up reminders.
* Outstanding bills.
* Pinned medical records.
* Relevant clinical measurements.
* Notifications.

Records
The patient's complete accessible healthcare history.
Contains:

* Medical history.
* Visit history.
* Conditions.
* Allergies.
* Prescriptions.
* Clinical measurements.
* Laboratory reports.
* Radiology reports.
* Procedures.
* Immunizations.
* Hospital admissions.
* Discharge summaries.
* Uploaded documents.

Care
The patient's current and future healthcare journey.
Contains:

* Hospital selection.
* Doctor discovery.
* Doctor profiles.
* Appointment booking.
* Appointment management.
* QR check-in.
* Live queue.
* Active OPD journey.
* Active hospital admission.
* Inpatient care information.
* Discharge information.
* Follow-up management.

Sharing
Patient-controlled record-sharing functionality.
Contains:

* Incoming record access requests.
* Requesting institution information.
* Record categories.
* Sharing purpose.
* Consent duration.
* Active sharing permissions.
* Rejection.
* Revocation.
* Sharing history.
* Authorized family and caregiver access.

Profile, settings, notifications and payments should be accessible through appropriate contextual navigation.
The four-tab navigation is the current preferred direction. Inspect the existing application before deciding whether any structural refinement is necessary.
23. Complete patient PWA screen inventory
The expected patient experience includes approximately 50 logical screen types.
Authentication and onboarding

* Welcome.
* Sign-in.
* Verification.
* Profile setup.

Summary

* Patient home.
* Notifications.
* Pinned record customization.

Appointments

* Appointment list.
* Hospital selection.
* Department selection.
* Doctor selection.
* Doctor profile.
* Date and time selection.
* Appointment confirmation.
* Appointment details.

Hospital arrival

* QR scanner.
* Arrival confirmation.
* Live queue.
* Care journey progress.

Patient history

* Medical records overview.
* Longitudinal medical timeline.
* Encounter details.
* Conditions.
* Allergies.
* Clinical measurements.

Diagnostics

* Reports list.
* Laboratory result details.
* Imaging report details.
* Document preview.

Prescriptions

* Medication list.
* Prescription details.
* Medication schedule.

Inpatient care

* Active admission.
* Care plan.
* Admission history.
* Discharge summary.

Billing

* Bills.
* Invoice details.
* Payment selection.
* Simulated payment result.
* Receipts.

Documents

* Document list.
* Document upload.
* Document details.

Sharing

* Incoming access requests.
* Access request details.
* Active sharing permissions.
* Sharing history.

Account

* Patient profile and settings.
* Family and dependent access.

The count is a proposed logical inventory, not a requirement to create 50 independent Angular routes.
Use reusable detail templates, nested navigation and native-style sheets where appropriate.
24. Patient PWA visual design system
The patient application should feel polished, minimal, personal, intuitive and native.
Visual principles

* Native system typography.
* Large iOS-style page titles.
* Clear information hierarchy.
* Soft neutral grouped backgrounds.
* White or dark-mode content surfaces.
* Consistent rounded cards.
* Grouped lists.
* Subtle separators.
* Contextual chevrons.
* Native-style search.
* Semantic health-category colors.
* Comfortable whitespace.
* Minimal visual noise.
* Refined iconography.
* Native-style bottom navigation.
* Bottom sheets.
* Contextual menus.
* Smooth page transitions.
* Touch-friendly interactions.
* Light and dark appearance.
* Appropriate use of translucent materials.

Suggested initial design tokens:

* Large titles: approximately 34px.
* Body typography: approximately 15–17px.
* Standard page margins: 16–20px.
* Minimum practical touch target: 44px.
* Card radius: approximately 12–20px.

Treat these as implementation starting points, not rigid copies of Apple's specifications.
Use native system font stacks without redistributing proprietary fonts.
Maintain TrueCare's identity.
Do not create an imitation Apple product or reuse Apple branding.
Avoid

* Generic admin dashboard appearance.
* Excessive cards.
* Excessive gradients.
* Random decorative illustrations.
* Marketing banners.
* Unnecessary glassmorphism.
* Excessive badges.
* Overly decorative charts.
* Desktop tables compressed into mobile layouts.
* Generic Material Design styling for the patient experience.
* Fake iPhone status bars.
* Fake Dynamic Island.
* Device bezels rendered inside the application.

We want the experience to feel native when installed on an actual device.
25. Hospital staff UI/UX direction
Hospital staff workspaces must use a separate enterprise clinical design language.
Relevant product and design references include:

* Epic Systems.
* Oracle Health.
* athenahealth.
* Doctolib.
* GE HealthCare.
* Siemens Healthineers.

For broader enterprise design quality, relevant references include:

* Apple.
* Linear.
* Stripe.
* Vercel.

Use these references for design principles and quality benchmarks, not direct product copying.
Hospital workspaces must prioritize:

* Clinical productivity.
* Fast task completion.
* Appropriate information density.
* Structured worklists.
* Clear data hierarchy.
* Persistent patient context.
* Efficient tables.
* Powerful filtering.
* Keyboard-friendly workflows.
* Contextual actions.
* Accessible clinical forms.
* Consistent workflow statuses.
* Professional typography.
* Restrained color usage.

Prefer clean white or neutral surfaces, navy or charcoal typography and a restrained TrueCare brand accent.
The interface should feel like a mature enterprise healthcare product.
Do not make hospital workspaces look like consumer mobile apps.
Do not prioritize decorative dashboard cards over actual hospital workflows.
26. Role-based workspaces
TrueCare should support the following logical role experiences.
Platform roles

* Platform administrator.
* Customer success.
* Platform operations.
* Integration administrator.
* Partner care.
* Partner laboratory.
* Network administrator.

Hospital administration roles

* Hospital executive.
* Hospital administrator.
* Medical director.
* Quality manager.
* Department administrator.
* HR manager.
* Inventory and procurement staff.
* Patient CRM and marketing staff.

Clinical and operational roles

* Receptionist.
* Clinician.
* OPD coordinator.
* Admissions coordinator.
* Ward physician.
* Covering physician.
* Ward nurse.
* Relief nurse.
* Emergency staff.
* ICU staff.
* Theatre staff.
* Laboratory staff.
* Radiology staff.
* Pharmacy staff.
* Billing staff.
* Cashier.
* Insurance and TPA staff.
* Medical records staff.

Patient roles

* Patient.
* Authorized caregiver.
* Authorized dependent or family access.

These are logical workspaces, not necessarily separate applications.
Use existing account mappings and role structures when inspecting the repository.
One user may possess multiple authorized roles.
Navigation, visible information and available actions must respond to the current role, organization, facility and subscription entitlements.
27. Consent and cross-hospital frontend workflow
Simulate a complete connected patient-record journey.

1. A patient visits a new healthcare institution.
2. The institution identifies the patient.
3. A treating professional requests relevant historical records.
4. The patient receives a request in the PWA.
5. The patient reviews the institution, requested information and purpose.
6. The patient approves, rejects or restricts the request.
7. The approved records become available to the authorized requesting user.
8. Access activity is recorded.
9. The patient can revoke authorization.
10. Future access is restricted according to the updated consent state.

Support:

* Pending requests.
* Approved requests.
* Rejected requests.
* Partially approved requests.
* Expired requests.
* Revoked permissions.
* Limited access duration.
* Restricted record categories.
* Unavailable external records.
* Identity matching conflicts.

All authorization is simulated in the current frontend phase.
True security enforcement will require future backend implementation.
28. Multi-tenancy and subscription functionality
The platform should provide configurable organization and facility experiences.
Simulated administration flow:
Create organization → Configure subscription → Activate facilities → Enable applicable modules → Configure departments → Assign users → Configure roles → Apply permissions → Activate organization.
Support:

* Multiple tenants.
* Multiple facilities.
* Facility-specific configuration.
* Subscription-based modules.
* Role-based navigation.
* Action-level permissions.
* Tenant-scoped data.
* Facility-scoped worklists.
* Patient-specific access.
* Consent-aware visibility.

A clinic without IPD entitlement must not see IPD functionality.
A user without billing permissions must not perform financial operations.
A receptionist must not automatically have unrestricted access to sensitive clinical information.
Implement frontend route guards and simulated service-level checks.
Do not describe frontend-only authorization as production-grade tenant isolation.
29. Frontend architecture
Preserve the current Angular project and architecture wherever suitable.
The architecture should provide separation between:

* Application shell.
* Feature workspaces.
* Shared components.
* Design tokens.
* Domain models.
* DTOs.
* API interfaces.
* Feature services.
* Mock repositories.
* State management.
* Authentication abstractions.
* Role and permission handling.
* Tenant and facility context.
* Workflow rules.
* PWA infrastructure.
* Automated testing.

Use strict TypeScript typing, Angular reactive forms, appropriate Angular state mechanisms and lazy-loaded routing where suitable.
Use Angular Signals, RxJS or the project's existing state architecture according to actual requirements.
Avoid unnecessary framework migrations, libraries and architectural complexity.
The frontend must not depend on independent hardcoded datasets for every dashboard.
30. Shared frontend domain entities
Maintain consistent shared entities for:

* Organization.
* Tenant.
* Facility.
* Department.
* User.
* Role.
* Permission.
* Patient.
* Practitioner.
* Appointment.
* Queue entry.
* Encounter.
* Clinical note.
* Diagnosis.
* Observation.
* Prescription.
* Medication order.
* Diagnostic order.
* Diagnostic result.
* Admission.
* Ward.
* Bed.
* Nursing observation.
* Treatment plan.
* Discharge summary.
* Charge.
* Invoice.
* Payment.
* Refund.
* Medical document.
* Consent.
* Notification.
* Audit event.

Every entity must have appropriate identifiers and relationships.
The same patient identifier should connect related appointments, encounters, prescriptions, reports, admissions and invoices.
Dashboard metrics should be derived from shared records rather than maintained as unrelated hardcoded numbers.
31. Mock APIs and frontend data behavior
We are implementing realistic frontend functionality without a backend.
Mock services must simulate:

* Asynchronous requests.
* Response latency.
* Validation.
* Search.
* Filtering.
* Sorting.
* Pagination.
* Data creation.
* Data updates.
* Status transitions.
* Permission checks.
* Error responses.
* Empty states.
* Loading states.
* Workflow conflicts.

Use persistent synthetic data where appropriate.
IndexedDB or existing suitable browser persistence mechanisms may be used.
Support same-origin cross-tab updates where technically appropriate.
Maintain a controlled way to reset synthetic test fixtures.
Do not claim that browser-local mock data provides actual synchronization between separate physical devices.
Prepare typed API contracts for future Spring Boot integration.
Use synthetic data only.
Do not introduce actual patient records or personal medical information.
32. PWA technical requirements
The patient PWA should support:

* Installable application experience.
* Web app manifest.
* Existing TrueCare application icons.
* Standalone display mode.
* Application shell caching.
* Service worker lifecycle.
* Application update handling.
* Offline connectivity feedback.
* Network recovery.
* Mobile viewport handling.
* Safe-area insets.
* Camera permission handling.
* QR scanning where supported.
* Manual QR entry.
* Responsive layouts.
* Light and dark appearance.
* Accessible interactions.
* Reduced-motion preferences.

Do not cache sensitive clinical API responses or real authentication secrets through the service worker.
Do not claim that a standard web PWA can directly access Apple HealthKit or unsupported native device functionality.
Design for:

* Small iPhones.
* Standard iPhones.
* Large iPhones.
* Android devices.
* Tablets.
* Desktop browsers.
* Installed standalone PWA mode.

The visual experience should resemble a native application without requiring fake device elements.
33. AI and healthcare intelligence direction
Future AI capabilities include:

* Patient assistance.
* Appointment assistance.
* Medical history summarization.
* Clinical documentation drafting.
* Document categorization.
* Medical report organization.
* Queue forecasting.
* Appointment optimization.
* Operational analytics.
* Bed occupancy forecasting.
* Billing anomaly identification.
* Patient engagement assistance.
* Administrative workflow coordination.
* Agentic AI for authorized operational tasks.

During the current frontend-only phase, these experiences may be represented through appropriate simulated responses.
Do not implement production AI services.
Do not claim clinical validation.
Do not allow simulated AI to independently diagnose patients, prescribe medication or finalize clinical decisions.
34. Product quality expectations
TrueCare is intended to become a commercial-grade product.
Do not make it look or behave like:

* A student project.
* A hackathon application.
* A generic dashboard template.
* A basic CRUD application.
* A collection of disconnected mock screens.
* A temporary prototype.
* A generic AI-generated UI.

Every visible control must have an appropriate purpose.
Every applicable button, menu, link, form, filter, modal and workflow must function.
Support:

* Loading states.
* Empty states.
* Validation.
* Errors.
* Confirmation.
* Feedback.
* Permission restrictions.
* Responsive behavior.
* Accessibility.
* Workflow exceptions.

Do not display development terminology such as Demo, Mock Dashboard, Prototype or Coming Soon within operational product screens.
However, the development documentation and relevant test environment must accurately disclose that the data and integrations are simulated.
Do not fabricate successful real payments, real integrations or clinically validated outcomes.
35. Mandatory end-to-end frontend scenarios
The product should eventually pass the following functional scenarios.
Scenario A — New outpatient
Register patient → Book appointment → Check in → Assign queue → Consultation → Prescription → Invoice → Simulated payment → Patient history update.
Scenario B — Returning patient
Identify existing patient → Review medical history → Book consultation → Complete treatment → Preserve historical continuity.
Scenario C — Diagnostic investigation
Doctor creates order → Laboratory processes order → Result verification → Result publication → Doctor notification → Patient records → Billing.
Scenario D — Inpatient journey
Admission request → Bed allocation → Admission → Doctor rounds → Nursing observations → Treatment → Discharge → Billing → Discharge summary → Bed release.
Scenario E — Cross-hospital sharing
External institution requests records → Patient reviews request → Approves limited access → Authorized records become visible → Patient revokes access.
Scenario F — Patient PWA
Book appointment → Scan hospital QR → Check in → Track queue → View clinical updates → Access reports → Review prescription → View invoice → Simulated payment.
Scenario G — Multi-tenant configuration
OPD-only clinic cannot access disabled IPD modules. Users cannot access unauthorized facilities or perform restricted actions within the simulated permission model.
Scenario H — Exception management
Handle duplicate registration, invalid QR codes, appointment conflicts, unavailable beds, unavailable medication, invalid consent, failed payments and offline connectivity.
36. Development roadmap
Our recommended frontend implementation sequence is:
Phase 1 — Existing repository assessment
Understand existing functionality, architecture, dashboards, routes, design system, state management and development gaps.
Phase 2 — Shared patient foundation
Complete shared frontend data, patient identity, patient profile and longitudinal medical history.
Phase 3 — Reception and appointments
Complete reception, appointments, QR check-in and smart queue.
Phase 4 — Doctor and OPD
Complete consultation, clinical history, prescriptions, referrals and outpatient workflows.
Phase 5 — Diagnostics and pharmacy
Implement the relevant connected order, report and dispensing workflows.
Phase 6 — IPD
Complete admissions, wards, beds, nursing, inpatient care and discharge.
Phase 7 — Billing
Connect healthcare events with invoices, payments, receipts and financial coordination.
Phase 8 — Patient PWA
Complete the premium native iOS-inspired patient experience and connect it to the shared healthcare workflows.
The PWA design system can be developed in parallel, but its final functional integration should be validated against the completed shared workflows.
Phase 9 — Connected records
Complete patient consent, external access requests and simulated record exchange.
Phase 10 — Quality assurance
Validate functional completeness, UI/UX, responsiveness, accessibility, performance and regression safety.
37. Design and development validation
When implementation begins, inspect actual running screens and workflows.
Do not rely only on code generation or theoretical design descriptions.
Validate representative viewport widths such as:

* 375px.
* 390px.
* 430px.
* 768px.
* 1024px.
* 1440px.

Evaluate:

* Typography.
* Spacing.
* Alignment.
* Visual hierarchy.
* Information density.
* Component consistency.
* Navigation.
* Interaction behavior.
* Touch targets.
* Accessibility.
* Color contrast.
* Dark mode.
* Responsiveness.
* Performance.
* Clinical information organization.
* Workflow completeness.
* Data consistency.

Target WCAG 2.2 AA accessibility practices.
Document any remaining gaps rather than claiming compliance without verification.
38. How I expect you to work with me
For every future product-related request:

1. Understand the requirement within the complete TrueCare ecosystem.
2. Consider how the requirement affects related modules and roles.
3. Preserve valuable existing implementation.
4. Identify missing or conflicting requirements.
5. Recommend improvements where they create meaningful product value.
6. Avoid unnecessary complexity.
7. Consider healthcare workflow accuracy.
8. Maintain enterprise-level UI/UX standards.
9. Keep the current frontend-only scope in mind.
10. Distinguish confirmed requirements from your proposed enhancements.
11. Do not independently change important product decisions.
12. Do not silently remove existing functionality.
13. Use evidence and authoritative references when researching clinical, legal or interoperability requirements.
14. Do not invent product completion status.
15. Explain implementation limitations honestly.

I expect you to actively identify product gaps, improve workflow quality and challenge poor design decisions where appropriate.
Do not simply agree with every idea.
Think like a product owner, healthcare specialist and enterprise engineering leader responsible for delivering a commercially competitive product.
39. Non-negotiable requirements

* Product name is TrueCare.
* The product is a configurable multi-tenant healthcare SaaS.
* The current implementation is frontend only.
* Angular is our existing frontend technology.
* Java Spring Boot is our future backend direction.
* Preserve the existing project.
* Do not start a new project unnecessarily.
* Patient history is a flagship product capability.
* Smart QR check-in and queue management are flagship capabilities.
* Patient-authorized cross-hospital record sharing is a flagship capability.
* Existing healthcare system interoperability is a major product pillar.
* All core dashboards must be functionally interconnected.
* The patient PWA must follow a premium native iOS Health and Fitness-inspired design language.
* Apple design patterns must be mapped to TrueCare healthcare features.
* Do not add unrelated fitness functionality.
* Hospital staff workspaces require enterprise clinical UI/UX.
* Use realistic synthetic data.
* Avoid dead buttons and disconnected workflows.
* Maintain clinical oversight and consent boundaries.
* Do not present simulated functionality as real production infrastructure.
* Do not implement backend services until explicitly instructed.

40. Your first assignment — understand the product
For now, do not create code, redesign screens or modify the project.
First, process this entire specification and establish a complete understanding of TrueCare.
Respond with the following:
A. Product understanding
Explain in your own words:

* What TrueCare is.
* What problems it solves.
* Who its customers and users are.
* What differentiates it from traditional healthcare management products.
* How the complete ecosystem functions.

B. Functional understanding
Explain:

* The complete patient journey.
* The outpatient journey.
* The inpatient journey.
* The medical history functionality.
* The smart QR check-in workflow.
* The role of patient consent.
* The connected healthcare ecosystem.
* How healthcare modules interact.

C. Frontend understanding
Explain:

* Our current frontend-only development strategy.
* How all dashboards should share data and workflow states.
* How the existing project should be extended.
* How simulated services should work.
* How we prepare for future backend integration without implementing it now.

D. UI/UX understanding
Explain:

* The distinction between patient PWA and hospital staff experiences.
* How you interpret the Apple Health and Fitness design reference.
* How you will map Apple UI/UX principles to TrueCare features.
* How you will avoid unrelated fitness features.
* How you will achieve premium enterprise healthcare design.

E. Product gap assessment
Identify any:

* Missing product requirements.
* Unclear operational workflows.
* Functional dependencies.
* Product risks.
* Usability concerns.
* Healthcare privacy concerns.
* Frontend limitations.

Clearly distinguish your proposed enhancements from existing confirmed requirements.
F. Development readiness
Explain your recommended approach to understanding the existing repository and preparing for future development tasks.
Do not claim that you have inspected the repository unless you have actually accessed it.
G. Context retention
Use this specification as the authoritative working product context throughout this project.
If persistent project instructions or repository documentation are available, recommend an appropriate method to preserve this context for future sessions.
If future requests conflict with this specification, identify the conflict and establish which requirement takes priority before making significant changes.
Your immediate task is to understand TrueCare comprehensively.
Wait for my next specific development instruction before starting implementation.

