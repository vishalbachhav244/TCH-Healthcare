# Image generation prompts

Generated with the built-in ImageGen tool. The Summary and live queue image established the visual direction and was attached to the remaining generation calls. The first version of the dark sheet storyboard was attached for its final edit.

For the six light boards, assemble the shared prompt, the style reference prompt where applicable, then the board prompt. The dark board and its edit use their full prompts below.

## Shared light appearance prompt

```text
Use case: ui-mockup. Produce TWO flat, tightly cropped iPhone screen references for the same premium consumer patient app, TrueCare. Two tall equal 390 × 844 logical-pixel viewports side by side on a nearly square board. Show straight-on edge-to-edge screens with clean narrow gutter, no metal device mockup, no perspective, no framing captions, no marketing text. The screen must read like a first-party iOS-quality touch experience as soon as you look at it. Design an original TrueCare visual identity. Draw on the typographic confidence, focus and precise alignment of consumer iOS health and activity interfaces but give the app original composition and graphics based on a patient's visit and records.
Design system: big, carefully tracked 38–40pt SF-style rounded optical headlines; 16–17pt clean system body; legible secondary copy; accurate flat icons that look purpose-built for the labels. Near-white #F8F8FB canvas with soft neutral transitions. High-contrast ink #171827 and TrueCare deep indigo #373FC4 for actions and active controls. Pale lavender #EFEEFF, used once as a large purposeful hero surface or as a small tint. One hero at most per screen. Green status is subdued and always paired with a text label. All supporting list groups use fine neutral hairlines, with no outlines around individual rows and no shadows. Matte surface changes only. No gradients, gloss, glass, device reflections, busy decorative panels, pseudo charts, health metrics, Apple branding, copied Apple screens or activity rings. Keep generous 24pt insets to create rhythm. Status-bar time 9:41 and right-aligned iOS-style signal, Wi-Fi and battery. The device status region and small black home indicator are in the safe area.
On top-level screens use a restrained low dock above the home indicator with five small but legible icon labels exactly "Summary", "Care", "Records", "Updates", "Sharing". Use a pale lavender focus capsule only behind the current icon, with title line visible. Use plain separation and no heavy bottom shadow. Details may use a native back chevron or an immersive matte sheet with grab handle and close button following the instructions below. Use small "TrueCare" wordmark if there is no back control and an understated "AS" avatar on top-level screens. Keep only essential specified text. Fictional patient Ananya Sharma. Current date anchor Monday, 7 December 2026. Realistic health service context at Meridian Medical Centre, IST.
```

## Style reference for Care through Sharing

```text
The attached TrueCare Summary and Live queue board is a STYLE AND SCALE REFERENCE ONLY. Generate the new screens specified below. Match the example's aligned tall portrait crops, near-white iOS grouped background, rich black system type, controlled indigo accent, crisp outline glyphs, understated white dock, and top and bottom device safe areas. Reuse the dock order and icons when visible: house, stethoscope, folder, bell, two people. Balance large SF-style optical headlines and useful body copy with generous whitespace. Capture points in a real native-looking touch journey. Avoid copying the sample's appointment layout into unrelated workflows.
```

## Summary and live queue

```text
Art direction for this board: make the two focal elements unmistakable at a glance even as a thumbnail. Friendly, controlled, high contrast, no UI inventory.
LEFT, "Summary": top context line "Monday, 7 December" in muted indigo below the large Summary. One generous lavender appointment PASS hero, with a true ticket silhouette and restrained fine perforation separating the date stub from the main content; no surrounding border. Label "Next appointment", large editorial "9:00 am" on its own line, then "General Medicine", "Dr. Nandita Rao", and "Meridian Medical Centre". Ticket stub at right with stacked "DEC" and bold "07". Within the bottom of the same ticket place the single solid indigo capsule "Appointment pass" with a thin arrow. Below the ticket, two borderless compact text controls side by side "Book a visit" and "Check in", divided by space. Then "Recent activity" and two quiet white inset grouped rows, each with compact glyph and chevron: "Lipid panel" / "Report released · 27 Nov" and "Bills" / "₹550.00 outstanding". Dock highlights Summary.
RIGHT, detail after check-in: small back control "Care"; page title "Live queue". One bold hero block composed of open white space with small green dot and text "Checked in", gigantic near-black "A-12", label "Your queue token". Thin divider. Large "15 min" accompanied by subdued "Estimated wait", and a distinct smaller aligned line "2 patients ahead". Below, an original vertical three-stop care progression using small geometric marks and a single hairline: "Appointment booked", "Checked in", "In consultation", with the middle current. No fake percent. Small calm footer label "General Medicine · Room 04". Dock highlights Care. The two screens should feel related but deliberately favor different compositions. Do not use a navy block behind the queue token. The character of this system is near-white with a single clear graphic and typeset precision.
```

## Care and booking

```text
LEFT is top-level "Care", "Meridian Medical Centre". Hero is one clean appointment strip with a large lavender-backed "07" date and separate "DEC", and beside it "General Medicine", "Dr. Nandita Rao", "Today, 9:00 am". Below is one indigo "Book a visit" capsule and a quiet "Find care" link. Grouped list below "Appointments", then "Upcoming" row "General Medicine" / "Booked" and "Past" row "Dermatology" / "27 Nov, 10:30 am". Dock Care selected. RIGHT is a native booking detail with a small Care back control, title "Book a visit", clinician "Dr. Nandita Rao", "General Medicine". "December 2026" above a compact 7-position calendar strip showing day and number "M 7", "T 8", "W 9", "T 10", "F 11", "S 12", "S 13". Wednesday 9 is selected as one circular indigo date with white number. Then "Available times" with a vertical grouped list "9:30 am", "10:00 am", "11:15 am" and one indigo checkmark for 10:00 am. Bottom action "Book appointment" in a single matte indigo capsule above the home indicator. No extra widgets.
```

## Pass and check-in

```text
Focus on in-person arrival. LEFT is a matte native bottom sheet. The dimmed Care screen is visible only as a thin strip above the sheet. Show a small grab handle and circular close X. Title "Appointment pass", one pass with a pale lavender upper section, reading "General Medicine", "Dr. Nandita Rao", "Meridian Medical Centre", "Mon, 7 Dec · 9:00 am". Large crisp illustrative QR shape in the white section with wide white quiet zone and an illustrative text code "TC7-K4N2" below. "Show at reception" at bottom. RIGHT is a related bottom sheet, handle and close X, title "Hospital check-in", "Meridian Medical Centre", then "Today’s appointment" row "General Medicine" / "9:00 am". Then clean action rows with a viewfinder symbol "Scan facility QR" and a photo symbol "Upload QR image". Thin divider and real field labeled "Check-in code", placeholder "Enter code". Small "Ask reception for help if you can’t check in." Bottom capsule "Join the queue" is visibly disabled with legible text because code is empty. Both sheets cover the dock. Use spacious native form rows and matte materials.
```

## Records and report

```text
LEFT is top-level "Records", "Meridian Medical Centre". Lead with one understated lavender feature "Latest report", "Lipid panel", date "27 November 2026", and "View report" with chevron. Beneath, "Your records", then one white inset group of short rows, fine line glyphs and chevrons: "Care timeline", "Reports", "Health history", "Medications", "Documents". Generous touch targets. Dock Records active. RIGHT is report detail with back chevron "Records", title "Lipid panel", "Meridian Medical Centre", "Released 27 Nov 2026". Strong large numeric type "172 mg/dL", then "Total cholesterol" and "Sample reference: Below 200 mg/dL". Then one grouped list with three lab rows "HDL cholesterol" / "56 mg/dL", "LDL cholesterol" / "94 mg/dL", "Triglycerides" / "110 mg/dL". Small release metadata "Verified by Dr. Ajay Iyer". Single indigo capsule "Download report PDF". No charts and no judgment of these results.
```

## Updates and bills

```text
LEFT is top-level "Updates", "Meridian Medical Centre". Quiet two-segment control with "All" selected and "Unread". Then an open notification list with careful hierarchy: "Today" then "Checked in for your visit" / "8:44 am", "Appointment booked" / "8:00 am"; "27 November" then "Laboratory report available" / "Lipid panel". Quiet link "Notification preferences". An unread dot on the first row only, no other badges. Dock Updates selected. RIGHT is Bills detail with thin back chevron "Care", title "Bills", "Meridian Medical Centre". One editorial-scale amount "₹550.00", caption "Outstanding balance" and a quietly outlined indigo "View invoice" capsule. Amount sits on the white canvas with no card. Below a divider, "Payment history", one item "General Medicine", "27 Nov 2026", "Paid" and amount "₹750.00" at right. Plain indigo action "Download receipt". Care dock active.
```

## Sharing and family

```text
LEFT is top-level "Sharing", "Meridian Medical Centre". Begin with a single quiet lavender feature card "Pending request", "CityCare", "Follow-up care" and one indigo action "Review request". Do not show a record in the pending card because the patient picks the released record to share during review. Beneath, one grouped white list with divided rows, compact icons and chevrons "Family profiles", "Create a matching code", "Access history", "Contact preferences". Dock Sharing active. RIGHT is a detail with back control "Sharing", bold title "Family profiles", subtitle "Meridian Medical Centre". Under "Access shared with you" one white group with soft purple "RP" initials, "Rajesh Patel", subdued green "Active", "Until 10 Dec 2026", then two rows "Appointment access" with a check and "Document access unavailable" with a lock. Single indigo "Open family profile". Quiet text link below "Link a family profile". Dock Sharing active. Prioritize a clear distinction between the two permissions.
```

## Dark appearance and sheet motion

```text
Use case: ui-mockup. Produce one visually polished three-frame design board demonstrating a TrueCare iOS-style dark-mode sheet transition. From left to right, three equally aligned tall 390 × 844 logical-pixel mobile viewport crops on a landscape canvas, subtle solid gutters, no outside captions, device cases or perspective. The attachment is a visual style reference for TrueCare's layout and typography only. This board is dark appearance of exactly the same modern native-feeling TrueCare app. Black #0B0B10 canvas, native dark grouped near-black #1C1C22, precise near-white text, muted secondaries, soft light indigo #B8B6FF accent, restrained use of slate and matte fills. Large system sans optical headlines, fine lines, readable 16–17pt body, native status bar and home indicator. No glowing color, neon, decorative circles, reflections, gradients or glass.
Show the same position of the Summary screen as a static storyboard for the in-app action that opens Appointment pass. Left is the resting dark Summary screen with "Summary", "Monday, 7 December", an original near-black lavender-ink appointment ticket with "Next appointment", bold "9:00 am", "General Medicine", and "Appointment pass". Grouped rows "Lipid panel" and "Bills". Low simple bottom dock with labels exactly "Summary", "Care", "Records", "Updates", "Sharing"; Summary active. Center is the same exact underlying Summary shown dimmed; show the same Appointment pass bottom sheet rising halfway up, starting from bottom with no dock in front of it, with a grab handle, title "Appointment pass", close button, and the top of "General Medicine". Right is the finished sheet in the same dark mode, sitting near the top with a little dimmed screen visible above it, showing "Appointment pass", "General Medicine", "Mon, 7 Dec · 9:00 am", one graphic black and white illustrative QR with wide white quiet zone, and "Show at reception". The sheet's top corners follow iOS continuous corner geometry, and code contrast is high regardless of appearance. No frame numbers or arrows. All records are fictional and current date anchor is 7 December 2026.
```

## Dark sheet refinement

```text
Use case: precise-object-edit. Keep the three-panel TrueCare dark appearance sheet animation storyboard and all its polished matte iOS-style type, colors, layout and scale exactly as shown, including the original first and second panels and all the device chrome. In the third frame only, keep the QR in its white region. Replace the bottom purple button with two centered text lines on the dark sheet immediately below the QR card. First line "TC7-K4N2" in high-contrast white system monospaced bold, corresponding to the manual code in the light appearance. Second line "Show at reception" in muted light gray system sans as an instruction, no button or border. Do not add or alter anything else. Preserve the far right bottom white home indicator. The synthetic scenario is 7 December 2026.
```
