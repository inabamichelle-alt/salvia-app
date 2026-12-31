# Changelog

## Deployed to Vercel (2026-12-15)

### Added

- **Live at <https://salvia-drab.vercel.app>** (hub), `/pro` and `/app`; Vercel project `salvia`, deployed with `npx vercel`.
- **Link preview:** `public/og-image.png` (1200×630, Salvia palette, rendered from the tokens by `scripts/og-image.mjs` with the local Chrome, no dependency); `og:image` with size and alt, `og:url`, canonical, `twitter:card` `summary_large_image`, `twitter:description`, `twitter:image`.
- **Hub "How to try it"** replaces the tip: open both apps side by side in the same browser; your data stays in your browser; Demo → Reset all data.
- `.vercelignore` (local tools, env files, dependencies and build output are not uploaded); `.vercel` and `.env*` in `.gitignore`.

### Changed

- `vercel.json`: `/assets/*` is no longer rewritten to `index.html`, so a missing asset (an old chunk after a deploy) is a 404 instead of an HTML page served as a script.

### Verified

- `npm run build`, `npm run lint`, `npm test` (13 files, 304 tests), `npx prettier --check .` before deploying.
- Logged out (`curl`): `/`, `/pro`, `/app`, `/app/home`, `/pro/agenda`, `/pro/messages/thr_005`, `/styleguide` → 200 HTML; `/og-image.png` → 200 PNG; hashed JS 200 with `immutable`; `/assets/does-not-exist.js` → 404. Production is not behind Deployment Protection; preview URLs redirect to Vercel login (default).
- Fresh browser tab on production: hub with "How to try it", `/app` → Welcome, `/pro/agenda` seeded agenda, `/pro/messages/thr_005` Messages; no console errors. Local preview: patient app full screen at 375px (no frame), Salvia Pro at 900px shows "designed for desktop" with "Back to the demo hub".

## New appointment: "Online" source (2026-12-15)

### Changed

- **Salvia Pro's New appointment drawer offers Phone, Walk-in and Online** (Phone stays the default). The drawer's subtitle now reads "A booking taken by phone, at the desk or online."
- **The patient app's booking request is built by `onlineBookingRequest`** (`apps/patient/lib/appointments.ts`), so the source is always `'online'` and testable. The behaviour is unchanged: patient-app bookings were already saved as online, and so were the hub's simulated bookings.
- No data change: `'online'` was already an appointment source, shown as "Online" in the appointment drawer, Agenda (globe icon), Today, the patient file and Insights. No store version bump.
- SDD §10.4 note on sources; DECISIONS "Online source in Salvia Pro".

### Verified

- `npm run build`, `npm run lint`, `npm test` (13 files, 304 tests; +4 store tests saving each source with its history label and keeping it on reschedule, +1 for the patient-app booking request, for the holder and a relative) and `npx prettier --check .` pass.
- Browser preview at 1440px and 1024px: the Source radio group shows Phone, Walk-in, Online on one line (216px in the 400px drawer); Tab to it, then →/→ moves to Online with the focus ring. An appointment for Léa saved as Online: stored `online` with "Booked online" by the practice; the patient file's Appointments history shows "Online".

## Relatives added in the patient app join the practice's patient database (2026-12-15)

### Fixed

- **A relative added in the patient app didn't appear in Salvia Pro → Patients** (nor in the global search, New appointment or New message pickers), for any profile, even after a reload. Cause: `addRelative` created the patient with no practice (`practiceIds: []`, a file was only opened on the first online booking), and every Pro list kept only patients with a file at the practice. The store and the live sync were fine.

### Changed

- **The patient database belongs to the practice:** every profile (Nadia and the four practitioners) sees every patient, whatever the practitioner filter; opens any file; books for anyone. One selector for all of Salvia Pro: `practicePatients` (`patients.ts`) through `patientsForProfile` (`access.ts`). Message privacy is unchanged.
- **Adding a relative** creates the patient at the account holder's practices, linked to the holder (`Patient.accountLink`: holder and relation), marked `fromApp`, and emits `patient.created`: every Salvia Pro tab shows the toast "New patient from the patient app: Joe Martin (relative of Léa Martin)" with "Open file", plus a bell entry. Editing the relation updates the link; removing the relative unlinks the file and keeps it.
- **Relation "Partner" is now "Spouse"** (Spouse, Child, Parent, Other).
- **`Patient.address`** (added). Léa and Jean have one; Hugo no longer has a copy of Léa's phone.
- **Inherited contact:** a relative's phone, email and address are the account holder's when they have none (`contactFor`), shown "From Léa Martin's account" in the patient file and the appointment drawer, and in the Patients table's phone column and the pickers.
- **Patients table:** "New" badge per profile until that profile opens the file (`markPatientSeen`), "Relative of Léa Martin" tag, "All patients / My patients" for practitioners ("My patients": at least one completed consultation with them).
- **Patient file:** "Linked to Léa Martin's account · Spouse" with a link to her file; a Relatives section on the holder's file (relation and age); an Address row.
- **New appointment:** a practitioner books on their own agenda by default (before: the first shown agenda).
- **New patient form:** optional Address field.
- `DB_VERSION` 7: saved data from earlier versions gets a practice file for every relative on the account, the link, "Spouse" for "Partner", and a "New" badge for relatives that had no file.
- SDD §6.2, §6.3 and §10.4 updated; DECISIONS "The practice's patient database".

### Verified

- `npm run build`, `npm run lint`, `npm test` (13 files, 299 tests; +17 in `patients.test.ts`: every profile's list, a relative listed for each profile with the event, the per-profile "New" badge, link and relation, inherited contact, booking Joe with Dr. Laurent and seeing it in Léa's appointments, conversation privacy about a relative, the same through a second store instance and the BroadcastChannel, the version 6 → 7 migration; the old "relative booked online" test now checks a newcomer instead) and `npx prettier --check .` pass.
- Browser preview, after a reset: patient app at 390px adds Joe Martin (Spouse); Salvia Pro at 1440px shows "41 patients" live with the toast, Joe on page 2 with "New" and "Relative of Léa Martin" as Dr. Laurent and as Nadia; Nadia opens his file (contact from Léa's account, link to Léa; Léa's file lists Hugo, Jean and Joe); "New" stays for Dr. Laurent; she finds him with the global search by keyboard, books him with herself at 09:00 tomorrow from his file; the visit shows in her Agenda and in Léa's Appointments with "New" and "For Joe". "My patients" shows 38 of her patients. No console errors on a fresh load.

## Early arrivals: Arrived any time on the day, consultation from the start time (2026-12-15)

### Changed

- **Arrived can be set at any time on the appointment's day,** even hours early; the patient appears in Today's waiting room with a counter from the moment of arrival and the appointment time ("Arrived at 08:30 · appointment 14:00").
- **In consultation only once the start time is reached** (after Arrived); Done after In consultation; No-show after the start time. Disabled buttons explain "Available once the appointment time is reached (14:00)".
- **Time jumps no longer move a status set by hand** (history entries set by the clock are flagged `auto`), so an early arrival waits for "Start consultation" after the clock passes its start.
- `DB_VERSION` 6: saved data from versions 3–5 is migrated in place (today's old status steps are treated as the clock's).
- SDD §8.3 and §10.5 updated; DECISIONS "Early arrivals".

### Verified

- `npm run build`, `npm run lint`, `npm test` (12 files, 282 tests; +1 transition test for a 5-hour-early arrival, +1 store test for the whole early-arrival flow; the hand-set status and migration tests extended) and `npx prettier --check .` pass.
- Browser preview at 1440px, after Reset all data (08:30): Karim Bensaïd's 14:00 visit marked Arrived from the drawer; Start consultation, Finish and No-show disabled and described ("Available once the appointment time is reached (14:00)", "Start the consultation first.", "Only a confirmed appointment can be a no-show."); the waiting room shows him with the counter. Custom time 14:05: still Arrived ("Long wait · Waiting 334 min"), Start consultation enabled; started then finished from Today's timeline (focus kept on the row's next button), pending invoice added. Saved version-5 data migrated to 6 and its old clock-set visits moved on with the clock. Patient app Demo tools at 390px show the same simulated time. No console errors.

## Appointments on future days have no status (2026-12-15)

### Fixed

- **An appointment tomorrow or later could be marked Arrived** (and then In consultation, Done or No-show). The data layer now refuses those four statuses on a future day; cancel and reschedule still work.
- **The seed marked visits as Arrived up to 20 minutes before they started.** Everything later than the clock is now booked (or cancelled), with no invoice or document. Seeded cancellations are no longer dated in the future.

### Changed

- `transitions.ts`: reason `future_day`, `isFutureDay`, `VISIT_STATUSES`. Salvia Pro's status buttons explain it ("Available on the day of the appointment") and the appointment drawer says so under the status.
- `DB_VERSION` 5 with a real migration (`migrateData`, `repairStatuses`): saved data with invalid statuses is repaired in place, no manual reset needed.
- SDD §8.3 and §10.5 updated; DECISIONS "Appointments on future days have no status".

### Verified

- `npm run build`, `npm run lint`, `npm test` (12 files, 280 tests: +112 seed checks, i.e. every practitioner at Morning, Midday, Afternoon and Evening on a weekday and a Sunday, no invoice or document for a visit that hasn't happened, no history entry later than the clock; +1 transition test; +1 migration test; 2 store tests moved to today's visits) and `npx prettier --check .` pass.
- Browser preview at 1440px: the browser's saved version-4 data migrated to 5 with no future appointment carrying a visit status; a Wednesday appointment opened from the Agenda on Tuesday shows Confirmed, the explanation, and four disabled buttons that are focusable and described by "Available on the day of the appointment".

## Demo clock: the prototype starts in the morning (2026-12-15)

### Changed

- **A demo clock is the single source of "now"** for both apps and the data layer (`src/shared/data/clock.ts`). It starts at 08:30 on the real date on fresh data, after "Reset all data" and on a new day, then runs in real time. Remaining direct uses of the device clock moved to `now()`: "Today at…" (`formatRelativeDay`), ages, `.ics` files, the date picker's first month and Salvia Pro's bell entries.
- **Demo panel (both apps), "Demo time":** shows the simulated time; Morning 08:30, Midday 12:30, Afternoon 16:30, Evening 19:00, a custom time and Use real time. Shared by every open tab, kept until reset. Replaces Live / Morning / Afternoon / Evening.
- **Today's statuses follow the clock without breaking what exists** (`src/shared/data/dayStatuses.ts`): forward jumps only move visits forward and keep statuses set by hand; backward jumps undo what was recorded after the new time. Each automatic step is added to the visit's history; paid invoices are never touched.
- **"Demo time 08:30" badge** in the Today and Agenda headers.
- **The Agenda opens at the start of the working day** (about 08:00) instead of the current time.
- `DB_VERSION` 4 (`demo.clock` replaces `demo.timeOfDay`); older saved data is reseeded. Store action `setDemoTime(minutes | null)` replaces `setTimeOfDay`.
- SDD §8.3 and §10.5 updated; DECISIONS "Demo clock".

### Verified

- `npm run build`, `npm run lint`, `npm test` (12 files, 166 tests; +3 store tests for the default clock, hand-set statuses across jumps and the shared clock) and `npx prettier --check .` pass.
- Browser preview at 1440px: Today greets "Good morning" with "Demo time 08:30"; the Agenda opens at 08:00; the Demo panel jumps to 16:30 and to a custom 10:15 (announced in its status line, badge updated); an empty custom time shows its error and keeps focus in the field. No console errors.

## Salvia Pro: each profile sees only its own conversations (2026-12-11)

### Fixed

- **Critical privacy bug: every Salvia Pro profile could see every conversation.** Dr. Laurent saw patients' messages to Dr. Haddad, Dr. Nguyen, Inès Moreau and Nadia; Nadia saw all doctor–patient conversations. Each conversation now has exactly one practice-side participant, and only that profile sees, counts, opens, answers, marks read or is notified about it. Nobody has an override.
- **The patient's booking message** ("Message from the patient" in the appointment drawer) was readable by every profile; now only the appointment's practitioner reads it.

### Changed

- Data: `Thread.participantId` (practitioner id or `"front_desk"`); every message keeps its sender. `DB_VERSION` 3: older saved data is reseeded. The seed gives each profile 2–4 conversations of its own.
- New `src/shared/data/access.ts` (`canAccessThread`, `threadsForProfile`, `unreadCountForProfile`, `threadForProfile`) and `messageFactsForProfile` in `notices.ts`. The store refuses a reply or mark-read from a profile that isn't the participant.
- Salvia Pro: Messages list (filters Unread and All; "Assigned to me" removed), sidebar badge, Today's unread task, bell, toasts and announcements are scoped to the tab's profile (`lib/messages.ts`). Bell entries carry the profile; `salvia-pro-v1` version 5 drops old unowned message entries.
- `/pro/messages/:threadId` for someone else's conversation shows "You don't have access to this conversation" with "Back to Messages", never the content.
- "Send message" / "New message" create a conversation owned by the current profile. Cancel and move notices go to a conversation owned by whoever made the change.
- Patient app: a new message (and sharing a document by message) asks "Who are you writing to?" (the person's practitioners at that practice, or Front desk); the recipient shows on the conversation list and under the conversation's subject ("To Dr. Thomas Nguyen · Dermatologist"). Replies always go to the same participant.
- Demo tools: "Patient message" has a "Who receives it" select, defaulting to the tab's profile.
- Removed `useAssignedPatients`, `upgradeThreads` and its test.
- SDD §6.2 (confidentiality rule), §6.3 (recipient choice, who is notified) and §10.4 (`participantId`, server enforcement note) updated. QA and DECISIONS entries added, with the list of other places checked for leaks.

### Verified

- `npm run build`, `npm run lint` and `npm test` (12 files, 163 tests; +12 in `access.test.ts`, 2 store tests updated) pass.
- Browser preview: each profile's inbox at 1440px; direct URL denied; switching from an open conversation lands on the profile's page; a simulated patient message to Dr. Haddad reaches only her tab (toast, badge, bell); the drawer's booking message hidden from other profiles; at 390px, a new patient message to Dr. Nguyen with keyboard only, validation and the recipient in the header and list.
- Found and fixed while testing: the demo controls briefly shared the shell's React key, which left two shells mounted after a switch.

## Salvia Pro: a profile switch starts a new session as that person (2026-12-11)

### Fixed

- **Switching profile kept the previous profile's page.** As Dr. Haddad on Hugo Martin's Billing tab, switching to Nadia left her on that same page. A switch now goes to the profile's landing page, replacing the current history entry: practitioners land on Today (only their own agenda), Nadia on the Agenda (Practitioners side by side, all practitioners). This happens whatever page the tab was on, including the landing page itself.

### Changed

- A switch resets everything that belonged to the previous profile. Drawers, modals, popovers and menus close. The selected appointment or patient, search text, table filters, sorting, pagination, tabs, the agenda date and "Show cancelled" are cleared. The shell remounts for the new profile, and it shows no page until the landing page is reached.
- Focus moves to the landing page's h1. The announcement now names the role and the page: "Now viewing as Nadia, Front desk. Showing the Agenda."
- "Show cancelled" is per tab (part of the profile's context) instead of per device; `salvia-pro-v1` migrates to version 4.
- New `lib/switchProfile.ts` (`useSwitchProfile`, `useLanding`); `landingOf` in `lib/profiles.ts`.
- SDD §6.2 lists each profile's landing page. QA and DECISIONS entries added.

### Verified

- `npm run build`, `npm run lint` and `npm test` (12 files, 153 tests; +6 for the landing rule of all 5 profiles) pass.
- Browser preview at 1440px:
  - Dr. Haddad on Hugo's Billing tab → Nadia lands on the Agenda in Practitioners view, every agenda shown.
  - Nadia on Settings with "Show cancelled" on → Dr. Nguyen lands on Today, only his agenda, "Show cancelled" off.
  - A switch with the appointment drawer open closes it, and Back doesn't reopen it.
  - Focus goes to the h1 and the live region speaks the new wording.
  - The history entry is replaced, and the shared data is byte-identical after a switch.
  - Keyboard pass of the menu; `?` shortcut and skip link target still work.

## Seed tells one story in both apps; floating layers above sticky headers (2026-12-11)

### Fixed

- **Léa's soonest visit could belong to another practice** and never appear in Salvia Pro. The seed now gives the family's next visits to Canal Saint-Martin only: Léa with Dr. Laurent, in person, in 1–2 days at 09:30 (Home's "Next appointment"), and Hugo's video visit with Dr. Haddad later the same week (3–7 days ahead). Both appear in the Pro agenda at the same date, time and practitioner. Visits at other practices are at least 14 days ahead or in the past. A dental check-up with Dr. Amélie Rousseau (Centre Dentaire du Marais) about 20 days ahead keeps it realistic.
- **The practitioner selector opened behind the agenda's sticky column headers,** with Dr. Sofia Haddad cut off. Every dropdown, popover, menu, date picker, listbox and tooltip now renders in a portal at the end of `<body>` (`FloatingLayer`), positioned by hand with collision handling: flips up when there is no room below, shifts to stay on screen, scrolls when neither side is tall enough, follows its trigger on scroll and resize. Inside a drawer or modal it renders in that layer instead.
- **Esc inside a drawer closed the drawer** when a combobox list was open; now the first Esc closes the list, the next one the drawer.

### Added

- **Practice name on every appointment card** in the patient app (Upcoming and Past, Home's next appointment, the detail header), with a building icon.
- **z-index tokens** (`--z-index-base`, `raised`, `raised-top`, `sticky`, `dropdown`, `drawer`, `modal`, `toast`, `tooltip`, `skip-link` in `tokens.css`) used everywhere instead of `z-10`…`z-70`; an ESLint rule rejects numeric `z-*` classes. Drawers now sit below modals.
- `computeFloatingPosition` (`src/shared/lib/floating.ts`, 6 unit tests); `agendaAppointments()` extracted from the Agenda page.
- **Tests:** on every day of a week, morning and evening: Léa's next appointment is Dr. Laurent in person in 1–2 days within opening hours; the next 7 days only involve Canal Saint-Martin; other practices are ≥ 14 days ahead; every Canal Saint-Martin visit the patient app shows is placed in the Pro agenda (Week view and the practitioner's Day view) at the same start and practitioner.

### Changed

- **Saved data is reseeded once** (`DB_VERSION` 2), so the new seed shows today instead of tomorrow.
- Pro `Popover`: Tab past the panel's last control goes to the element after the trigger; Shift+Tab before the first goes back to the trigger. The visit-type filter shows in full at 1440×900 (its own 70dvh cap was removed; the layer caps it by the room available).
- SDD §9.3 updated; DECISIONS and QA entries added.

### Verified

- `npm run build`, `npm run lint` and `npm test` (12 files, 147 tests) pass.
- Browser preview at 1440×900, as Nadia and as each of the 4 practitioners: practitioner selector, notifications, user menu, visit-type filter and date picker on Today, Agenda (Day, Week, Practitioners), Patients, Messages, Teleconsultation, Billing, Insights and Settings; none is covered or cut off, focus moves in, Esc closes and returns focus to the trigger. Patient search combobox, the New appointment drawer's combobox, sidebar and chart tooltips checked too. Patient app checked at 390px.

## Conversations by sender, practice bookings, "Book an appointment" (2026-12-11)

### Fixed

- **Messages from different senders were mixed in one conversation.** Salvia Pro's appointment drawer continued the patient's latest conversation, and the practice's cancel/move notices did the same. "Send message" (patient file, appointment drawer, Messages) now always starts a new conversation with a required, prefilled subject; replying inside a conversation keeps it there. Notices about a visit go to a conversation about that visit.
- **First visit to Search didn't focus the search field** (lazy-loaded screen); the patient layout now waits for the new screen.

### Added

- **Senders.** Each message stores its sender's name and role, each conversation who started it (`MessageSender`, `src/shared/data/senders.ts`). Salvia Pro signs with the current profile (`useStaffSender`). Saved data without senders is upgraded on load. Seed messages are signed, plus one conversation started by Dr. Laurent for Léa.
- **Patient Messages:** one row per conversation with the sender's name and role, subject, preview, time and its own unread badge; newest first. Inside, "Nadia · Front desk" above each practice bubble; the subject is the title. The toast says "New message from Nadia · Front desk" and "View message" opens that conversation. Salvia Pro shows signatures and "Started by …" too.
- **Practice bookings in the patient app:** live in Upcoming (date order) and on Home when soonest, with a "New" badge until opened (`Appointment.seenByPatient`, `markAppointmentSeen`), and the toast "Your practice booked an appointment: Physiotherapy session, Monday 14 December at 10:30" with "View appointment".
- **"Book an appointment"** (primary, ≥ 44px) on Home below the search bar, on Appointments with the title, and in the empty Upcoming state. Opens Search with the field focused. "Book again" stays in Quick actions.
- SDD §6.1, §6.3 (two rows) and §10.4 updated; QA cases added.

### Verified

- `npm run build`, `npm run lint` and `npm test` (10 files, 85 tests) pass.
- In the browser preview, patient app at 390px and Salvia Pro at 1440px in two windows, no reload: every case in `docs/QA.md` ("Conversations, practice bookings and Book buttons"), with a keyboard pass of the new Home button.

## Salvia Pro: view as any of 5 profiles (2026-12-11)

### Added

- **User menu lists 5 profiles** (Dr. Camille Laurent, Dr. Thomas Nguyen, Inès Moreau, Dr. Sofia Haddad, Nadia) with avatar initials, name and role; the current one is checked. One click switches. Keyboard: `menuitemradio` with `aria-checked`, ↑/↓/Home/End, Esc closes and returns focus to the trigger. The switch is announced ("Now viewing as Dr. Thomas Nguyen").
- **Each profile opens with its defaults:** a practitioner sees only their own agenda, is greeted by name on Today ("Good afternoon, Dr. Nguyen") and gets the Agenda in Week view; the front desk sees all practitioners, side by side. The top bar picker can still be changed afterwards.
- **Per-tab profile** (`sessionStorage`): two Salvia Pro tabs can show two profiles; data still syncs between them.
- `lib/profiles.ts` (profile rules) with 8 unit tests.

### Changed

- **Today's tasks and Messages "Assigned to me" follow the practitioner filter.** A conversation belongs to the practitioner of the patient's last (or next) visit; pending invoices count only the shown practitioners' visits.
- **"New online booking" toasts** (and patient cancel/move toasts) appear only in tabs whose shown agendas include that practitioner.
- Settings › Team marks the current profile as "You"; per-practitioner settings open on the current practitioner.

### Fixed

- **Signed in as Dr. Laurent, Today showed "2 practitioners" (Inès Moreau and Dr. Sofia Haddad).** The practitioner selection was stored once for every tab and kept across sessions. It is now per tab, reset on every switch, and a practitioner never starts with a filter that leaves them out. Old stored selections, views and filters are dropped.

### Verified

- `npm run build`, `npm run lint` and `npm test` (9 files, 81 tests) pass.
- In the browser preview at 1440px: every case in `docs/QA.md` ("Salvia Pro profiles"), including a keyboard pass of the menu and a patient-app booking with Dr. Nguyen seen in three Pro tabs (Nadia, Dr. Nguyen, Dr. Laurent).

## Patient app: back from the appointment detail (2026-12-11)

### Fixed

- **"View appointment" after booking** replaces the confirmation, and the detail's back arrow goes to the Appointments tab (Upcoming). Neither the back arrow nor the browser Back button returns to the confirmation or a booking step. "Back to home" also replaces the confirmation.
- **The appointment detail's back arrow follows where it was opened from:** Home card → Home; Appointments list or confirmation → Appointments; no origin (direct link, notification) → Appointments. It never leads to a booking, reschedule or confirmation screen.
- **Reschedule:** after "Move appointment" the detail keeps the same back behavior; Reschedule is no longer behind it.
- **Cancel** now ends on the Appointments tab instead of the cancelled detail.
- **Booking close (X)** steps back past the abandoned steps, so the profile's back arrow can't reopen them.
- **Waiting room and "Call ended"** back arrows return to the detail instead of stacking a new one; "Go to documents" after a call replaces the call screen.
- `docs/QA.md` lists these cases; `docs/DECISIONS.md` has the rules and what else was checked.

### Verified

- `npm run build`, `npm run lint` and `npm test` pass.
- In the browser preview at 390px, tab bar visible throughout: every case in `docs/QA.md` ("Back from the appointment detail"), including browser Back after each.

## Patient app: tab bar always visible (2026-12-11)

### Changed

- **The bottom tab bar is on every signed-in screen** of the patient app, including search, the practitioner profile, every booking step and the confirmation, appointment detail, reschedule and cancel, the teleconsultation waiting room and call, message threads, document viewer and upload, and all Account subscreens. Only welcome and sign-in have none. It is rendered once in `PatientLayout`; `TabLayout` was removed.
- **Bottom sheets open above the tab bar,** which is never covered or dimmed. Tapping a tab while a sheet is open closes it and navigates.
- **Tapping a tab always opens its root screen,** including the active tab. The active tab (with `aria-current="page"`) follows the section: search, profiles and booking count as Home.
- **Booking drafts are kept for the session, per practitioner,** in a store. Leaving through the tab bar keeps every choice; the profile then offers "Continue your booking", which resumes at the step you left.
- **Confirmation screen:** "Back to home" (primary) and "View appointment" (secondary) in the sticky area, "Add to calendar" below the summary. After confirming, the browser Back button goes to the screen before the booking, not into the steps.
- "Call ended" has a back chevron to the appointment.
- The focused field stays above the on-screen keyboard (`useKeepFocusedFieldVisible`).
- SDD §8.1 (and the §7.1 confirmation line) now has the rule; `docs/QA.md` has a "tab bar always visible, no dead ends" check; `docs/DECISIONS.md` lists the decisions and the dead ends fixed.

### Verified

- `npm run build`, `npm run lint` and `npm test` pass.
- In the browser preview at 390px and 360px: the full booking flow both times (leave mid-flow through a tab, resume, confirm, Back), every signed-in route swept for tab bar, h1, back chevron and overlap, the cancel sheet and a tab tap, the call screen, sign out and sign in, a keyboard pass through the tab bar, and the framed phone at desktop width. Details in `docs/QA.md`.
- **Not checked:** a real on-screen keyboard (no device here).

## Invoice detail drawer (2026-12-11)

### Added

- **Invoice drawer in Salvia Pro**, opened by clicking or pressing Enter on a row in Billing or in the patient file's Billing tab: practice name and address, patient, practitioner, act, date, amount, payment method and status badge, plus a reference.
- **Mark as paid** for pending invoices, with the payment method. It writes to the store, adds "Invoice paid (method)" to the visit's history, and **shares the invoice with the patient** as an Invoice document: it appears live in the patient app's Documents with "New" and a toast (SDD §10.5, new rule).
- **Print / Save as PDF** for any invoice, through the browser's print dialog and a print stylesheet that prints only the invoice (no new dependency).
- Store test for the rule: one document, history entry, one `document.shared` event, nothing more on reimburse or edit.

### Changed

- Billing's "Mark as paid" row button opens the invoice drawer instead of the old "Record a payment" dialog, which was removed.
- `Invoice` has an optional `documentId` (the shared document).
- SDD §10.5 has the new rule; `docs/QA.md` has the flow.

### Verified

- `npm run build`, `npm run lint` and `npm test` (73 tests) pass.
- In the browser preview at 1440px with the patient app in a second tab: keyboard-only open → pay → focus on Print → Esc back to the row; the invoice arrived in Documents with "New" and a toast without reload; print layout shows only the invoice. Details in `docs/QA.md`.
- **Not checked:** the real print dialog (cannot be driven from the preview tools).

## Phase 6 — Portfolio-ready (2026-12-11)

### Added

- **QA checklist** in [`docs/QA.md`](QA.md): every item of SDD §6 and §7, the §8.4 states, the accessibility checks and the §11 definition of done, with how each was checked.
- **README** with the concept, how to run, a 2-minute demo script, design decisions, accessibility, structure, deploy steps and credits.
- **Deployment:** `vercel.json` (SPA rewrite, asset caching, `noindex` header); description, Open Graph and Twitter tags in `index.html`.
- **Lazy loading:** `/pro` and `/app` each load as their own bundle, Insights (Recharts) and the styleguide as their own chunks, with a `RouteFallback` status while loading. The main bundle went from 1,243 kB to about 384 kB (122 kB gzip), and the size warning is gone.
- **`@axe-core/react`** in development only (dev dependency).
- **Practice-side cancel or move now messages the patient** in their thread (SDD §6.3), with a unit test.

### Fixed

- **Accessibility (axe, serious):** names that didn't match the visible label on the home search link, day strip and agenda events; `aria-required` on the radio group fieldset; the scrollable profile preview can take focus; booking review rows are valid definition lists.
- **Accessibility (axe, moderate):** duplicate landmark names (toast regions, pagination on the styleguide) and content outside landmarks (phone caption, styleguide display options).
- **Keyboard:** after Finish on Today, focus goes to the new "Share a document" button; overlays don't steal focus back when it is already inside; saving opening hours keeps focus on the page.
- **200% text in the patient app:** the tab bar, headings, the Documents and Messages headers and the practitioner hours no longer overflow or overlap.
- **Consistency:** whole-euro prices on the patient appointment detail; slot labels use 24-hour `HH:mm`; the Insights legend label moved to `copy.ts`; bracket z-index and width values replaced by the scale and the `max-w-content` token.

### Verified

- `npm run build`, `npm run lint` and `npm test` (72 tests) pass.
- axe: zero serious or critical issues on every main route of both apps.
- Flows 7.1–7.7 in two tabs (patient at 390px, Pro at 1440px); keyboard-only 7.4, 7.5 and 7.6; 200% text; reduced motion. Details in `docs/QA.md`.
- **Not checked:** Lighthouse (manual, after deploying).

## Phase 5 — Pro app, part B: patients, messages, video, billing, insights, settings (2026-12-10)

### Added

- **Patients (SDD §6.2), at `/pro/patients`:** table with a filter (name, phone or email, accents ignored), sortable columns with `aria-sort` (sorting covers every patient, not just the page), 20 per page, and a "New patient" dialog that opens the new file.
- **Patient file, at `/pro/patients/:id`:** header with age, date of birth and allergy alerts (from tags and from notes); Send message, Share document and Book appointment. Tabs kept in `?tab=`: Overview, Appointments history, Documents, Notes (practice-only notes and tags) and Billing. Global search now opens the file.
- **Messages, at `/pro/messages`:** inbox with Unread / Assigned to me / All, thread view grouped by day with read receipts, four quick replies and Enter to send, and a "New message" form (`/pro/messages/new`, the patient can be preselected). Replies appear live in the patient app with an unread badge. Message notices link to the thread.
- **Teleconsultation, at `/pro/teleconsultation`:** today's video visits and the next 7 days. The mock room (`/pro/teleconsultation/:id`) has the stage, mic and camera toggles, a timer, the patient summary and an internal note. "Start call" moves the patient app into the call; "End call" marks the visit done (pending invoice), shows a summary and puts focus on "Share a document". The patient app shows "Call ended", and the document lands in their Documents with "New".
- **Finish → Share (SDD §7.4):** finishing a visit from the appointment drawer moves focus to its "Share a document" form. Video visits get an "Open video room" link.
- **Billing, at `/pro/billing`:** This week / This month / Last 30 days / All, a status filter and the top-bar agendas; totals for total, paid, pending and reimbursed; "Mark as paid" (with the payment method) and "Mark as reimbursed"; a real CSV export of the filtered rows (`salvia-billing-<period>-<date>.csv`, UTF-8 with BOM for Excel).
- **Insights, at `/pro/insights`:** last 30 days by week, with occupancy, online vs phone bookings, no-show rate and new patients (Recharts). Each chart has a summary line, a tooltip and a "Show as table" switch.
- **Settings, at `/pro/settings/*`:** Online booking (switch, how far ahead, minimum notice, per-practitioner new patients and teleconsultation), Visit types (add, edit, delete or hide), Opening hours (weekly editor per practitioner with validation, Save and Undo, plus exceptions), Reminders (SMS and email, with a preview), Team, and Practice profile with a live preview of the patient-app profile. All of it reaches the patient app straight away.
- **Store:** `updatePractice`, `updatePractitioner`, `updateInvoice`, `endCall`; `updatePatient` also takes notes and tags. New sync event `call.ended` (with tests).
- **Shared:** `buildCsv` / `downloadCsv` (`src/shared/lib/csv.ts`, with a test), controlled sorting on `Table` (`sort`, `onSortChange`) and `sortRows` for paginated tables.
- **Tokens:** chart colours (`--color-chart-1`, `--color-chart-2`, grid and axis), checked for colour-blind separation and contrast.
- **Not found page** for unknown Pro routes.

### Changed

- The placeholder page and the patient summary drawer are gone; every Pro sidebar link now leads to a real page.
- The patient app's video screen listens for `call.ended`.
- Moving between threads in Messages or sections in Settings puts focus on that panel's heading, not the page heading.

## Phase 4 — Pro app, part A: shell, Today, Agenda (2026-12-10)

### Added

- **Salvia Pro shell (SDD §6.2, §8.2):**
  - Sidebar of 240px that collapses to a 72px icon rail (tooltips on the right, unread messages count).
  - Top bar with the practice name, the agendas multi-select ("Only mine" / "Show all"), global patient search (`/`), "New appointment" (`N`), the notifications bell and the user menu (switch between Dr. Camille Laurent and Nadia at the front desk).
  - Skip link, a notice below 1024px, and the keyboard shortcuts dialog (`?`).
  - Focus moves to the page heading after each route change. Sections built in later phases show a placeholder page with links to Today and Agenda.
  - Device-level Pro session (`salvia-pro-v1`): role, agenda selection per role, sidebar, agenda view, show-cancelled, visit-type filter, notifications. Reset data doesn't clear it.
- **Today (SDD §6.2, §7.4), at `/pro/today`:**
  - Live KPIs: appointments today (with "still to come"), in the waiting room, online bookings in the last 24 h, no-shows this week.
  - Timeline of today's appointments with status badges, a "Now" marker and the next status step on each row (Mark arrived → Start consultation → Finish).
  - Waiting room with a live waiting-time counter, a "Long wait" badge from 15 min, and "Start consultation". Changes are announced politely.
  - Tasks: unread messages, finished visits without a shared document (the first three as shortcuts to "Share a document"), and pending invoices.
  - All of it follows the agendas selected in the top bar.
- **Agenda (SDD §8.3), at `/pro/agenda`:**
  - Day, Week and Practitioners side-by-side views. Week is the default for Dr. Laurent and Practitioners for Nadia (front desk); each role remembers its own view (`D`, `W`, `P`), Today (`T`), previous/next (`←`/`→`) and a date picker. The date is kept in `?date=`.
  - 07:00–20:00 grid with 15-minute lines and stronger hour lines, a current-time line with a dot, and shading outside opening hours. Days when nobody is open are marked "Closed".
  - Events with a 3px left border in the visit-type colour on its soft fill, showing time, patient, visit type, practitioner (when several agendas share a column), and icons for video, new patient and online booking. A small status badge, or just its icon on short events. Overlapping events share the width side by side.
  - Cancelled appointments are hidden by default; the "Show cancelled" switch shows them muted, labelled "Cancelled".
  - Blocked time is hatched and labelled. Opening it shows the details, "Remove block" and "Book in this time anyway".
  - Legend of visit-type colours (plus blocked and outside hours) and a visit-type filter grouped by practitioner.
  - "No appointments. Enjoy the calm." on an empty day. It stays visible while scrolling.
  - **Keyboard (roving tabindex):** the grid is one tab stop. ↑/↓ move by 15 minutes or to the next appointment, ←/→ move between columns (and between overlapping appointments), Page up/down move by an hour, Home/End go to the start or end of the day, and Enter opens the appointment or books the free time. Every cell and event has a full spoken label.
- **Appointment drawer (SDD §6.2, §10.5):**
  - Status with transitions that stay visible when not allowed (disabled with a reason), patient summary, details, internal note, and "Share a document" after Done.
  - Reschedule, Cancel with a reason and Message patient, then the history.
  - Drawers live in the URL (`?drawer=…`), so Back closes them and toasts or the bell can open them from any page.
- **New appointment drawer (SDD §7.5):** search an existing patient or add one inline (name, date of birth, sex, phone); practitioner, date, start time, visit type (the end time follows), mode and source; internal note. An overlap, blocked time, outside opening hours or a time in the past shows a warning, and the button becomes "Book anyway".
- **Block time dialog:** practitioner, date, from/to, reason and details. If appointments are already booked in that time, it warns and the button becomes "Block anyway"; those appointments stay booked.
- **Live updates from the patient app (SDD §6.3):** a toast (polite live region) with "Open", an entry in the bell, and a highlight on the agenda event for new online bookings, cancellations and reschedules. New messages and documents get a toast too.
- **Store:** `allowOverlap` on `createAppointment` and `rescheduleAppointment`, for "Book anyway" (with a test).
- **Tokens:** sidebar, rail, top bar, agenda quarter row, hour gutter and Pro content width (`--container-content`), plus the `bg-hatched` utility.

### Changed

- **Tooltip:** shows on keyboard focus only after a Tab press, so a dialog that focuses its Close button no longer needs Escape twice. It also supports `side="right"`.
- **Combobox:** has a `hideLabel` option.

### Verified

- `npm run build`, `npm run lint` and `npm test` (67 tests) pass.
- Browser preview at 1440×900 and 1280×800, plus the notice at 900px.
- **B2B2C loop in two tabs:** booking at 18:20 on mobile showed up live on `/pro/agenda` (count +1, highlighted event, "New online booking" toast, bell 1 unread). Mark arrived, Start consultation and Finish on desktop updated the patient's appointment to "Checked in", "In consultation" and "Done", with no reload.
- **Keyboard pass on the agenda:** a single tab stop; arrows, Page up/down, Home/End; Enter on a free cell opens New appointment with that time and practitioner; Esc returns focus to the cell. `D`/`W`/`P`, `←`/`→`, `T`, `N`, `/` and `?` work.

## Phase 3 — Patient app, part B (2026-12-10)

### Added

- **Appointments (SDD §6.1, §8.1):**
  - Upcoming and Past tabs (the tab is kept in `?tab=past`), with an empty state on each.
  - Appointment details: status and mode badges, date, practitioner, a live status banner (`aria-live`), the visit details, and a History list.
  - Manage: Add to calendar (a real `.ics` download), Message the practice (opens the existing conversation or a prefilled new one), Reschedule, and Cancel.
  - Where: map placeholder plus "Get directions" (opens OpenStreetMap in a new tab). Shown for upcoming in-person visits only.
  - Preparation checklist with progress, saved per appointment on this device. Video visits get their own items. Children under 16 get "Health booklet" instead of "ID".
  - Past visits: "Documents from this visit" (same patient and practitioner, up to 14 days after) and "Book again".
  - **Cancel sheet:** a required reason (radio group), a notice within 24 h, then a toast, and focus moves back to the page heading.
  - **Reschedule:** reuses the booking time picker. A conflict reopens the lost day with an error. On success it goes back to the details instead of adding a history entry.
- **Video consultation (SDD §7.3), at `/app/appointments/:id/video`:**
  - Device check (camera and microphone switches, mock preview, "Test sound"), then the waiting room, the mock call, and an ended screen.
  - The call starts only when a `call.started` sync event for this appointment arrives, in this tab or another one. The waiting room has a "Simulate doctor joins" demo button, and Demo tools has the same action.
  - The call has a timer and a toolbar: mute, camera (both toggle buttons with `aria-pressed`), and end call.
- **Messages (SDD §8.4):**
  - Conversation list, latest first, with unread weight and counts.
  - Conversation view: day separators, attachments, "Sent"/"Read" receipts, and a composer (Enter sends, Shift+Enter adds a line).
  - Attach a document from Documents, or upload one and come straight back with it attached.
  - New message: practice, person, subject and message, prefilled when opened from an appointment.
  - Opening a conversation marks it read; the Messages tab badge updates live.
- **Documents:**
  - Filters by person (chips) and type (select), kept in the URL, with a screen-reader count and two empty states ("No documents yet" and "No documents match" with "Clear filters").
  - Viewer: mock document page, details, Download (a real generated PDF), Send to a practice, and Delete for your own uploads only.
  - Upload: mock "Take a photo" or a real file picker, type, person and title. When opened from a conversation, it returns there with the file attached.
  - A "New" badge for documents the practice shared and you haven't opened. Home shows a card for them.
- **Account:**
  - Profile (edit sheet with validation).
  - Relatives: list, add, edit, remove. Adding creates a Patient record. Removing only unlinks the person from this account.
  - Notification and privacy switches, saved on this device.
  - Help (FAQ, email support, emergency numbers).
  - Demo tools: practice reply, shared document, practice moves an appointment, doctor joins, plus the shared network, time-of-day and reset controls.
  - Sign out.
- **Live updates (SDD §8):** practice-side sync events show a toast with a "View" action, or a quiet screen-reader announcement:
  - Toasts: new, cancelled or moved appointments; new messages; new documents; the call starting.
  - Quiet announcements: status changes and Reset.
  - A new message in the conversation you're reading is announced without a toast.
  - The Messages and Documents switches turn their toasts off.
- **Shared helpers:**
  - `shared/lib/pdf.ts`: a minimal PDF writer, used for document downloads.
  - Patient `lib/` helpers: appointments, messages, documents, demo actions, maps, dates, slot calendar, nav, sync notices.
- **Store:** `updatePatient`, `updateRelation`, `removeRelative`, and `deleteDocument` (own uploads only; also unlinks the document from messages).
- **Tests:** a PDF test and two store tests, bringing the total to 66.

### Changed

- **The booking time picker moved into `SlotPicker` and `useSlotCalendar`,** so Booking step 4 and Reschedule share it.
- **`AddRelativeSheet` is now `RelativeSheet`** and also edits relatives.
- **The practitioner profile uses the shared `MapPlaceholder`.**
- **Patient session** now holds notification and privacy preferences and checklist ticks. Older saved sessions get the defaults.
- **Sync notices moved** from `copy.ts` into `lib/syncNotices.ts`.
- **`DemoToolsPanel` (hub)** takes a custom "Simulate" group and a heading level, so the patient app can embed it.
- **Screen children no longer shrink,** so buttons on long screens keep their height.
- The Messages and Documents header buttons hide while their empty state shows the same action.
- The "Coming in the next phase" placeholders are removed.

### Verified

- Build, lint and the 66 tests pass. No console errors.
- At 390px in the browser preview:
  - Reschedule, Cancel (validation, focus), and the Past details with their documents.
  - Video: check, waiting room, a call started from another tab, mute, end.
  - Messages: send, attach after an upload, a live reply with its announcement, read receipts, new message with validation.
  - Documents: filters, empty states, Send to a practice, upload with validation, delete.
  - Account: profile validation and save, relatives add, edit and remove down to the empty state, switches (the message toast really stops), Help, Sign out.
  - Empty states after removing data; Reset data; Home's new-documents card and badges.
- Keyboard: tabs with arrow keys, switches with Space, FAQ with Enter. Focus moves to the heading or the next field after each action.

### Not verified

- The within-24 h cancel notice (no seed appointment was inside 24 h).
- Clicking Download and Add to calendar in the browser (both are covered by unit tests).
- "Test sound" audio output.
- The `failNextRequest` error states on the new screens.
- Starting the call from Salvia Pro (that comes in Phase 5).

## Phase 2 — Patient app, part A (2026-12-10)

### Added

- **Patient app shell (`src/apps/patient`):**
  - `Screen` (a `<main>` with a fixed header, a scrolling body and a fixed footer), `AppBar` (44px back button, title, optional action), `LargeTitle`, `StickyCta`, `Section`.
  - Bottom `TabBar`: Home, Appointments, Messages, Documents, Account. Messages counts unread conversations and Documents counts new shared documents, both live from the store.
  - Sign-in guard. After each navigation, focus moves to the new screen's h1, or to a field marked `data-autofocus`.
  - Toasts stay inside the phone, at the top.
- **Session (`session.ts`):** sign-in state and up to 5 recent searches, saved under `salvia-patient-v1`.
- **Onboarding:** Welcome (3 calm cards, skippable) and a mock sign-in as Léa Martin.
- **Home (SDD §6.1):**
  - Greeting by time of day.
  - Search field that opens Search.
  - Next-appointment card, or an empty state.
  - Quick actions: Book again, Teleconsultation (Search with the video filter on), Upload a document.
  - Your practitioners.
  - Health reminders for relatives.
- **Search:**
  - Query and location; results in your area first, then a "Nearby" group.
  - Recent searches and popular specialties.
  - Skeleton while loading (via `mockRequest`), an error banner with Retry, and an empty state with suggestions.
  - Practitioner cards with the next 3 slots; tapping a slot starts booking with it pre-selected.
  - Filters sheet: availability, visit type, languages, accepts new patients, sector. The Apply button shows the live result count.
  - The search lives in the URL, so Back and reload keep it.
- **Practitioner profile:**
  - Header and badges; About, Visit types and fees, Languages, Address and access (map placeholder + "Open in Maps"), Opening hours, Payment methods.
  - Sticky "Book appointment" with the next available time. A "Call" button replaces it when online booking is off.
- **Booking flow (SDD §7.1), at `/app/book/:practitionerId/{who,history,visit-type,slot,review,done}`:**
  - Stepper on every step. Choices are kept when going back, and survive a reload (sessionStorage). Opening a later step directly sends you to the first unanswered one.
  - **Step 1, who:** me or a relative, or add a relative in a sheet (the form validates, shows errors under fields and focuses the first invalid one).
  - **Step 2, history:** shows the last visit on record. "No" with a practitioner not taking new patients shows a kind explanation and alternatives.
  - **Step 3, visit type:** filtered for new or existing patients, with an in-person/video choice where both are offered.
  - **Step 4, date and time:** 14-day strip with "Earlier/Later dates", days without slots disabled and labelled, "Next available: Fri 18" when 2 weeks are full, times grouped by part of day. Arrow keys move between days and between times.
  - **Step 5, review:** summary with "Change" links, an optional message, and opt-in reminders.
  - **Confirm** re-checks the slot through `createAppointment`. If it was taken meanwhile, step 4 opens on that day with an inline error and fresh times. A network error shows a banner with Retry.
  - **Confirmation:** "Add to calendar" (a real `.ics` download), View appointment, Back to home. Back can't reopen the finished flow.
- **"Coming in the next phase" placeholders** for Appointments, Messages, Documents, Account and appointment details. Account has Sign out.
- **Shared helpers:**
  - `shared/lib/ics.ts`.
  - `shared/lib/roving.ts`: geometric arrow-key navigation.
  - `shared/lib/text.ts`: accent-insensitive matching, now also used by Combobox.
- **Tests:** an ics test and a store test, bringing the total to 63.

### Changed

- **`createAppointment`:**
  - Booking with a practice adds it to the patient's `practiceIds`, so a relative booked online appears in Salvia Pro → Patients (SDD §6.3).
  - The new optional `remindersAccepted` adds "Reminders accepted" to the history.
- **`ToastProvider`** takes `position="top" | "bottom"`.
- **`Avatar`** has an `xl` size (80px) for the profile header.
- **`FieldShell`:** the always-present, empty error live region no longer adds an 8px gap under every field.
- **Global CSS:** elements focused by script that aren't interactive (headings, banners) get no focus ring.
- The old `PatientPlaceholderPage` is removed.

### Verified

- Build, lint and the 63 tests pass. No console errors.
- **Screens checked at 390px and 360px:** welcome, sign-in, home, search (results, empty, filters), profile, every booking step, the confirmation and the placeholders. No horizontal overflow at 360px. The phone frame was checked at 1440px.
- **Keyboard pass on the booking flow:** Tab/Space/Enter through steps 1–5; arrow keys in the day strip and across time groups; focus moves to each step's heading.
- **Conflict re-check:** a second tab booked the chosen slot; Confirm sent the user back to step 4 with the error, and the slot was gone.
- **Saved data:** `localStorage['salvia-db-v1']` contains the new online appointment (status booked, the patient message, history "Booked online", "Reminders accepted").
- **Sign out** returns to Welcome, and every `/app` route redirects there until you sign in again.
- **Not checked in the browser:**
  - The "Next available" jump on step 4: no practitioner in the seed has 2 full weeks.
  - The network-error banner on Review: the patient app's demo tools come in Phase 3.
  - The "Add to calendar" download click. The file content is covered by the unit test.

## Invoicing rule (2026-12-09)

### Added

- **SDD §10.5 rule:** marking an appointment as Done creates a pending invoice (`invoices.ts`, `changeStatus` in `store.ts`).
- **Today's Done visits get pending invoices,** both in the seed and after "Jump to time of day".
- **Selectors:** `invoicesForPatient` and `invoiceForAppointment`.
- **4 tests,** bringing the total to 61.

## Phase 1 — Shared mock backend (2026-12-09)

### Added

- **Data model (`src/shared/data/types.ts`):** the data model of SDD §10.4, plus the `Db` and demo state types and a `Result` type for actions that can be refused.
- **Seed (`seed.ts`), deterministic and relative to today:**
  - 6 practices and 12 practitioners, each with 3–6 visit types at Paris prices and weekly hours.
  - 40 patients, including Léa, Hugo and Jean Martin.
  - About 1,960 appointments: the practice's past 30 days and next 21 days, with Dr. Laurent about 65% booked and 14 appointments today.
  - Léa's account as described in SDD §9.3.
  - Invoices, documents, and message threads with unread messages on both sides.
- **Store (`store.ts`):** a Zustand store persisted under `salvia-db-v1`, with typed actions:
  - **Appointments:** create, update, cancel, reschedule, change status, start call.
  - **Patients:** create patient, add relative.
  - **Messages:** send message, mark read.
  - **Documents:** share, upload, mark seen.
  - **Settings:** save or delete visit types, update weekly hours, add or remove time blocks, update booking settings.
  - **Demo:** reset data, time of day, network failure.
- **Slot engine (`slots.ts`):** slot generation and conflict detection, exactly as SDD §10.5.
- **Status rules (`transitions.ts`).**
- **Read helpers (`selectors.ts`).**
- **Demo clock (`clock.ts`).**
- **`mockRequest()` (`request.ts`):** fake latency and one-shot network errors.
- **Cross-tab sync:**
  - `sync.ts`: storage-event rehydration and `BroadcastChannel('salvia')` with typed events.
  - `useSyncEvents` and `useSyncNotifications`, which show toasts and aria-live notices on the other side.
  - Mounted in the Salvia Pro and Salvia layouts.
- **Formatters (`format.ts`):** time ranges, "Tuesday 14 January at 09:30", Today/Tomorrow, durations, ages, phone numbers, short prices, day keys.
- **Demo hub at `/`, rebuilt:**
  - Intro and two large app cards, each with an "Open in a new tab" link.
  - The two-tab tip and a styleguide link.
- **Demo controls:**
  - A floating "Demo" button and panel on the hub and in Salvia Pro.
  - Simulate an online booking or a patient message.
  - Fail the next request.
  - Jump to time of day.
  - Reset all data, with a confirmation.
- **Vitest, with `npm run test` and `npm run test:watch`:** 57 tests over slots, conflicts, transitions, seed guarantees and store actions.

### Changed

- `MotiveColor` moved to `shared/data/types.ts`; `shared/ui/motive.ts` re-exports it.
- `uid()` adds a random suffix, so two tabs never create the same id.

### Verified

- Two tabs in the browser preview:
  - A booking, a message and a document reached the other tab live.
  - Time of day and reset reached the other tab through the storage event.
  - Patient notifications only covered Léa's family.
- The temporary sync debug section on `/styleguide` was removed afterwards.

## Phase 0 — Project setup and design system (2026-12-09)

### Added

- **Project setup:**
  - Vite 8, React 18 and strict TypeScript (with `noUncheckedIndexedAccess`).
  - Tailwind CSS v4.
  - ESLint 9 with `jsx-a11y`, `react-hooks` and `react-refresh`.
  - Prettier.
  - Scripts: `dev`, `build`, `lint`, `format`.
- **Runtime dependencies from SDD §10.1:** React Router 7, Zustand, date-fns, lucide-react, Figtree variable, Recharts.
- **`src/styles/tokens.css`:**
  - Every token from SDD §4.1–4.5 (colors, type scale, weights, spacing, layout sizes, radius, elevation, motion, icon stroke, focus ring), mapped into Tailwind via `@theme`.
  - Tailwind's default palette and scales are reset.
- **`src/styles/globals.css`:**
  - Base styles: `html` at 100%, body on `--color-bg` / `--color-text` in Figtree.
  - Global focus-visible ring and reduced-motion rule.
  - `ui-hover` / `ui-active` variants and PhoneFrame layout rules.
- **Shared component library (`src/shared/ui`):**
  - **Actions and navigation:** Button, IconButton, Link, SegmentedControl, Chip, FilterChip, Tabs, Table, Pagination, Stepper.
  - **Form fields:** TextField, TextArea, Select, Combobox, Checkbox, RadioGroup, Switch, DatePicker.
  - **Display:** Badge, StatusBadge, CountBadge, Avatar, Card, ListItem, EmptyState, Skeleton.
  - **Feedback and overlays:** Toast, Banner, Modal, BottomSheet, SidePanel/Drawer, Tooltip.
  - **Booking and mobile:** TimeSlotButton, PhoneFrame.
  - **Accessibility helpers:** SkipLink, VisuallyHidden, Spinner.
  - Every component supports comfortable and compact density.
- **Hooks (`src/shared/hooks`):** `useFocusTrap`, `useLiveRegion` / `announce`, `useMediaQuery`, `useKeyboardShortcuts`, `useDocumentTitle`, `usePresence`.
- **Helpers (`src/shared/lib`):** `cn`, contrast and focus helpers, en-GB date / time / price formatting (including the full-sentence time-slot labels), `uid`.
- **Routes:**
  - `/`: placeholder demo hub.
  - `/styleguide`.
  - `/pro/*`: placeholder pages with a skip link and per-route titles.
  - `/app/*`: placeholder inside `PhoneFrame` (framed from 768px, full screen below), with a bottom-sheet check.
  - Not-found page.
- **`/styleguide`:**
  - Color swatches with live hex values.
  - 35 contrast checks, all passing WCAG 2.2 AA.
  - Type scale, weights, spacing, layout sizes, radius, elevation, motion demo and icon sizes.
  - Every component in every state, with a comfortable/compact switch and accessibility notes.
- **Folder structure from SDD §10.3,** with `copy.ts` per app.
- `docs/DECISIONS.md` and this changelog.

### Changed

- `CLAUDE.md` moved to the project root; `Docs/` renamed to `docs/`.

### Verified

- `npm run build` and `npm run lint` pass with 0 errors and 0 warnings.
- `/styleguide` checked in the preview at 1440px and 390px: no horizontal scroll, no console errors.
- Keyboard pass in the browser:
  - **Modal and BottomSheet:** focus moves in, Tab wraps, Esc closes and returns focus.
  - **Combobox:** typing filters, Enter selects.
  - **DatePicker:** arrow keys move through days.
  - **Tabs:** arrow keys and Home/End move between tabs, skipping disabled ones.
  - **`/pro`:** the skip link works.
