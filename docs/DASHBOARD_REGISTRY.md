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
