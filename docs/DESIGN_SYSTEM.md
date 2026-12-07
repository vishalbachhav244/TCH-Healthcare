# Design system

TrueCare uses self-hosted Inter Variable in staff workspaces, system typography in the patient PWA, and Lucide icons throughout. Indigo accents, neutral backgrounds and shared surface styles connect the two experiences. Typography distinguishes page, section, table and supporting labels. Counts, time and money use tabular numerals where relevant.

Shared primitives include the facility shell, focus rings, primary and secondary buttons, status indicators, loading and error states, scrollable tables, native dialogs, inline feedback and facility/date controls. Status text accompanies semantic color. The patient portal uses compact appointment and activity cards, inline actions, and a five-destination bottom bar. Berry identifies lab reports, olive identifies bills, and teal accompanies textual care status. Its light and dark palettes follow the device. Mobile dialogs rise from the bottom and touch feedback and screen transitions respect reduced-motion preferences. [Patient PWA reference board](design-references/patient-pwa/benchmarked/01-summary-and-queue.png)

The overview chart animates only when the user permits motion. The same values are available in an adjacent table. Style tokens and responsive rules live in [styles.scss](../src/styles.scss).

Patient trend cards use orange for glucose and temperature, red for heart rate, blue for blood pressure, green for blood oxygen and violet for HbA1c and weight. The navy and indigo navigation colors tie the cards to TrueCare. Chart lines mark recorded values, and a text legend and dashed line distinguish diastolic blood pressure. Date range and measurement controls support keyboard selection. Each chart has a matching readings table. [Patient theme](../src/_patient-theme.scss)

The staff worklists use compact status cards with text labels, numeric counts and clickable filters. Reception’s wait card includes the size of the first-call sample. The doctor’s measurement panel uses the shared chart and adds a source to the readings table. [Staff worklist styles](../src/app/features/access-worklist.scss)
