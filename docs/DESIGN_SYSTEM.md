# Design system

TrueCare uses self-hosted Inter Variable in staff workspaces, system typography in the patient PWA, and Lucide icons throughout. Indigo accents, neutral backgrounds and shared surface styles connect the two experiences. Typography distinguishes page, section, table and supporting labels. Counts, time and money use tabular numerals where relevant.

Shared primitives include the facility shell, focus rings, primary and secondary buttons, status indicators, loading and error states, scrollable tables, native dialogs, inline feedback and facility/date controls. Status text accompanies semantic color. The patient portal uses prominent titles, a date-led appointment card, direct care actions and a floating dock. Its light and dark palettes follow the device. Mobile dialogs rise from the bottom and touch feedback and screen transitions respect reduced-motion preferences.

The overview chart animates only when the user permits motion. The same values are available in an adjacent table. Style tokens and responsive rules live in [styles.scss](../src/styles.scss).
