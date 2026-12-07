# TrueCare patient PWA screen references

The latest screen set and the assessment against Apple’s published screenshots are in the [visual comparison and revised screen set](benchmarked/README.md).

These concept boards use a 390 × 844 handset design target. The light appearance takes cues from Health’s prominent titles and grouped content. The dark appearance takes cues from the strong contrast and numeric hierarchy in Fitness. TrueCare’s visit ticket, queue progression and record views are original compositions tied to fictional records at Meridian Medical Centre. [Apple Health](https://support.apple.com/guide/iphone/get-started-with-health-iphcae7451f3/ios) · [Apple Fitness](https://support.apple.com/en-gb/guide/iphone/ipha5dddb411/ios)

| Board | Screens from left to right |
| --- | --- |
| [Summary and live queue](01-summary-and-live-queue.png) | Today’s appointment and recent activity, then token and visit progress after check-in |
| [Care and booking](02-care-and-booking.png) | Appointments, then the date and time picker for a new visit |
| [Pass and check-in](03-pass-and-check-in.png) | QR pass, then camera, QR image and manual check-in options |
| [Records and report](04-records-and-report.png) | Records index, then a released lipid panel |
| [Updates and bills](05-updates-and-bills.png) | In-app updates, then balance, invoice and receipt |
| [Sharing and family](06-sharing-and-family.png) | Pending consent request, then time-limited family permissions |
| [Dark appearance and sheet motion](07-dark-appearance-and-motion.png) | Summary at rest, pass sheet opening, then the fully opened pass |

## Appearance and interaction

Use the device system font through the PWA’s existing system font stack. The design targets for the handset are 38–40 px screen titles, 17 px primary text, 24 px side insets, and at least 44 × 44 CSS px touch areas. Keep the OS-controlled status bar and home indicator inside their safe areas. Use visible names beside meaningful icons and textual states alongside color. [TrueCare design system](../../DESIGN_SYSTEM.md) · [Apple typography](https://developer.apple.com/design/human-interface-guidelines/typography) · [Apple accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)

| Semantic color | Light | Dark |
| --- | --- | --- |
| Canvas | `#F8F8FB` | `#0B0B10` |
| Grouped surface | `#FFFFFF` | `#1C1C22` |
| Primary text | `#171827` | `#F7F7FA` |
| Action and selected state | `#373FC4` | `#B8B6FF` |

Follow the device appearance. Use softer foreground surfaces to make sheets and grouped lists distinct. Keep the QR on a white surface with its readable code equivalent in both appearances. The listed foreground tokens pass 4.5:1 against their intended base or grouped surfaces. [Apple color guidance](https://developer.apple.com/design/human-interface-guidelines/color) · [Apple dark appearance](https://developer.apple.com/design/human-interface-guidelines/dark-mode)

| Interaction | Motion and focus behavior |
| --- | --- |
| Open or close a sheet | Start with a 280 ms vertical transition over the visible parent view. Its close button and Escape provide alternatives to a drag gesture. Return focus to the control that opened it. |
| Open a detail | Start with a 200 ms directional transition and land focus on the detail heading. Back restores the parent’s scroll position. |
| Switch tabs | Switch instantly or use a brief opacity transition. Retain the selected tab and keep its destination label visible. |
| Reduce Motion | Remove spatial movement when `prefers-reduced-motion` is enabled. State and focus feedback stay available. |

The dark appearance board shows three stills of the sheet transition. [Apple motion guidance](https://developer.apple.com/design/human-interface-guidelines/motion) · [Apple layout guidance](https://developer.apple.com/design/human-interface-guidelines/layout)

## Portal mapping

| Screen | Existing route or entry point | What the reference shows |
| --- | --- | --- |
| Summary | `/work/portal` | Upcoming visit, appointment pass, quick actions, release and balance summaries |
| Care | `/work/portal?view=visits` | Upcoming appointment, booking and check-in actions, appointment history |
| Book a visit | Care → Book a visit | Date and available time selection for a chosen clinician |
| Appointment pass | Summary or Care → Appointment pass | Scheduled visit and QR pass for reception |
| Hospital check-in | Care → Check in | Facility QR scan, QR image upload and manual code entry |
| Live queue | Care → Current visit after check-in | Patient token and an estimated wait when enough recent queue data exists |
| Records | `/work/portal?view=health` | Timeline, reports, health history, medications and documents |
| Lipid panel | `/work/portal?view=records` → Released lab report | Result values and units, reviewer and PDF download |
| Updates | `/work/portal?view=notifications` | In-app appointment, check-in and report events with an unread filter |
| Sharing | `/work/portal?view=sharing` | Consent requests, matching codes, access history, family profiles and contact preferences |
| Family profiles | `/work/portal?view=family` | Facility-scoped appointment and document permissions with an expiration |
| Bills | `/work/portal?view=billing` | Outstanding balance, invoice entry and posted payment receipt |

## Details to carry into implementation

- Booking opens as a dialog today. The booking board shows a dedicated detail view, and the arrival board uses sheets. The portal uses available slots for booking and a generated, opaque pass with a text-code fallback. The illustrated QR is for layout reference.
- The compact lipid panel emphasizes the values and units. The report view also needs the existing patient identity, report identifiers, specimen details and reference intervals. [Existing report screen](../../screenshots/demo-lab-report-390.png)
- A pending sharing request identifies the recipient and purpose. During review, the patient chooses a released record and an access duration. Family permissions have a separate scope. [Care delivery and authorization](../../CORE_CARE_DELIVERY.md)
- The set shows representative screen states, including a disabled check-in submission and restricted family document access. Full state and device acceptance are covered in the implementation register. [Care delivery acceptance](../../CORE_CARE_DELIVERY.md#acceptance-still-open)

[Image generation prompts](image-prompts.md)
