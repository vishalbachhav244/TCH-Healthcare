# TrueCare patient PWA visual comparison

The benchmarks are the Summary images published in Apple’s iOS 27 iPhone User Guide. The earlier TrueCare benchmarks are the light and dark designs immediately preceding this revision. The two dark iPhone screens depict different tasks, so that comparison is about hierarchy, surfaces and reading rhythm. [Apple Health Summary](https://support.apple.com/en-gb/guide/iphone/iphcae7451f3/ios) · [Apple Fitness Summary](https://support.apple.com/en-gb/guide/iphone/ipha5dddb411/ios) · [Earlier light appearance](../01-summary-and-live-queue.png) · [Earlier dark appearance](../07-dark-appearance-and-motion.png)

## Before and after

| Visible design feature | Apple benchmark | Earlier TrueCare | Revised TrueCare |
| --- | --- | --- | --- |
| Light Summary hierarchy | A simple title and profile lead into several compact white cards. | A wordmark, large title and full-width lavender appointment ticket dominate the page. | Title and profile share the header. A compact white appointment card, lab report and bill are visible together. |
| Purpose of color | Health uses distinct category colors inside white cards against a lightly tinted backdrop. | Indigo appears across the header, ticket, large button and supporting actions. | Indigo marks navigation and actions. Berry identifies the lab report and olive identifies billing. Surfaces are neutral. |
| Dark Summary hierarchy | Fitness uses a black canvas, charcoal sections and a pair of adjacent metric cards. | The violet appointment ticket stays dominant in dark mode. | Live queue uses a charcoal token card and adjacent people-ahead and estimated-wait cards. The next stage is conveyed by text and a step marker. |
| Navigation | The published screenshots show three labeled destinations in Health and four in Fitness, both in floating bars. | A full-width strip and a prominent selection capsule sit above illustrated phone chrome. | A compact matte dock holds TrueCare’s five labeled destinations. Sheet previews keep the dock behind the sheet. |

The final concepts carry over the density and visual hierarchy of the benchmarks. TrueCare uses its own layout, navigation labels, progress markers and clinical content. The light Summary has a flat background. Dark queue values represent an individual checked-in visit and carry descriptive text. [Revised Summary, queue and Care](01-summary-and-queue.png)

## Revised screen set

| Board | Screens left to right |
| --- | --- |
| [Summary, live queue and Care](01-summary-and-queue.png) | Light Summary, dark Live queue, light Care |
| [Booking and arrival](02-booking-and-arrival.png) | Book a visit, Appointment pass, Hospital check-in |
| [Records and updates](03-records-and-updates.png) | Records, released lipid panel, Updates |
| [Sharing and billing](04-sharing-and-billing.png) | Sharing, Family profiles, Bills |

The 12 screens map to the [existing portal routes and entry points](../README.md#portal-mapping). Booking availability and queue estimates come from scoped records. The QR in the mockup illustrates the visual placement of the app’s existing pass and manual code.

## Interaction and accessibility

- Use the system type stack, readable secondary labels and at least 44 × 44 CSS px hit areas in the handset implementation. Preserve labels when text scales. Confirm VoiceOver order, keyboard focus and touch targets on an iPhone.
- Open the pass and check-in as sheets with a reachable close control. Keep the parent scroll position and return focus to the invoking control. Respect Reduce Motion.
- Show the patient’s report identity, units and available reference intervals in the implemented report. Keep check-in pending and estimate-unavailable states explicit where the underlying data requires them.

The boards are generated static mockups. Touch targets, focus, layout at larger text sizes, and animation require runtime verification. [Image generation prompts](image-prompts.md) · [Apple accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility) · [Apple motion](https://developer.apple.com/design/human-interface-guidelines/motion)
