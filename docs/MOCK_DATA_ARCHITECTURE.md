# Synthetic data architecture

The local adapter seeds the first open with a facility-local reference date. The generator can also take a fixed date and a small profile for tests. Facility and tenant records anchor the relationships. Appointments create associated queue tickets, encounters, laboratory records and invoice/payment rows where appropriate. The 2,500 fictional registry patients have age-aligned dates of birth, locality, language and alternate contacts. All contact emails use the reserved `.example` domain. Registration creates profiles from constrained evaluation codes. Clinical observations and laboratory findings use controlled synthetic values.

Schema version 40 stores historical measurement samples for the Meridian example patient. Fresh and upgraded profiles use the stored workspace reference day for record dates. The new table preserves other stores and indexes readings by tenant, facility and patient. The evaluation exposes these read-only samples through the patient portal. **DEMO ONLY — backend will enforce.**

Dexie version migrations preserve writes and populate new data tables. The database persists for the current browser origin. Date changes and account changes do not reseed it. For a clean evaluation, use a fresh browser profile. To explicitly reset this project's data after preserving anything needed, close all TrueCare tabs and remove only the `truecare-evaluation-v1` IndexedDB database and this origin's sessionStorage entries using browser developer tools. Reopen the app to seed a new reference date.

The upload evaluator checks the exact bytes of its supplied PDF and TXT samples. It stores the immutable fixture reference and document provenance. The QR reader decodes a bounded image locally and retains only a valid opaque pass code.

Schema version 17 carries forward the verified occupied bed of each active admission. If a legacy admission was transferred, the latest recorded transfer starts the current segment. If its transfer time is unavailable, tracking begins at upgrade. Those ledgers require cashier acknowledgement of partial coverage. Historical admissions already discharged keep their original records. No bed charges are generated for those closed stays.

Schema version 18 adds imaging orders, component requests and individual units. Upgrades retain existing records and add the named diagnostic memberships where their facility exists. Sample imaging orders link older signed encounters and exclude the named patient-portal account. Stock includes in-date and expired units for inpatient facilities. Compatibility is a structured synthetic reviewer decision. The fixture does not contain donor or blood group data.

Schema version 19 labels existing pharmacy movements as dispensing and establishes each lot’s opening balance from its stored on-hand quantity and dispense history. Existing invoices and payments retain their values. New pharmacy views calculate on-hand and quarantine counts from movements. The adapter maintains the stored on-hand quantity in the same transaction for legacy readers. References for stock receipts and returns are unique per facility.

Schema version 20 adds refund decisions, daily collection closes, coverage and claims. Existing payments keep their recorded values. A unique claim ID identifies payer payments. The upgrade adds the named Finance and Insurance memberships at their existing facilities. All payer decisions and payment movements in the evaluation remain local synthetic records.

Schema version 21 adds facility supplier catalogues, requisitions, orders and goods receipts. Existing lots and movements remain available to Stores and Pharmacy. Supplier costs are fixed synthetic catalogue values. Goods receipts reuse the pharmacy lot transaction, and stock counts append the measured difference to the existing ledger.

Schema version 22 adds staff shifts, biomedical assets and maintenance orders. The upgrade retains existing data and adds Workforce and Biomedical memberships at their assigned demo facilities. It creates synthetic equipment for the existing imaging room catalogue and ward equipment at inpatient sites. Shifts and work orders are created only through commands.

Schema version 23 adds support tasks, transport requests and transport units. It creates a queued housekeeping task for each existing bed in Cleaning. Initial unit catalogues contain porter teams and ambulances at inpatient-enabled facilities. The platform adds catalogues when enabling inpatient operations. New trips and service requests come from local commands. Housekeeping tasks identify the bed and ward.

Schema version 24 adds enquiries, contact preferences and campaigns, and establishes the named CRM and Marketing staff memberships during migration. The queues and preference records start empty. Patient permission defaults to off. Campaign runs store a count of simulated recipients, and CRM contact outcomes use controlled synthetic values.

Schema version 25 adds facility documentation policies and synthetic drafts. It establishes the analyst and automation supervisor memberships where their assigned demo facilities exist. Draft generation defaults to paused. Clinical source observations use existing synthetic records and appear only to the assigned clinician. Supervisors receive aggregate usage and status timestamps.

Schema version 26 adds patient documents. A record points to a catalogue sample or a signed encounter. Withdrawal advances the version and retains provenance. Previously issued laboratory consent grants keep their existing references.

Schema version 27 adds family relationships and family appointment passes. The pre-verified Meridian Central relationship begins inactive. An upgrade adds it when both patients and the facility match the expected tenant. Patient documents and existing appointment passes retain their stored values.

Schema version 28 adds directory and kiosk flags to existing facility records. The directory initially lists Meridian Medical Centre, Meridian North Hospital and Sunrise Clinic. The kiosk starts enabled at Meridian Medical Centre. The migration checks the expected facility and tenant and preserves activation, configuration versions and all booking records. Newly provisioned facilities begin with public access disabled.

Schema version 29 adds invitation and enrollment account stores. Fresh workspaces receive the sample invitations. Upgrades add invitations only where the expected facility and tenant exist. The sample patient indexes sit outside the staff registration range. The local adapter derives a salted PBKDF2 verifier and stores it with the account. Video frames stay in memory and are released when scanning ends.

Imaging and discharge exchange reuse the versioned consent store and the source records already in the evaluation database. Existing laboratory and patient document grants keep their stored references. The new previews require no database migration.

Schema version 30 indexes enrollment invitations by their facility and tenant and assigns a management reference to existing rows. Previously issued sample codes and claim timestamps carry forward. Staff-issued invitations record issue and expiration times. Issuance and revocation audit events reference the invitation ID.

Schema version 31 adds caregiver matching codes and indexes directed family relationships by facility, patient and caregiver. Existing links and grants carry forward. Code replacement, use and relationship creation run in transactions, and linked relationships start inactive.

Schema version 32 adds patient notification receipts, keyed by facility, patient and source event. The inbox joins existing care events to patient-owned appointments, follow-ups and published reports. Stored receipts hold only identifiers and the first read time. This keeps visible updates and receipt writes scoped without copying appointment or report contents into the inbox.

Schema version 33 adds versioned notification preferences keyed by facility and patient. An absent row enables both categories. Inbox reads and read acknowledgements apply the current preferences within their transaction. Existing events and receipts provide the history when a category is re-enabled.

Document batch writes validate every byte sequence against the synthetic sample catalogue before recording document references and audit events in one transaction. Portal payments add an origin marker to the existing payment ledger. Bill balances, Finance collections and patient receipts use the stored payment. Both workflows use the existing schema.

Schema version 34 indexes sessions by account for atomic revocation on credential changes. Enrolled accounts store the salted password verifier and an optional digest of the random recovery code. Account mutation audit records carry the action, facility and record reference. Open tabs receive a credential invalidation notice and recheck their own sessions.

Schema version 35 adds history entries attached to a source encounter, scoped by facility and patient. The source signature and completed appointment determine release. Withdrawn drafts retain their history for the assigned clinician. An eligible existing sample encounter supplies the example Latex allergy.

Schema version 39 adds the scoped patient profile store and enriches untouched seeded laboratory orders. The main Meridian patient gets a released lipid panel and abdominal ultrasound, a signed prescription, a prior-visit letter, a posted laboratory invoice and receipt, a read report update, and an available review slot anchored to the current application day. The clinical records point to the same existing signed encounter. Earlier records and consent versions carry forward. The patient portal reads the session’s own profile. Patient Registry reads a profile through its existing tenant-scoped capability. `DEMO ONLY — backend will enforce`.
