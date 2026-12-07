# Image generation prompts

The built-in ImageGen tool received the same pair of published iPhone Summary images with each initial board as references for density, color distribution and visual hierarchy. [Apple Health illustration](https://ipcdn-web.apple.com/assets/v2/web/67c0a62e-6742-4a15-9030-9033283b941e) · [Apple Fitness illustration](https://ipcdn-web.apple.com/assets/v2/web/d95403cc-efb6-41b9-aab0-2396875fc181)

Each initial board used the shared brief and its individual screen instructions. The targeted edits used only the generated TrueCare board as an edit target. The Summary board was also supplied as an icon reference for editing Records and Sharing.

## Shared brief

```text
Use case: ui-mockup. Design three intentionally original TrueCare mobile PWA screen references at 390 × 844 logical px each, arranged edge-to-edge in three clearly separated equal portrait frames on one wide board. All frames are front-on, fully visible, equal height, same width, aligned precisely. Exactly 3 frames, clean 12px neutral straight gutters, no captions, no surrounding metal device cases, no decorative background.
The attached Apple Health and Fitness images are research benchmarks for density and hierarchy only. Translate their mobile typography scale, restrained contrast and useful color coding to a visually distinct TrueCare interface. Never reproduce their proprietary UI arrangement, tab styling, graphics, charts, rings, labels, header gradient, photos, logos, avatar or product content. Use original Lucide-style line icons and no status bar or home-indicator drawings, but allow compact safe-area padding. Real mock clinical workflows. Today is 7 December 2026, fictional patient Ananya Sharma, Meridian Medical Centre.
Design language: system-style sans similar to the platform, 32–34px semibold page title, 21–22px semibold group titles, 16–17px controls, compact 14–15px comfortable secondary copy, dark charcoal on a calm light neutral #F2F2F6 canvas. White grouped surfaces, 18px corner radii, 16px sides, 10–12px spacing between groups, no heavy borders or shadows. Original TrueCare blue-indigo #3548AD for interactive text. Use small differentiated subject icons: indigo appointment, berry laboratory, muted olive billing, soft teal queue status. Use dark appearance only when asked below: near-black #101014 with matte charcoal #222227, readable white, muted lavender and turquoise. Avoid neon and glass; no gradient. Use visual hierarchy through heading size and reading rhythm and friendly compact controls, not giant advertising type, purple panels, or oversized call-to-action blocks. Use only content specified below. Top-level TrueCare screens have a compact slim dock, no pill capsule around the whole bar, exactly five evenly spaced 20px original outline icons with small labels "Summary", "Care", "Records", "Updates", "Sharing"; active tab uses dark bold label and small tint around glyph only. No redundant wordmark row; title and profile initials "AS" can share one visual line.
```

## Summary, live queue and Care

```text
LEFT TrueCare’s light patient "Summary" with "AS" at upper right. Small context “Mon, 7 December”, then section "Today". Compact white visit card about 100 logical px tall, purposeful left aligned blue calendar mark and category "Next appointment", second line "General Medicine", last line "Dr. Nandita Rao · 9:00 am". Right trailing chevron. Below it two text actions on one baseline: "Appointment pass", "Check in". Then visible without scrolling: "Recent" and 2 compact airy white cards in a vertical stack, one muted berry test tube "Lab report" / "Lipid panel" / "27 Nov", one subdued olive receipt "Bills" / "₹550.00 due". Under them, short text action "Book a visit". No large date graphic, banner, ticket cutout or filled button. Summary tab selected.
CENTER dark "Live queue" reached from Care with a quiet back label "Care", a short facility line "Meridian Medical Centre". Compact full-width charcoal first card has a small turquoise text status "Checked in", then "A-12" about 36px bold and label "Your token". Next exactly two equally sized charcoal cards in one horizontal row: "People ahead" with "2" and "Estimated wait" with "About 15 min" in two lines. Show a small location row "General Medicine" / "Room 04". A three-stage status list below headed "Visit progress": "Appointment booked", "Checked in", "In consultation". Small filled teal checkmarks on the first two, outlined next step, text labels. No gauges, circles, numbers masquerading as percentages, activity rings, invented historical data, photos. Care selected in a matte dark dock.
RIGHT light "Care" page with "AS" and "Meridian Medical Centre". A compact inline action group "Book a visit" and "Find care". Under “Upcoming”, one grouped appointment card with "General Medicine", "Mon, 7 Dec · 9:00 am", "Booked" in understated small text. Under "Past", one grouped row with "Dermatology", "27 Nov · 10:30 am" and "Completed". A short “Check in” text action remains easy to reach. Care tab active. Preserve generous finger room and avoid decorative empty panels.
```

## Booking and arrival

```text
Show all three screens in light appearance. LEFT "Book a visit" detail with small chevron and page label "Care", context "Dr. Nandita Rao" and "General Medicine". Compact date strip grouped under "December 2026", exactly seven weekday numbers "7 8 9 10 11 12 13", only "9" selected with a soft blue disc. "Available times" small inset white group, 3 rows "9:30 am", "10:00 am", "11:15 am", with a checkmark for "10:00 am". One modest bottom indigo action "Book appointment", no dock within focused transaction.
CENTER matte iOS-style sheet standing over a slightly dimmed parent Care header. Provide subtle round close button, thin grab handle, white surface with title "Appointment pass". Grouped text left "General Medicine", "Dr. Nandita Rao", "Mon, 7 Dec · 9:00 am". Center a plausible illustrative black-and-white QR within a white quiet zone, with plain readable code "TC7-K4N2" and instruction "Show at reception". One focal panel only. No tabs above the sheet, no gratuitous decorations.
RIGHT second sheet with same anatomy "Hospital check-in", context "General Medicine · 9:00 am", a grouped two-row choice "Scan facility QR" and "Upload QR image", a simple clear field label "Check-in code" with placeholder "Enter code", an accessible subdued disabled action "Join the queue", and link text "Get help at reception". No redundant icons or text. Close X remains reachable and no dock sits above the sheet.
```

### Targeted edit

```text
Use case: precise-object-edit. Preserve the entire attached TrueCare booking and arrival board at the same dimensions and all three phone frame geometries. Edit the header regions only, above the white cards in the first frame and behind the white sheets in the second and third frames. In the left frame replace the redundant "Care" and Ananya Sharma masthead with a small blue iOS-style "‹ Care" back action, then keep "Book a visit" as the large left-aligned title below. In the middle and right frames show a single dimmed "Care" heading with a gray "Meridian Medical Centre" subtitle and the top of a grouped "Upcoming" appointment row as the backdrop to the sheets. Remove the dimmed "Book a visit" text and clinician booking selector behind both sheets. Both sheets are visually identical to the existing target, and all copy, QR, code, calendar, timings, input, buttons, colors, typefaces, sheet positions and spacing below the headers stay exactly the same. Current date 7 December 2026.
```

## Records and updates

```text
Show three light screens. LEFT top-level "Records", subtitle "Meridian Medical Centre". A small single white latest report card with indigo title "Latest report", main label "Lipid panel", date "27 November" and berry lab icon with a trailing chevron. Then "Your records" heading and one white grouped list of five clean compact rows "Care timeline", "Reports", "Health history", "Medications", "Documents" separated by hairlines. Distinct small icons that help recognition and bright accents restricted to them. Records dock active.
CENTER "Lipid panel" record detail with compact back link "Records", identity "Ananya Sharma" and date "Released 27 Nov 2026". Let four results share equal typographic weight and pair each number with its unit. White grouped rows “Total cholesterol” / “172 mg/dL”, “HDL cholesterol” / “56 mg/dL”, “LDL cholesterol” / “94 mg/dL”, “Triglycerides” / “110 mg/dL”. Each one is a legible two-column row, no enormous featured clinical number. One secondary line "Verified by Dr. Ajay Iyer" and simple text action “Download report PDF”. No diagnosis or chart. Records active in dock.
RIGHT top-level "Updates", subtitle "Meridian Medical Centre", small All / Unread segmented control. Then compact "Today" and "27 November" groups with white rows "Checked in for your visit" / "8:44 am", "Appointment booked" / "8:00 am", "Laboratory report available" / "Lipid panel". An unread dot and word "Unread" for first notice. Below, understated "Notification preferences" link. Updates dock active.
```

### Targeted edit

```text
Use case: precise-object-edit. The first attachment is the sole edit target, a three-frame TrueCare Records, Lipid panel and Updates board. The second attachment is the icon reference only. Preserve all image framing, layout, text, scale, fonts, selection backgrounds, and colors. Edit only the bottom navigation glyphs in the first attachment. Use the same simple outlined house for Summary, stethoscope for Care, outlined plain folder for Records, bell for Updates, and three connected dots for Sharing as shown in the second attachment. Preserve the existing labels and active selected tint placement in all three docks. Make no changes elsewhere. Current date 7 December 2026.
```

## Sharing and billing

```text
Show three light screens. LEFT top-level "Sharing", "Meridian Medical Centre". Under "Requests", one original small white grouped card with "CityCare", "Follow-up care", muted amber small "Pending" label, a text action "Review request". Under "Manage access", one grouped list "Family profiles", "Create a matching code", "Access history", "Contact preferences". Sharing active in dock.
CENTER detail "Family profiles" with back link "Sharing" and "Meridian Medical Centre". Section label "Shared with you", white grouped card with round "RP" initials, "Rajesh Patel", "Active until 10 Dec", then clear permission rows “Appointments allowed” and “Documents unavailable” using check and lock with text. Simple action "Open profile" and secondary link "Link a family profile". Sharing dock selected.
RIGHT "Bills" detail header with back link "Care", "Meridian Medical Centre". One white card labeled "Outstanding balance", moderate 30px tabular "₹550.00" and thin chevron “View invoice”. Below "Payment history" and one white group "General Medicine", "27 Nov 2026", “₹750.00”, small readable "Paid", and link “Download receipt”. Care dock selected. Keep the outstanding and settled amounts in distinct sections.
```

### Targeted edit

```text
Use case: precise-object-edit. The first attachment is the sole edit target, a three-frame TrueCare Sharing, Family profiles and Bills board. The second attachment is the icon reference only. Preserve all image framing, layout, text, scale, fonts, selection backgrounds, and colors. Edit only the bottom navigation glyphs in the first attachment. Replace the heart above the label Care in all three docks with the outline stethoscope glyph from the reference and replace the paper sheet above Records with a plain outlined folder glyph from the reference. Keep the active tint in Sharing on the left and center and Care on the right. Keep house, bell and connected-node icons as shown. Make no changes anywhere else. Current date 7 December 2026.
```
