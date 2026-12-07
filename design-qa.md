# TrueCare patient portal design QA

final result: passed

Compared the [benchmarked TrueCare board](docs/design-references/patient-pwa/benchmarked/01-summary-and-queue.png) with 390 × 844 Chromium captures at device scale 1. The comparison placed each cropped handset panel beside the corresponding rendered portal view. Summary and Care used light appearance. Live queue used dark appearance with a checked-in visit.

| Surface | Result |
| --- | --- |
| Hierarchy and typography | Summary and Care use a single page title, shared 35 px system-font heading, one context line and compact section headings. The first render inherited the 14 px root sizing and appeared too compressed. The second pass increased the title, card labels and supporting text to match the handset proportions. |
| Spacing and composition | Aligned the titles with the avatar, increased card heights, shortened the action dividers and matched the bottom bar position. Care shows any additional upcoming visits and keeps older history behind a disclosure. |
| Color and navigation | Neutral light cards, berry lab rows, olive billing, and charcoal queue panels follow the reference. The dock uses consistent house, stethoscope, folder, bell and share icons. Its active tab has a focused tint and a text label. |
| Images and icon quality | Account initials render as text. The calendar, test tube and receipt are crisp shared library glyphs. The approved board uses similar calendar and receipt glyphs with slightly different outlines. |
| State and content | The active queue uses the scoped token and wait from the existing portal data. The reference’s sample room is replaced by the available clinician name. The live capture has an extra booked visit and a separately issued ticket. |
| Keyboard and accessibility | The browser journeys check the five-tab dock, modal return focus, queue heading focus, safe reflow and selected axe rules in both appearances. Physical iPhone appearance and VoiceOver remain outside this verification. |

[Summary capture](docs/screenshots/benchmark-summary-390.png) · [Care capture](docs/screenshots/benchmark-care-390.png) · [Live queue capture](docs/screenshots/benchmark-queue-390.png)
