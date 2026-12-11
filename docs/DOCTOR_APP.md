# Doctor app: menu and feature map

Phones show five tabs. Tablet and desktop show the same five in the sidebar. A clinician is a staff account linked to a practitioner profile; each screen reads only that clinician's appointments and encounters.

| Menu | Route | What the doctor does there | Mock endpoint |
| --- | --- | --- | --- |
| Today | `/work/clinical` | Next patient, waiting room, call, begin, consultation, sign and call next, needs-you list | `clinical/day`, `clinical/glance`, `clinical/call`, `clinical/start`, `clinical/complete` |
| Patients | `/work/my-patients` | Search and filter own patients, open allergies, conditions, medicines, trends and past visits | `clinical/patients`, `clinical/glance` |
| Schedule | `/work/my-schedule` | Seven-day strip with counts, morning and afternoon lists | `clinical/schedule` |
| Inbox | `/work/inbox` | Read results and measurements, mark reviewed, open items to sign, watch follow-ups | `clinical/inbox`, `clinical/results/review` |
| Me | `/work/me` | Profile, appearance, account and password, sign out, install help | none |

Inside the consultation: today's intake, visit note with quick phrases, prescriptions, laboratory and imaging orders, follow-up request, health history and signature.

The documentation drafting screen is no longer in the doctor's menu. Its route `/work/automation` and permissions are unchanged.

## Not built

Messaging, availability and leave editing, referrals, sick notes or certificates, note autosave, favourite orders, repeat last prescription, push notifications and offline use.
