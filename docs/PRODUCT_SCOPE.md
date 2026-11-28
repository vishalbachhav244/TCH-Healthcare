# Product scope

[Enterprise frontend brief](ENTERPRISE_FRONTEND_BRIEF.md) is the sole product specification. This workspace begins from newly generated Angular files. The brief lists 36 dashboard IDs and references baseline counts of 28 modules, 137 screens and 171 requirements. The individual baseline screen and requirement identifiers are absent from the brief. Only routes and workflow portions implemented here are counted in the register.

Current scope covers platform administration, patient access, clinical governance, inpatient and acute care, diagnostics, pharmacy, patient billing and insurance, daily reconciliation, inventory and procurement, workforce, biomedical engineering, hospital support, patient transport, CRM, marketing, enterprise reporting, synthetic documentation review, and the patient portal. The [dashboard registry](DASHBOARD_REGISTRY.md) records the remaining responsibilities.

## Earlier catalogue reconciliation

The parent workspace contains an earlier prototype and its own handoff catalogue with 28 modules, 137 screen entries and 171 requirements. The enterprise app has 36 named dashboards and 65 locally inventoried screens or work areas. The earlier inventory provides candidate acceptance cases. The enterprise brief does not bind its baseline counts to those earlier IDs. Establish each match before counting it toward enterprise requirements. [Enterprise screen inventory](SCREEN_INVENTORY.md)

Use this area map to assign the reconciliation. Dashboard references show where to review a candidate. A route being present does not establish item-level coverage.

| Earlier catalogue areas | Where to check in the enterprise app |
| --- | --- |
| PLATFORM, AUTH, CHAIN | D01–D03, D05 and shared session and account settings |
| PATIENT, SCHEDULE, QUEUE, OPD, PHR | D09–D13, D04 and public booking, kiosk and display |
| IPD, NURSING, ER, ICU, OT | D14–D19 and related support and transport in D31–D32 |
| LAB, RAD, PHARM | D20–D22, plus dependent Blood Bank and equipment handoffs in D23 and D30 |
| BILLING, FIN, TPA | D24–D26 and patient bills in D12 |
| INV, WORKFORCE, OPS | D27–D32 and workforce access in D01 |
| QUALITY, CRM, ANALYTICS, AI | D06–D08 and D33–D36 |
| EXCHANGE | D04 and patient record sharing in D12 |
| TELE | Earlier telemedicine scope includes virtual booking, identity and consent, a time-bound visit entry, encounter and follow-up. The enterprise app has no dedicated virtual-visit route. Confirm where telemedicine belongs in the product scope before assigning its screen and workflow acceptance. |

Before product acceptance, map each applicable earlier row to a local screen, dashboard and workflow, then mark evidenced, pending or outside the approved frontend scope with a reason. Add missing routes, actions and negative scenarios to the appropriate checklist. Confirm the source revision and product scope for unmatched rows before reporting exact screen or requirement coverage. [Dashboard audit](DASHBOARD_REGISTRY.md#dashboard-completion-audit) · [Workflow audit](WORKFLOW_SPECIFICATIONS.md#connected-workflow-completion-audit)
