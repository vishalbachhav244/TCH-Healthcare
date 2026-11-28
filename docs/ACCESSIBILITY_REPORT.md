# Accessibility report

The automated Chromium axe checks in `e2e/operations.spec.ts` cover selected WCAG 2 A, AA and WCAG 2.1 AA rules. The tested views include sign-in, hospital overview, mobile patient home, subscriptions, network performance, platform operations, pharmacy stock, connector administration, mobile patient record sharing, clinical governance, the quality register and reception scheduling. Reflow is checked at 390, 768, 1024 and 1440 px for the overview, connector administration, recipient requests, patient record sharing, clinical governance, quality register, and reception and executive scheduling. [Test report](TEST_REPORT.md)

A mobile table initially failed keyboard scroll access. Scroll regions now have a clear label and a focus target. The mobile navigation check confirms initial focus and restoration after Escape. Clinical review and waitlist intake open with Enter and restore focus to their worklist buttons after Escape. Reports use text statuses and the patient flow chart has a table alternative. The default dashboard follows the reduced-motion system setting.

Reception scheduling also passed automated axe and reflow checks at 390 px in a separate touch-enabled Chromium context. The mobile waitlist scrolls within its labelled table region. [Mobile scheduling screenshot](screenshots/scheduling-390.png)

The consultation history and follow-up dialog and the patient’s follow-up view passed automated axe checks. The Chromium journey checks both workspaces at 390, 768, 1024 and 1440 px. [Consultation screenshot](screenshots/consultation-continuity-desktop.png) · [Mobile follow-up screenshot](screenshots/follow-up-390.png)

The physician care plan at 1440 px and the nursing plan at 390 px passed automated axe checks. Both views were checked at 390, 768, 1024 and 1440 px. The order dialog opens with Enter and restores focus after Escape. The nursing task action remains visible at 390 px with its last update shown under the task. [Physician workspace](screenshots/inpatient-physician-1440.png) · [Mobile nursing station](screenshots/nursing-station-390.png)

Emergency, critical care and Theatre passed reflow checks at 390, 768, 1024 and 1440 px. The emergency view at 390 px and the two desktop views passed the selected axe rules. The emergency assessment dialog opens with Enter and restores focus after Escape. [Mobile emergency](screenshots/emergency-390.png) · [Critical care](screenshots/critical-care-1440.png) · [Operation Theatre](screenshots/operation-theatre-1440.png)

The patient Reports view and inpatient accounts worklist passed reflow checks at 390, 768, 1024 and 1440 px. The released summary at 390 px and the bed ledger at 1440 px passed the selected axe rules. Enter opens the ledger, Escape restores focus to the account action, and issuing an invoice moves focus to the Invoices view control. [Mobile discharge summary](screenshots/discharge-summary-390.png) · [Bed charge ledger](screenshots/inpatient-billing-1440.png)

The Radiology schedule and Blood Bank worklist passed reflow checks at 390, 768, 1024 and 1440 px. The desktop schedule, mobile released imaging report and mobile unit review passed the selected axe rules. Enter opens the scheduling and reservation dialogs and Escape restores focus to their row actions. [Modality schedule](screenshots/radiology-schedule-1440.png) · [Imaging report](screenshots/imaging-report-390.png) · [Blood Bank review](screenshots/blood-bank-review-390.png)

The stock activity ledger and patient medication history passed reflow checks at 390, 768, 1024 and 1440 px. The ledger at 1440 px and medication history at 390 px passed the selected axe rules. Enter opens the stock receipt dialog and Escape restores focus to the receipt action. [Pharmacy stock ledger](screenshots/pharmacy-ledger-1440.png) · [Mobile patient medication history](screenshots/patient-medications-390.png)

The insurance worklist and collections view passed reflow checks at 390, 768, 1024 and 1440 px. The insurance view at 1440 px and the collection close at 390 px passed the selected axe rules. Keyboard checks verified that Enter opens the coverage and reconciliation forms and Escape returns focus to their trigger buttons. [Insurance settlement](screenshots/insurance-1440.png) · [Mobile finance reconciliation](screenshots/finance-390.png)

The receiving worklist and purchase order register passed reflow checks at 390, 768, 1024 and 1440 px. The desktop order register and mobile receipt history passed the selected axe rules. Enter opens the requisition form and Escape returns focus to the request button. [Purchase order register](screenshots/procurement-1440.png) · [Mobile receiving history](screenshots/receiving-390.png)

The shift roster and maintenance work orders passed reflow checks at 390, 768, 1024 and 1440 px. The roster at 390 px and work orders at 1440 px passed the selected axe rules. Enter opens the shift and maintenance forms and Escape restores focus to their trigger buttons. [Mobile shift roster](screenshots/workforce-390.png) · [Biomedical work orders](screenshots/biomedical-1440.png)

Hospital Support and Patient Transport passed reflow checks at 390, 768, 1024 and 1440 px. The mobile support queue and desktop transport dispatch passed the selected axe rules. Enter opens the request forms and Escape returns focus to each trigger. [Mobile hospital support](screenshots/hospital-support-390.png) · [Transport dispatch](screenshots/transport-1440.png)

CRM and Marketing passed reflow checks at 390, 768, 1024 and 1440 px. The desktop enquiry list and mobile campaign register passed the selected axe rules. Enter opens the enquiry and campaign forms and Escape restores focus to each trigger. [CRM enquiries](screenshots/crm-1440.png) · [Mobile campaign register](screenshots/marketing-390.png)

Enterprise Analytics and the Automation supervisor worklist passed reflow checks at 390, 768, 1024 and 1440 px. The desktop analytics report and mobile supervisor activity view passed the selected axe rules. The analytics plot has an accessible daily table. Enter opens the clinician draft request and Escape restores focus to its trigger. [Analytics report](screenshots/analytics-1440.png) · [Mobile automation activity](screenshots/automation-390.png)

The patient document library and recipient preview passed reflow checks at 390, 768, 1024 and 1440 px. Mobile patient and desktop recipient previews passed the selected axe rules. Enter opens the upload form and Escape restores focus to the upload button. [Patient document preview](screenshots/patient-document-390.png) · [Recipient document preview](screenshots/shared-document-1440.png)

Family profiles passed reflow checks at 390, 768, 1024 and 1440 px. The mobile family pass passed the selected axe rules. Enter opens the grant dialog and Escape returns focus to its trigger. Revocation moves focus from the closed document preview to the Family profiles heading. [Family profiles](screenshots/family-profiles-1440.png) · [Mobile family pass](screenshots/family-pass-390.png)

The caregiver matching journey checked reflow at 390, 768, 1024 and 1440 px. The linked profile view at 390 px passed the selected axe rules. Enter opens the link form, and successful matching returns focus to the link button. [Mobile linked family profile](screenshots/family-link-390.png)

The patient inbox passed reflow checks at 390, 768, 1024 and 1440 px and the selected axe rules at 390 px. Keyboard checks verified focus on the inbox heading after acknowledging an item and on the Appointments control after opening that view. [Mobile notifications](screenshots/notifications-390.png)

The notification preferences dialog passed reflow checks at 390, 768, 1024 and 1440 px and the selected axe rules at 390 px. Enter opens the dialog and focuses Close. Escape and saving return focus to Notification preferences. [Mobile notification preferences](screenshots/notification-preferences-390.png)

Batch document intake and the demo payment receipt passed reflow at 390, 768, 1024 and 1440 px and the selected axe rules at 390 px. Removing a file by keyboard returns focus to Choose sample files. Escape restores focus to the bill’s payment action and recording a payment focuses the receipt heading. [Mobile document batch](screenshots/document-batch-390.png) · [Mobile demo receipt](screenshots/portal-payment-390.png)

Account settings and the patient’s health history passed reflow at 390, 768, 1024 and 1440 px. Selected axe rules passed for the account settings, recovery and health history at 390 px. The account menu, recovery link and clinician history submission were exercised with Enter. [Mobile account settings](screenshots/account-settings-390.png) · [Mobile account recovery](screenshots/account-recovery-390.png) · [Mobile health history](screenshots/health-history-390.png)

Find care and the kiosk passed reflow checks at 390, 768, 1024 and 1440 px. The desktop directory and mobile kiosk receipt passed the selected axe rules. Enter opens appointment selection and Escape returns focus to the clinician’s button. Scanning a QR image moves focus to the pass field. The receipt receives focus after check-in and its timed reset returns focus to the pass field. [Find care](screenshots/find-care-1440.png) · [Kiosk receipt](screenshots/kiosk-token-390.png)

Patient enrollment and the live kiosk preview passed reflow at 390, 768, 1024 and 1440 px. Both mobile views passed the selected axe rules. Enter starts the camera and moves focus to Stop camera. Stopping restores focus to Use camera, and a detected QR returns focus to the pass field. Escape closes the reception arrival dialog and restores focus to Verify arrival. [Mobile patient enrollment](screenshots/patient-registration-390.png) · [Mobile camera with simulated frame](screenshots/kiosk-camera-390.png)

The recipient imaging and discharge previews passed reflow at 390, 768, 1024 and 1440 px. The desktop imaging preview and mobile discharge preview passed the selected axe rules. Enter opens patient consent review and Escape restores focus to Review request. Revocation replaces the preview content with a status message. [Shared imaging report](screenshots/shared-imaging-1440.png) · [Shared discharge summary](screenshots/shared-discharge-390.png)

A complete WCAG review still requires keyboard-only journeys in every workspace, manual screen-reader testing, zoom and text-spacing checks, and current Firefox and WebKit coverage.
