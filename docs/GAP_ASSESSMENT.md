# Gap assessment against the master specification, 11 December 2026

Source: [product context](PRODUCT_CONTEXT.md). Method: route and workspace register, `FRONTEND_IMPLEMENTATION_STATUS.md`, source search and screenshots of the evaluation workspace. A source search that finds nothing is evidence of absence, not proof.

## In place

36 dashboard routes with partial workflows over one shared local data store. Booking, QR check-in, queue, consultation, prescription, laboratory, radiology, pharmacy, admission to discharge, billing, consent for released records, role and entitlement guards.

## Gaps, in the order of spec section 36

| Phase | Gap                                                                                                                               |
| ----- | --------------------------------------------------------------------------------------------------------------------------------- |
| 2     | Staff patient record shows demographics only. No unified, role-aware profile or timeline from the registry.                       |
| 2     | Family history, immunizations and advanced timeline filters are missing.                                                          |
| 3     | No no-show state or missed-token follow-up for appointments.                                                                      |
| 3     | Walk-in registration is not one guided flow; duplicate detection relies on the issued code.                                       |
| 4     | No triage and vitals step before consultation. No referral from a consultation. No amendments to signed notes.                    |
| 5     | No amended-report flow or numerical result authoring.                                                                             |
| 6     | No medication administration record, diet instructions or medication reconciliation at discharge.                                 |
| 7     | No deposits or advances, discounts, configurable tax, or staff-printed receipts. Several inpatient charge sources are not billed. |
| 8     | Four-tab navigation done. Caregiver views and some detail screens remain partial.                                                 |
| 9     | Partial approval, category-level restriction and external import are missing.                                                     |
| 10    | Several `FRONTEND_IMPLEMENTATION_STATUS.md` acceptance items are open. Physical-device PWA checks are not done.                   |

## Cannot be closed in the frontend

Cross-device synchronisation, real authorization and tenant isolation, push delivery, payments and live interoperability.

## Decisions for the product owner (proposals, not requirements)

Identity merge rules; emergency (break-glass) access; consent per record or per category; applicable Indian rules (DPDP Act, ABDM); tax and package billing rules.

## Update, 11 December 2026

Closed since the table above: guided walk-in with duplicate warning and a front desk; nurse triage; specialist referrals; addenda to signed notes; measured laboratory values and amended reports; inpatient diet, medication administration record and discharge reconciliation; discounts, advances and printable bills.

Still open:

- A registry-wide patient timeline for staff other than the treating clinician (clinicians now have timeline, family history and immunizations for their own patients).
- Configurable tax (needs the owner's GST rules). Given medicine doses are billed at discharge; other inpatient services are added from a synthetic tariff.
- Standing consent that covers future records of a category. Sharing all current records of one type, several records under one consent and naming an outside provider on an upload are done; a live exchange with an outside system is not.
- Remaining caregiver views, physical-device PWA checks, screen reader testing.
