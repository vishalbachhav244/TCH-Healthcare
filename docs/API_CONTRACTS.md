# API contracts

The evaluation adapter handles `/api/v1/*` through Angular HttpClient. [OpenAPI](openapi.yaml) describes the operations currently handled. The adapter accepts an opaque bearer token and, for facility requests, `X-Facility-Id`. Command responses include an entity ID and a pass only on approved issuance commands.

`GET /portal/measurements` returns the facility day and stored synthetic readings for the session's own patient at the selected facility. It requires patient portal access and filters by tenant, facility, patient and current day. Other patient IDs in the query and family links confer no additional access. A patient without readings receives an empty array. Blood pressure returns paired systolic and diastolic values. The portal computes date ranges and averages from the response. **DEMO ONLY — backend will enforce.** [OpenAPI](openapi.yaml)

`GET /clinical/measurements?encounterId=…` verifies the clinician’s encounter assignment, linked appointment, facility and tenant. It adds the patient’s scoped synthetic measurements and observations from signed visits at the same facility. Released readings identify their source. Drafts stay in the visit chart. **DEMO ONLY — backend will enforce.** [OpenAPI](openapi.yaml)

`GET /appointments/summary`, `GET /queue/summary` and `GET /clinical/summary` return counts for the requested `day` independently of search, filters and pagination. They use their corresponding workspace access checks. The clinical summary is limited to the signed-in clinician’s assignment. Queue waiting time uses the median from arrival to first call and reports the sample count. **DEMO ONLY — backend will enforce.** [OpenAPI](openapi.yaml)

The appointments, queue, clinical and laboratory worklists use zero-based offsets and a 12-row page. Patient search and booking options return at most 35 matches. Billing and other scopes use the endpoint-specific limits described in the contract. 400-series responses include a plain-language message. Stale admission and result writes, double booking, replayed passes and duplicate payments return 409.

Facility-local dates are ISO calendar days in Asia/Kolkata. Appointment times are 24-hour local strings. Current event timestamps are epoch milliseconds. Money uses integer INR minor units.

Discharge summary commands check the admission, team and draft versions. The portal and Admissions can read a summary after release. Inpatient charge list and detail responses expose the admission account and its bed charges. Invoice creation uses the frozen ledger, requires acknowledgement for partial coverage and returns 409 if the admission already has an invoice.

Imaging writes check the assigned encounter or the applicable technician and reviewer scope. Modality and patient conflicts return 409. Ordering clinician and portal responses include the report summary after the reviewer releases it. Blood component commands verify the active admission and current versions. Reserve and issue validate facility, component, expiry and custody.

Pharmacy receipts, supplier returns and patient returns record a facility-scoped stock movement. Reference codes are case-insensitive. Receipt and return quantities are positive whole numbers at the command boundary. The ledger records direction and quarantine separately. Billing and portal responses expose credited and review amounts. Local settlement captures the remaining unpaid balance after credits.

The Finance API groups patient and payer payments by posting day and subtracts posted refunds. A medication return review accepts one decision. Collection close compares the counted amount with the current ledger and blocks additional patient, payer or refund postings to the closed day. Insurance commands check facility, invoice, patient, policy date and claim version. Payer settlement posts the approved share. Billing responds with an insurance hold while a claim is open.

Stores records requisitions and batch receipts. Procurement approves or rejects the current requisition and can issue one purchase order with a compatible facility supplier. A receipt validates the current order version, in-date batch and remaining quantity in the same transaction as the stock movement. Count adjustments require the expected lot balance and a unique facility reference.

Workforce returns active facility staff and the roster for the selected IST day. Scheduling requires the current membership version. An overlap, a changed assignment or an invalid attendance transition returns 409. Biomedical returns facility assets and their scoped maintenance orders. Order creation and release change asset availability atomically. Linked rooms that are out of service return 409 for imaging booking or acquisition attempts.

Hospital Support reads ward locations and facility work requests. Task writes validate the current version and an eligible state transition. Housekeeping completion releases the linked bed atomically. The legacy Admissions bed release updates the same task when one is active.

Patient Transport returns a facility-scoped trip queue, eligible active admissions and available units. Requesting a trip validates the admission version. Dispatch validates the unit and pickup. Conflicting unit reservations, changed pickups and invalid transitions return 409. Completing handoff releases the unit. Bed transfer and discharge commands return 409 during an active transit.

CRM worklists filter by facility and assignee. Coordinators can search existing tenant patients and assign active agents. Booking reuses appointment availability and returns the enquiry ID. Marketing returns source totals and current audience counts. Campaign changes require the current draft version and an eligible opt-in count for simulation. The patient’s facility preference writes use optimistic versions. Platform can suspend both staff workspaces with the engagement entitlement.

Analytics returns daily and specialty totals for the selected facility. It validates the report end and window, verifies tenant relationships and calculates collections from facility invoice postings. Automation returns the policy and usage to both authorized roles. Supervisors see status timestamps. Clinicians see their own draft records and eligible signed sources. Generation checks policy, quota and active duplicates in one transaction. Review requires the current draft version and current source assignment.

Patient document reads validate subject, facility and version. Upload compares the requested format and sample bytes to the evaluation catalogue. The clinician release command validates the assigned signed visit. Consent accepts either the existing laboratory reference or a patient document reference. Recipient retrieval returns the approved preview and evaluates source availability again. Source withdrawal invalidates an open recipient preview through the exchange refresh event.

The owner can grant appointments and documents independently for 24 hours or 7 days. Grant changes require the current relationship version. Family requests apply the selected facility, tenant and live permission before reading care data. Booking uses the shared availability checks. Delegated passes are issued separately and become invalid when access expires, the grant changes, or the appointment version changes. Reception uses the same facility, date and replay checks as for patient-issued passes.

The anonymous directory returns public facility labels, published clinicians and available time strings. Public booking requires an eligible patient session and rechecks the publication setting, facility, clinician, date and slot. The kiosk accepts an opaque pass for the current day at a facility with kiosk access. It checks the pass and allocates one queue ticket in the same transaction. Its receipt contains the token number only. The platform can change directory and kiosk settings independently using the current facility configuration version.

Patient registration validates the selected facility and invitation, creates a synthetic patient and a separate account, claims the invitation and issues a session in one transaction. Account IDs that are already reserved and previously used invitations return 409. Projected patient sessions expose the account’s own patient ID. Camera scanning decodes frames inside the browser, then submits only the opaque pass through the existing arrival command.

Record sharing lists released laboratory reports, imaging reports, discharge summaries and available patient documents with their current versions. The new imaging and discharge grant requests require the selected version. A changed version returns 409. Legacy laboratory and document requests may omit the version and continue to pin the current available source at approval. Retrieval and request status recheck the source version, tenant, facility and clinical relationship. Imaging previews contain the reviewed report summary. Discharge previews contain the care course, destination, follow-up, dates and signature. The shared discharge payload omits patient identity and bed or ward allocation.

## Enrollment invitations

`GET /patients/invitations` returns enrollment availability and up to 25 history entries for the selected facility. `POST` issues a single-use code for 24 hours or seven days. Issuance requires an active facility with public discovery enabled. `PATCH` revokes an available invitation by its opaque reference. Public registration verifies expiration and revocation in the transaction that claims the invitation. [OpenAPI](openapi.yaml)

## Family profile matching

`POST /portal/family-code` issues one 24-hour code for a signed-in caregiver at the selected facility and replaces their previous code there. `POST /portal/family-relationships` redeems that code and records the caregiver relationship selected by the patient. Used, expired and other-facility codes return 404. Self-links and duplicate links return 409. Linking leaves appointment and document access inactive until the patient explicitly grants those permissions. [OpenAPI](openapi.yaml)

## Patient notifications

`GET /portal/notifications` returns the signed-in patient’s appointment and released report updates for the selected facility, newest first. `PATCH` with `action: read` and an update `id` acknowledges one item. `action: read-all` acknowledges all updates visible at the time of the command. Both return the updated list and retain existing read timestamps. An unknown or inaccessible update ID returns 404. The evaluation delivers these updates only within the portal. [OpenAPI](openapi.yaml)

`GET /portal/notification-preferences` returns the patient’s in-app category settings at this facility. The initial settings enable appointments and reports at version 0. `PATCH` accepts both Boolean choices and the current version, then returns the saved choices and the next version. A stale version returns 409. Hidden updates are excluded from the inbox and read commands. Re-enabling a category restores its history and original read timestamps. [OpenAPI](openapi.yaml)

## Patient document batches and demo payments

`POST /portal/documents/batch` accepts one to five exact TrueCare PDF or TXT samples. It returns document IDs in input order. An invalid file returns 422 and a duplicate returns 409. The transaction commits only after every file is valid. The available catalogue includes referral, preparation, external report, vaccination record and coverage card scenarios. [OpenAPI](openapi.yaml)

`POST /portal/payments` requires the patient’s invoice ID and the displayed outstanding amount in minor units. It records one local payment and returns a receipt. It rejects a changed or settled balance, pending insurance or a closed collection day with 409. `GET /portal` includes the most recent demo receipt on the associated bill. [OpenAPI](openapi.yaml)

## Account settings and recovery

Invited patients receive `managesPassword` in their session. `POST /account/recovery-code` checks the current password and returns a one-time code. A new code replaces the previous one. `PATCH /account/password` checks the current password and stores the new verifier. `POST /public/password-reset` accepts an account ID and a saved code and uses the same credential update. Both password changes revoke existing sessions and invalidate any recovery code in one transaction. Unknown, consumed or replaced recovery codes return the same 404 response. [OpenAPI](openapi.yaml)

## Health history

`GET /clinical/health-history` reads the named assigned encounter and includes its drafts and the patient’s released history at the facility. `POST` records a listed condition, allergy or past procedure during the unsigned visit. `PATCH` withdraws a draft belonging to that same visit. `GET /portal/health-history` returns only the patient’s released entries after the associated encounter has been signed and completed. [OpenAPI](openapi.yaml)
