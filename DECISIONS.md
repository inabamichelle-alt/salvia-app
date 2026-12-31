# Decisions

Choices made where the SDD was silent or ambiguous. Newest first within each phase.

## Phase 0 — Setup and design system (2026-12-09)

### Project layout

- **`CLAUDE.md` moved to the project root** and **`Docs/` renamed to `docs/`** so Claude Code loads `CLAUDE.md` automatically and paths match SDD §10.3 (git is case-sensitive even though macOS is not).
- **Path alias `@/` → `src/`.** Resolved with `fileURLToPath` because the project folder name contains spaces.
- Routing lives in `src/router.tsx`; the entry is `src/main.tsx`. Neither is listed in §10.3, so they sit at the `src/` root.

### Dependencies

- **ESLint pinned to v9.** `eslint-plugin-jsx-a11y` 6.10 does not support ESLint 10 yet.
- **React Router v7** (`react-router` package, data router via `createBrowserRouter`). It supports React 18.
- **Tooling packages that §10.1 implies but doesn't name:** `@vitejs/plugin-react`, `@tailwindcss/vite`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `eslint-config-prettier`, `globals`, `@types/*`. No runtime dependency outside §10.1.
- **No Radix.** Dialogs, tooltips and tabs are built in-house. Accessibility was achievable without it (see below).
- **Recharts, Zustand and date-fns** are installed now as listed. Only date-fns is used in Phase 0.

### Tokens (`src/styles/tokens.css`)

- **All tokens live in Tailwind v4 `@theme static`.** Each token is both a CSS variable and a utility (`--color-primary` → `bg-primary`). `static` makes sure every variable is emitted, because the styleguide reads values at runtime.
- **Tailwind's defaults are reset** for colors, type sizes, font families and weights, radii, shadows and easings (`--color-*: initial`, …). Classes like `bg-red-500`, `text-lg`, `font-bold` or `shadow-md` therefore don't exist, which enforces "tokens only". Tailwind's spacing step (`0.25rem`) is kept: it is exactly the SDD's 4-pt grid.
- **Semantic token names** (the SDD gives only hex values): `--color-{success|warning|error|info}` for text/icon and `--color-{…}-soft` for backgrounds. Motive colors are `--color-motive-{name}` and `--color-motive-{name}-soft`.
- **Tokens added beyond the SDD:**
  - `--color-on-primary` (#FFFFFF): text and icons on filled primary or error buttons. Named for its role, not "white".
  - `--color-error-hover` (#8F1E18): destructive button hover. The SDD defines no hover for red; white text on it is 8.87:1.
  - `--color-scrim`: `--color-text` at 40% behind modals, sheets and drawers.
  - `--shadow-up`: shadow-1 flipped upward, for the sticky bottom CTA area (§8.1 asks for a "subtle top shadow").
  - `--radius-device` (48px): only the PhoneFrame outline.
  - **Layout sizes as spacing tokens,** so they become utilities: `--spacing-touch` (44), `--spacing-cta` (52), `--spacing-tabbar` (64), `--spacing-row-compact/comfortable` (48/56), `--spacing-screen` (20), `--spacing-page` (32), `--spacing-card` (24), `--spacing-drawer` (400), `--spacing-phone-w/h` (390×844), `--spacing-icon-sm/md` (20/24).
  - `--container-prose: 70ch` for max reading width, and `--container-modal` (32rem).
- **Font weights are named** `regular`/`medium`/`semibold`. 700+ doesn't exist.
- **Icon stroke** is set once globally (`svg.lucide { stroke-width: var(--icon-stroke) }`) instead of on every icon.
- **Motion:** transitions only animate `opacity`/`transform`, so hover color changes are instant. Under `prefers-reduced-motion` every transition and animation runs in 1ms.

### Components (`src/shared/ui`)

- **Density:** a `DensityProvider` context plus an optional `density` prop on every component. `PhoneFrame` and `BottomSheet` force comfortable; `Modal`, `Drawer` and the Pro layout force compact.
- **Static state specimens:** two custom variants, `ui-hover` and `ui-active`, plus a global `[data-force~="focus"]` rule. They let the styleguide render hover, active and focus without a pointer (`<Button data-force="hover">`). Hover variants skip disabled and `aria-disabled` elements.
- **Select is a styled native `<select>`.** It gives the best keyboard, screen-reader and mobile-picker behavior. The searchable case is `Combobox` (ARIA 1.2 list autocomplete, accent-insensitive so "lea" finds "Léa").
- **Checkbox, Radio and Switch use native inputs** with `appearance: none`. That keeps native semantics, keyboard support and form behavior. Switch is a checkbox with `role="switch"`.
  - Radios don't share the checkbox classes: a radio group with nothing selected matches `:indeterminate` in CSS.
- **Overlays:**
  - `Modal`, `BottomSheet` and `Drawer` share one `Overlay` base: portal, scrim, `role="dialog"` + `aria-modal`, the `useFocusTrap` hook (Tab wrap, focus pulled back if it escapes, Esc, return focus to the trigger), scroll lock, and enter/exit transitions via `usePresence`.
  - `inert` is not applied to the rest of the page; `aria-modal` plus the trap cover it.
  - The Drawer is always modal for now. A non-modal agenda drawer can be added with the Agenda phase if needed.
- **BottomSheet renders inside `PhoneFrame`.** The frame provides a portal container, so sheets stay inside the phone on desktop. Outside a frame they portal to `<body>`, capped at the phone width.
- **Tooltip:**
  - It shows on hover (300ms) and on keyboard focus, and Esc hides it without closing the surrounding dialog (WCAG 1.4.13).
  - IconButton tooltips aren't linked as a description because they repeat the accessible name.
- **TimeSlotButton and DatePicker days stay focusable when unavailable** (`aria-disabled`, not `disabled`). Arrow-key grids can then reach them and announce why. Unavailable is also struck through, not only greyed out.
- **Table row click is a pointer shortcut only.** The row-header cell becomes a real button for keyboard users.
- **Toasts never time out when they have an action,** and they pause while hovered or focused (SDD §5.13). The toast stack has a `contained` option for rendering inside the phone frame later.
- **StatusBadge mapping:**

  | Status               | Tone    | Icon           |
  | -------------------- | ------- | -------------- |
  | Confirmed (`booked`) | primary | calendar-check |
  | Arrived              | accent  | user-check     |
  | In consultation      | info    | stethoscope    |
  | Done                 | success | check-check    |
  | No-show              | error   | user-x         |
  | Cancelled            | error   | ban            |
  | Pending              | warning | —              |
  | Paid                 | success | —              |
  | Reimbursed           | info    | —              |

- **Avatar initials use `--color-text`** on the soft motive fill (≥ 11:1 everywhere). Motive colors as text on their own fill would fail 4.5:1 for small text.
- **Card padding:** 16px in comfortable density (mobile, §8.1) and 24px in compact (desktop, §4.3).

### Layout

- **The PhoneFrame breakpoint is pure CSS** (`min-width: 48rem`), with no JS media query, so there's no layout flash.
- **At 1440×900 the framed phone (844px) plus its caption is slightly taller than the window,** so the page scrolls a little. Kept to respect the SDD's 390×844 size.

### Styleguide

- **Swatch hex values and contrast ratios are computed live** from the CSS variables. They can never drift from `tokens.css`.
- **The density switch defaults to compact at ≥1024px and comfortable below.**

## Phase 1 — Shared mock backend

### Data model

- **SDD §10.4 is followed field by field.** Additions are marked "(added)" in `types.ts`:
  - `Practice.area` ("Paris 10e") for search results.
  - `Patient.practiceIds`, so the Pro patient list can be limited to patients the practice knows.
  - `DbData.seededOn`, for the day-change reseed below.
  - The demo state (`timeOfDay`, `failNextRequest`).
  - A `data.reset` sync event.
- **`Document` is named `HealthDocument`.** `Document` would shadow the DOM's global type.
- **`MotiveColor` now lives in `shared/data/types.ts`.** `shared/ui/motive.ts` re-exports it, so data never depends on UI.

### Seed

- **Deterministic:** mulberry32 with a fixed seed, plus fixed ids (`apt_0001`, `pat_001`…). The same day always gives the same data.
- **Fresh each day:** when the saved data was seeded on an earlier day (or is malformed), the app reseeds on load. Demo changes therefore reset overnight. The alternative, shifting old data forward, would keep changes but leave today's statuses wrong.
- **Dr. Laurent always has 14 appointments today, even on a Saturday afternoon or a Sunday when she is normally closed.** SDD §9.3 asks for 14 today, and the Today screen is the demo's starting point. Every other appointment respects opening hours; a test checks this.
- **Today's statuses come from the time of day:**
  - finished visits are Done, with about 8% No-show
  - a visit that has started is In consultation
  - a visit starting within 20 minutes is Arrived
  - later visits are Booked
- **Volume is kept light for localStorage:**
  - Practices outside Salvia Pro get bookings for the next 14 days only, at about 30% occupancy.
  - Past visits keep only their creation and outcome history.
  - The whole store is about 810 kB, and a write takes about 8 ms.
- **Opening hours:**
  - Dr. Laurent works Monday to Friday 08:30–12:30 and 14:00–19:00, plus Saturday morning.
  - Everyone is closed on Sunday.
- **Booking settings:**
  - Canal Saint-Martin: 28-day booking window and 2 hours' minimum notice.
  - Other practices: 60 days and 1 hour.

### Rules

- **Status rules live in `transitions.ts`,** alongside `slots.ts`. They are pure functions, shared by the store, both apps and the tests.
- **Touching appointments don't conflict:** end 10:30 and start 10:30 is fine. Intervals are half-open.
- **Cancelled appointments free their slot.** Every other status, including Done and No-show, keeps it.
- **The booking window covers today plus `bookingWindowDays` days.**
- **The front desk can book outside opening hours (`allowOutsideHours`); online booking can't.** Both re-check conflicts at save time.
- **A time block over existing appointments is refused unless forced.** The UI will ask first.
- **Deleting a visit type that has appointments deactivates it instead,** so history stays readable.
- **No-show is allowed for a booked appointment once its start time has passed,** even before it ends.

### Sync

- **Order of operations:** the sender writes localStorage, then posts to `BroadcastChannel('salvia')`. The receiver rehydrates before handling the event, so its toast text can read the new data.
- **A side ignores its own events.** Each app shows only what the _other_ side did, whether it happened in another tab or in the same one (for example, Demo controls inside Salvia Pro act as the patient side).
- **The wording of notifications lives in each app's `copy.ts`** (`proSyncNotice`, `patientSyncNotice`). `shared/data/notices.ts` only gathers the facts.
- **Toasts are already polite live regions,** so they aren't announced twice. Notices marked `quiet` use `announce()` without a toast.
- **Two tabs saving at the same moment: the last write wins.** That is acceptable for a demo.

### Demo controls

- **The panel is a right-hand Drawer** opened by a floating "Demo" button at the bottom left (hub and Salvia Pro).
- **Its content (`DemoToolsPanel`) is reusable** for the patient app's Account → Demo tools in a later phase.
- **Reset asks for confirmation inline** rather than in a nested modal: a warning banner, with focus moving to "Reset data" and back afterwards.
- **"Jump to time of day" pins the clock** to 09:40, 14:50 or 18:30 on today's real date. Time-based logic reads `now()` from `clock.ts`, and today's statuses are re-derived. _Superseded on 2026-12-15 by "Demo clock" at the end of this file._
- **Results are reported in the panel's own status line, not a toast.** Salvia Pro already shows the incoming notification, so a toast would duplicate it.
- **"Simulate network error"** sets a flag that the next `mockRequest()` consumes: it rejects with a `NetworkError`, then the flag turns off. Screens will wrap their saves in `mockRequest()` (300–600 ms delay).

### Testing

- **Vitest is the optional tool named in SDD §10.1.**
- **`npm run test` covers:**
  - slots
  - conflicts
  - transitions
  - seed guarantees, checked on both a weekday and a Sunday
  - store actions, against in-memory storage

### Invoicing rule (added after Phase 1, SDD §10.5)

- **When an appointment becomes Done, the store adds a pending invoice.**
  - One invoice per appointment; its id is derived from the appointment's id.
  - The amount is the visit type's price.
  - The method defaults to Carte Vitale, or Card if the patient has no Carte Vitale. Billing will let the front desk change it.
- **The seed applies the same rule to today:** Done visits at Canal Saint-Martin today have pending invoices. Earlier visits keep their mix of paid, pending and reimbursed.
- **"Jump to time of day" keeps today's invoices in step.**
  - Visits that become Done get a pending invoice.
  - Pending invoices for today's visits that are no longer Done are removed.
- **Only the Salvia Pro practice's visits are reconciled this way,** since other practices have no Billing in the prototype.
- **`invoicesForPatient` and `invoiceForAppointment`** in `selectors.ts` feed Billing and the patient file once those screens exist.

## Phase 2 — Patient app, part A (2026-12-10)

### Shell and navigation

- **Each screen owns its layout:** `Screen` renders `<main>` as a column with a fixed header, a scrolling body and a fixed footer. The tab bar and sticky CTAs sit outside the scroll area, so they can never cover a focused element (SDD §5.3).
- ~~**The tab bar shows only on tab roots.**~~ Replaced on 2026-12-11: the tab bar is on every signed-in screen (see "Tab bar always visible" below).
- **One h1 per screen:**
  - On sub-screens, the app bar title is the h1.
  - On booking steps, the h1 is the step's question in the body; the app bar shows "With Dr. …" as plain text.
  - After each navigation focus moves to the h1, so screen readers start at the new content. Search focuses its field instead.
- **"Appointments" in the tab bar isn't truncated.** At 360px it is a few pixels wider than its cell and may spill into the gap; truncating the label was worse.
- **Toasts appear at the top inside the phone,** like system banners, so they never cover the tab bar or the Continue button.

### Onboarding and session

- **Sign-in state and recent searches are device-local** (`salvia-patient-v1`), not in the shared database. "Reset data" leaves you signed in; Sign out clears both and returns to Welcome.
- **The mock sign-in shows Léa's account card and "Continue", with no password field.** A fake password field would teach the wrong thing.
- **Phase 2 has a Sign out button on the Account placeholder,** so the onboarding loop can be tried now. Phase 3 replaces it with the real Account screen.

### Home

- **Health reminders are simple rules, not stored data:** a relative under 12 gets "vaccine booster is due", a relative of 60 or over gets "yearly check-up". Each links to a practitioner the family already sees for it, or to a search for that specialty.
- **"Your practitioners"** lists practitioners from past Done visits, most recent first. "Book again" opens the most recent one.
- **The Teleconsultation quick action** opens Search with the video filter on.
- **Upload a document** goes to the Documents tab, a placeholder until Phase 3.

### Search

- **Location ranks rather than filters:** practitioners in the chosen area come first, the rest follow under "Nearby", and "All areas" removes the grouping. That covers the SDD's "nearby areas" suggestion without empty results.
- **"This week" means the next 7 days,** not the rest of the calendar week, so it stays useful on a Saturday.
- **Visit type used for result slots:** a practitioner's first active one that matches the mode filter, preferring ones open to new patients. Results show slots from the next 14 days.
- **Results go through `mockRequest`,** after a 250ms pause in typing, so the skeleton and the demo network error are real.
- **The search lives in the URL** (`q`, `area`, `when`, `mode`, `lang`, `new`, `sector`), so Back, reload and Home's links keep it.
- **A recent search is saved** on Enter, when you tap a specialty, and when you open a practitioner or a slot from the results.

### Booking

- **Each step has its own route**, so browser Back works. The draft lives in `BookingLayout` and is mirrored to sessionStorage.
- **Opening a later step directly** sends you to the first unanswered one. A confirmed draft always shows the confirmation, so Back can't book twice. Leaving and coming back to the same practitioner keeps unconfirmed choices; a confirmed draft is replaced by a fresh one the next time booking starts.
- **Changing an earlier answer clears only what it invalidates:**
  - A different person clears the history answer, visit type and slot.
  - A visit type that no longer fits the history answer is cleared.
  - A different visit type clears the slot, because the duration may differ.
- **Step 2 shows the last visit on record** as a hint, but still asks; the SDD makes it the patient's answer.
- **New patients can book** visit types where `newPatientsAllowed && !existingPatientsOnly`. Existing patients can book every active type. Video-only types are hidden if the practitioner has no teleconsultation.
- **Slot tapped in search results:** it is pre-selected at step 4 if it still fits the chosen visit type; otherwise it is ignored.
- **Day strip:** it starts on today and pages by 14 days up to the end of the booking window ("Earlier/Later dates"). If a whole page has no slots, it offers "Next available: Fri 18".
- **Times are grouped** into Morning (before 12:00), Afternoon (before 17:00) and Evening.
- **Arrow keys use geometry** (`roving.ts`): ←/→ move to the previous/next item, ↑/↓ to the nearest item on the next row. This works across the time groups and at any zoom.
- **Conflict at confirm** (`conflict` or `outside_hours`): step 4 reopens on the lost slot's day, with an error banner and live times.
- **Reminder consent is opt-in and optional.** It is recorded in the appointment history ("Reminders accepted") through a new `remindersAccepted` input. The data model has no field for it, and Phase 3's notification switches cover the account level.
- **Online booking adds the practice to the patient's `practiceIds`,** so relatives booked from the app appear in Salvia Pro → Patients (SDD §6.3).
- **"Add to calendar" downloads a real `.ics` file** with a 24 h alarm. Phase 3's appointment details will reuse it.

### Accessibility

- **Days and times without availability stay focusable** (`aria-disabled`) and are labelled "No slots", as in Phase 0's TimeSlotButton.
- **Empty days use `--color-text-secondary`,** not the placeholder colour, so the 12px "No slots" label stays above 4.5:1 on `surface-subtle`.
- **"Teleconsultation" contains a soft hyphen,** so on narrow tiles it wraps as "Tele-consultation" instead of breaking mid-syllable. Screen readers ignore it.

## Phase 3 — Patient app, part B (2026-12-10)

### Appointments

- **Upcoming vs Past:** upcoming means not cancelled, done or no-show, and ending in the future. Everything else is Past, including cancelled visits, so they stay findable.
- **Reschedule and Cancel** show only while the appointment is booked and in the future. Checked-in or in-consultation visits can't be changed from the app.
- **Cancelling needs a reason.** The SDD asks for "cancel with reason", and Salvia Pro shows it in the history. Within 24 h the sheet warns but doesn't block: there is no fee rule in the SDD.
- **Directions** open an OpenStreetMap search for the practice address in a new tab (no API key, no tracking). No real map is embedded (no new dependency). The Where section is hidden for past visits, where it no longer helps.
- **Checklist ticks are kept per device** in the patient session, not in the shared store, because the practice doesn't need them.
- **"Documents from this visit"** = same patient and practitioner, dated from the visit day to 14 days later. The data model has no direct link from a document to an appointment.

### Video consultation

- **The call starts only on a `call.started` sync event** for this appointment. Both "Simulate doctor joins" buttons only send that event, so Phase 5 can send it from Salvia Pro without changes here.
- **The camera and microphone are never accessed.** The preview is an avatar, and "Test sound" plays a short WebAudio tone. Nothing is recorded, and the copy says so.
- **The mute and camera buttons keep a fixed label** ("Mute microphone", "Turn camera off") and use `aria-pressed` for state. Changing the label as well would read as a contradiction.

### Messages

- **"Message the practice"** opens the existing conversation with that practice about the same person, or a new message prefilled with them and the subject.
- **Attachments are documents from Documents.** Uploading from the attach sheet returns to the conversation with the new file attached. The return path must start with `/app/`.
- **A message with only an attachment** gets the default text "I'm sharing "…" with you.", so the practice side always has text to show.
- **"Read" appears** under your last message once the practice has read it.

### Documents

- **Only your own uploads can be deleted.** Documents shared by a practice are part of the medical record. Deleting also removes the attachment from any message.
- **"New"** = shared by a practice and not yet opened. Opening a document marks it seen, but its badge stays during that visit so it doesn't jump.
- **Downloads are real PDFs** made by a small writer (`shared/lib/pdf.ts`, Helvetica, Latin-1), not a new dependency. Their content is sample text.
- **Filters live in the URL** (`person`, `type`), like Search.

### Account

- **Removing a relative only unlinks them** from this account. Their Patient record, appointments and files at the practice stay, as the confirmation says.
- **Notification and privacy switches are device-level** (patient session). The SDD has no account-settings model, and they only change what this app shows (for example, message toasts).
- **Help's "Email support"** uses a placeholder address, `support@salvia.example`.

### Live updates

- **Toast or quiet announcement:** events that need action or that you'd want to open (appointment moved, cancelled or created, new message, new document, call started) show a toast with "View". Status changes (arrived, in consultation, done) and Reset are announced to screen readers only.
- **No duplicate notice** when you're already looking at the thing, for example a message in the open conversation or the call on the video screen.

## Phase 4 — Pro app, part A (2026-12-10)

### Shell

- **Pro session is separate from the shared data** (`salvia-pro-v1`): who is signed in, the agendas selected per role, sidebar and agenda preferences, and the bell. "Reset data" keeps them, like a real device would.
- **Agendas selected by default:** Dr. Laurent sees her own agenda, and Nadia (front desk) sees everyone. At least one stays selected. Today follows the same selection.
- **Drawers live in the URL** (`?drawer=appointment&id=…`). Back closes them, a reload keeps them, and toasts and the bell can open them from any page.
- **Until the Patients section exists, global search opens a patient summary drawer.** Phase 5 will point it to the patient file page.
- **Shortcuts pause while a dialog or drawer is open**, and while typing in a field. On the agenda, `T` means today's date there; elsewhere it opens Today.

### Today

- **"Online bookings, last 24 h"** counts appointments booked online in the last 24 hours that weren't cancelled, for the selected agendas.
- **"Documents to sign" is shown as "visits without a shared document":** finished visits today where the practice hasn't yet shared a document with that patient (same practitioner, on or after the visit day). The data model has no signature concept.
- **Long wait** = 15 minutes or more in the waiting room.

### Agenda

- **Several agendas in Day or Week view share one column per day.** Overlapping items sit side by side, and the practitioner's name is added to each event. With three or more overlaps, events show only the name and status; the time is clear from their position and is in the spoken label. For readable side-by-side agendas, use the Practitioners view.
- **Default agenda view per role:** Dr. Laurent opens on Week (SDD §6.2). Nadia at the front desk opens on Practitioners side by side, because she sees all four agendas and a merged week is too dense to read. Each role keeps its own choice after that. Older saved sessions are migrated: their single view becomes the practitioner's.
- **Outside opening hours** = no selected practitioner in the column is open for that quarter. These cells can still be booked (with a warning), because the front desk sometimes squeezes in an urgent visit.
- **Blocked time is an item like an appointment:** one stop, and opening it shows the details. To book over a block, use "Book in this time anyway" in those details, which goes through the usual warning.
- **Keyboard model:** each column is a list of stops, either free 15-minute cells or appointments and blocks. Cells under an item aren't stops. ↑/↓ go to the previous or next stop. ←/→ first step through items that start at the same time, then move to the same time in the next column.
- **Blocking time over booked appointments is allowed** after a warning ("Block anyway"). The appointments stay booked; only online booking is stopped.
- **No loading or error state on the agenda grid itself:** the data is local and synchronous. Saves (status, booking, block) go through the mock request, with a Retry banner when the demo "network error" is on.

### Accessibility

- **Tooltips open on focus only after a Tab press.** A dialog or drawer that focuses its Close button no longer shows a tooltip there, which used to take the first Escape.

## Phase 5 — Pro app, part B (2026-12-10)

### Patients

- **The patient summary drawer is replaced by the patient file page.** Global search and "Open patient file" in the appointment drawer go there.
- **Next visit** = the earliest future appointment that is booked or arrived. **Last visit** = the latest past one that wasn't a no-show.
- **Alerts** come from tags that mention an allergy, a warning or an alert, and from sentences in the notes that do. The data model has no allergy field.
- **The table's filter is called "Filter patients"**, so it isn't confused with the top-bar search on the same page.

### Messages

- **"Assigned to me"** = conversations with Dr. Laurent's own patients when she is signed in, and every conversation for Nadia at the front desk. The model has no assignee.
- **New message has its own route** (`/pro/messages/new?patient=…`), so the patient file's "Send message" is a plain link.
- **The open conversation stays in the list** even when it no longer matches the filter (for example after it is read under Unread).

### Teleconsultation

- **Starting a video call records Arrived and then In consultation**, so the status history matches an in-person visit.
- **New sync event `call.ended`** (SDD §6.3 lists only `call.started`). Without it the patient would stay in the call after the practitioner left.
- **Ending the call marks the visit Done**, which creates the pending invoice, as in the drawer.

### Billing

- **Periods:** This week and This month are whole calendar periods (Monday start), so a visit finished early still counts in its week. Last 30 days ends now. The default is This month.
- **The CSV export contains every filtered row**, not just the page, with a BOM so Excel reads the accents.

### Insights

- **Weekly buckets over the last 30 days**, Monday start; the first and last weeks are partial.
- **Occupancy** = booked minutes (not cancelled) ÷ opening minutes, capped at 100%.
- **Online vs phone** counts appointments by visit date. Walk-ins are left out of the chart but shown in its table.
- **No-show rate** = no-shows ÷ (done + no-shows); a week with neither has no point.
- **New patient** = their first visit (not cancelled, not a no-show) falls in that week.
- **Chart colours:** the brand sage and sky are too pale to tell apart as chart series, so two dedicated chart tokens were added and validated.

### Settings

- **Online booking, visit types and reminders apply as soon as they change.** Opening hours and the profile have Save and Undo, because a half-edited week or address would show in the patient app.
- **Per-practitioner sections use `?practitioner=`**, defaulting to Dr. Laurent for her and the first team member for Nadia.
- **"Who can book" has two options:** all patients, or existing patients only.
- **Deleting a visit type that is already booked hides it instead**, so past appointments keep their name.
- **Opening-hour exceptions reuse blocked time** (a day or part of a day). One-off extra openings aren't modelled.
- **Reminders:** one switch for SMS (24 h and 2 h before) and one for email (24 h before, with a calendar file). There is no timing setting.
- **Team is read-only.** Adding people isn't part of the prototype; the page says so.

### Accessibility

- **Table sorting can be controlled by the page**, so paginated tables sort every row before slicing.
- **Messages and Settings count as one page each for route focus:** focus goes to the thread or section heading, and the page heading only on entry.
- **The profile preview isn't a live region**, so a screen reader doesn't read it after every keystroke; Save is announced instead.

## Phase 6 — Portfolio-ready (2026-12-11)

### Performance

- **Each app is one lazy bundle, not one per page.** `/pro/*` and `/app/*` load through `proRoutes.ts` and `patientRoutes.ts` (route `lazy`), so moving inside an app never waits on the network. The hub stays in the main bundle because it is the landing page. Insights (with Recharts) and the styleguide are separate chunks. A calm "Loading…" status shows while a bundle arrives.
- **axe runs in development only**, through a dynamic import guarded by `import.meta.env.DEV`, so it is not in the production build. `@axe-core/react` was named in the Phase 6 brief, which counts as the approval CLAUDE.md asks for.

### Accessibility

- **Accessible names come from visible text** where axe's "label in name" rule applied (home search link, day strip, agenda events): visible words first, extra context in visually hidden text, instead of an `aria-label` that drops what sighted users read.
- **`RadioGroup`'s fieldset has `role="radiogroup"`** so `aria-required` is valid; its name still comes from the legend.
- **Two toast regions get distinct names** ("Salvia notifications" in the phone, "Notifications" for the page).
- **At 200% text, wrapping beats truncating:** tab bar labels and long headings wrap, header rows wrap. Two strips stay horizontal on purpose and scroll: the Appointments tabs and the Documents person chips.
- **After Finish on Today**, the row's new "Share a document" button takes focus, so the 7.4 keyboard path continues without hunting.
- **Opening hours Save is disabled after saving**, so focus moves to the section heading instead of being lost.
- **Lighthouse is a manual step.** It is not in the toolchain (no new dependencies); QA.md says where to run it.

### Consistency

- **Prices:** the patient app shows whole euros ("€30"), Salvia Pro shows cents where money is counted (billing, patient file billing, drawer). The patient appointment detail was the one exception and now follows the rule.
- **Stacking order uses Tailwind's numeric `z-*` scale** (`z-60` toasts, `z-70` skip link) instead of bracket values. Remaining bracket values are layout grids in rem and one styleguide table width, which have no reuse.

### Data

- **A practice-side cancel or move also posts a message to the patient** (SDD §6.3), in their latest conversation with that practice or a new "Your appointment" one. It sends no extra event, so the patient sees one toast (the appointment one) plus the unread badge. The internal cancel reason is not shared with the patient.

### Deployment

- **`vercel.json`** rewrites every path to `index.html`, caches hashed assets for a year, and sends `X-Robots-Tag: noindex` (the prototype stays out of search engines, as `index.html` already says).
- **Open Graph uses a "summary" card without an image** for now; a share image can be added later in `public/`.

## Invoice detail drawer (2026-12-11)

- **The drawer lives in the URL** (`?drawer=invoice&id=…`), like the appointment drawers, so Back closes it and a reload keeps it. `section=pay` (from the Billing row's "Mark as paid") puts focus on "Mark as paid".
- **One way to pay.** The Billing "Record a payment" dialog is gone: the row's "Mark as paid" button opens the invoice drawer instead, so every payment goes through the same screen and the same rule.
- **The share rule lives in the store** (`updateInvoice`), not in the drawer, so any Pending → Paid change shares the invoice, once. The document id is stored on the invoice (`documentId`, added to the SDD type) to prevent duplicates and to show "Shared with … in the patient app". The invoice, the visit's history entry and the document are written in one update, then `document.shared` is emitted; no `appointment.updated` event, because a history line is not news for the patient.
- **"Adds a history entry" means the visit's history.** Invoices have no history of their own in the SDD model; the appointment history already records everything that happens to a visit.
- **Document title and history text are in `shared/data/invoices.ts`**, like the store's other history wording ("Marked as done"); they are data seen by both apps, not one app's UI copy.
- **Invoice reference** is derived from the invoice id ("INV-0645", "INV-APT-0013"), so it never changes and needs no counter.
- **Status announcement:** the drawer's status block is an `aria-live="polite"` region with one sentence for screen readers ("Status: Paid. Shared with … in the patient app."); the visual badge and amount next to it are hidden from them so nothing is read twice. No extra toast in Salvia Pro, since the drawer stays open and shows the change. After paying, focus moves to "Print / Save as PDF", the likely next step, because the payment section disappears.
- **Printing without a dependency:** the drawer mounts a print-only copy of the invoice as a direct child of `<body>`; in `@media print`, `body:has(> [data-invoice-print])` hides every other child. The page title is set to the reference while printing, so "Save as PDF" suggests a useful file name. The printed sheet says it is a fictional prototype invoice.
- **Rows stay keyboard-operable through the row-header button** (the existing Table pattern): Enter on the date opens the invoice. Its name ends with visually hidden ", open invoice" so screen readers know what it does.

## Tab bar always visible, no dead ends (2026-12-11)

New product rule (overrides the earlier "tab bar only on tab roots" decision): after sign-in the bottom tab bar is fixed and visible on every patient-app screen; only welcome and the mock sign-in have none. SDD §8.1 now says so.

- **One tab bar, in `PatientLayout`.** The routes are flat under `/app`; the old `TabLayout` wrapper is gone, so no route can opt out. Screens fill the space above it, so a sticky CTA, the thread composer and the call controls sit directly above it and nothing scrolls behind it. The safe-area inset is padded once, below the tab bar, by the phone device.
- **Sheets open above the tab bar.** The layout gives the content area its own portal layer (`PortalContainerContext`), so a sheet and its scrim end at the tab bar's top edge. The sheet still traps keyboard focus (Esc closes it); a pointer tap on a tab works.
- **A tab tap remounts the screen.** `PatientLayout` keys the screen on a counter bumped by every tab tap. Tapping the active tab therefore closes an open sheet, scrolls to the top and resets the screen, like native tab bars. Focus moves to the new h1 after every navigation and tab tap.
- **The active tab** is worked out from the path's first segment: Appointments, Messages, Documents and Account own their nested screens; search, practitioner profiles and booking belong to Home, where they start. It gets `aria-current="page"`.
- **Booking drafts live in a session store** (`useBookingDrafts`, sessionStorage), one per practitioner, replacing the single sessionStorage draft. The step on screen is saved with it. `/app/book/:id` resumes at that step (never past the first unanswered one), and the profile's button says "Continue your booking" when a draft has answers. The booking's close button (X) still discards the draft on purpose; Sign out clears all drafts. No prompt when leaving through a tab, as asked.
- **Confirming removes the steps from history.** `finish` goes back to the history entry the flow opened on, and the guard replaces it with the confirmation. Browser Back from the confirmation then goes to the screen before the booking (usually the profile). The confirmation has no back chevron for the same reason; it has "Back to home" (primary) and "View appointment" (secondary), and "Add to calendar" moved into the body as a ghost button.
- **The live call screen has no back chevron.** It is the one nested screen without one: "End call" is its way out, and the tab bar is there. The "Call ended" screen got an app bar with a back chevron to the appointment.
- **On-screen keyboard:** `useKeepFocusedFieldVisible` reads `visualViewport`, sets `--keyboard-inset` on the shell (0 when no field is focused or the page is pinch-zoomed), and every `Screen` scroll area ends with a spacer of that height, so the focused field can scroll above the keyboard. Checked in the preview by setting the variable by hand; not checked on a real device keyboard.
- **Reschedule keeps no draft.** Its only choice is a slot, and the rule only asks for booking drafts.

### Dead ends found and fixed

1. **The tab bar disappeared on every screen below a tab root** (search, profile, all booking steps and the confirmation, appointment detail, reschedule, waiting room, call, threads, new message, document viewer and upload, Account subscreens). Home was only reachable through the back chevron, sometimes several times.
2. **The confirmation screen was a near dead end:** no tab bar, and the browser Back button walked through every booking step (each one bounced back to the confirmation), so it took several presses to leave.
3. **Leaving a booking lost your place:** coming back always started at step 1, and a second practitioner's booking overwrote the first one's draft.
4. **Tapping the active tab did nothing** (it couldn't close a sheet or return to the tab's root from a nested state).
5. **"Call ended" had no back chevron**, only its two buttons.

## Back from the appointment detail (2026-12-11)

Follow-up to the tab bar rule: no back arrow or browser Back may return into a finished flow (booking, confirmation, reschedule, cancel).

- **The detail's back arrow follows its origin, carried in router state** (`DetailState` in `lib/nav.ts`): the Home "Next appointment" card passes `home`, the Appointments list passes `appointments`, and the booking confirmation passes `appointments`. With no origin (a direct link, a notification toast, the waiting room's app bar before this change), it goes to Appointments. "The Appointments tab" means its root, which opens on Upcoming.
- **How it leaves:** when the detail was pushed on top of its origin, the arrow steps back in history (the list keeps its tab and scroll, and nothing is stacked twice). Otherwise it replaces the detail with the origin, so Back can't reopen it.
- **"View appointment" and "Back to home" on the confirmation both replace it.** The brief only asked this for "View appointment"; doing it for both keeps the confirmation out of Back entirely.
- **Reschedule has no confirmation screen, and none was added.** "Move appointment" already returns to the appointment detail (with a "moved" toast) by stepping back in history, which plays the role of "View appointment": the detail keeps the origin it was opened with, and the Reschedule screen is no longer behind it. Adding a separate reschedule confirmation would be a product change beyond this bug.
- **Cancel ends on the Appointments tab** (Upcoming), with the "cancelled" toast, instead of staying on the cancelled detail. The detail entry is left the same way as with the back arrow.
- **The booking's close button (X) steps back past the whole flow** to the screen it was opened from (usually the profile, sometimes search results), instead of pushing the profile on top of the abandoned steps. Opened directly, it replaces the step with the profile.
- **The waiting room and "Call ended" back arrows step back to the detail** instead of pushing a new copy of it, which had no origin. "Go to documents" after a call replaces the call screen.
- **AppBar gained `onBack`** for screens whose back rule is more than a path.

### Other screens checked

- **Thread opened from a notification, or after "New message":** the back arrow goes to the Messages list (it always has); the composer is replaced by the thread, so nothing finished is behind it. No change.
- **Document opened after an upload:** the upload screen is replaced by the viewer, so its back arrow goes to the screen before the upload. No change. Uploading from the message composer returns to the thread by replacing the upload screen. No change.
- **Deleted document:** the viewer is replaced by the Documents list. No change.
- **Booking X → profile → back arrow** led back into the abandoned booking (restarted at step 1). Fixed (see above).
- **Waiting room → back arrow → detail → back arrow** led back to the waiting room, because the arrow pushed a new detail. Fixed (see above).
- **Forward button:** after confirming, the browser's Forward button can still reach a booking step URL, which starts a new booking at step 1. Only Back was in scope; the History API can't drop forward entries without a push.

## Salvia Pro profiles in the user menu (2026-12-11)

- **Five profiles, Dr. Laurent first and default.** A tab with no saved profile (a new tab) opens as Dr. Camille Laurent, the practitioner persona (SDD §2). Names, specialties and avatar colors come from the practice's practitioner records; only Nadia's lives in `copy.ts`, since she isn't a practitioner.
- **Greeting name:** titled practitioners by title and surname ("Dr. Nguyen"); Inès Moreau has no title in the seed, so she is greeted by first name ("Good afternoon, Inès"), like Nadia.
- **What "the profile's context" is:** the profile, the practitioner selection, the agenda view and the visit-type filter. All four are per tab (`sessionStorage`, key `salvia-pro-tab-v1`) and all are reset on every switch. The visit-type filter is reset too: it names one practitioner's visit types, so it would go stale. Sidebar collapsed, "Show cancelled" and the notifications bell stay per device (`localStorage`, `salvia-pro-v1`): they are display preferences, not whose work you're looking at.
- **Reload keeps the tab's own choices,** but a practitioner's saved selection that leaves them out, an unknown profile, or ids that aren't on the team go back to the defaults (`sanitizeContext`). The old shared `role`/`selection`/`agendaView`/`visitTypeFilter` keys in `salvia-pro-v1` (the source of the "2 practitioners" bug: one selection shared by every tab and kept across sessions) are dropped by a storage migration (version 3).
- **Choosing the current profile again** closes the menu and changes nothing (no reset, no announcement).
- **"Assigned to me" follows the practitioner filter, with one owner per conversation.** The seed gives most patients past visits with every practitioner, so "patients the practitioner has ever seen" matched almost every thread for everyone. A conversation is assigned to the practitioner of the patient's most recent visit, or else their next one: the same practitioner the Patients table shows. With every agenda shown (the front desk's default), "Assigned to me" is every conversation, including patients with no visit yet. Today's "unread messages" task uses the same rule; "pending invoices" counts only the shown practitioners' visits.
- **Which profiles get the "New online booking" toast:** the tabs whose _shown_ agendas include the booked practitioner, so Dr. Nguyen and the front desk for his bookings. If Dr. Laurent adds Dr. Nguyen to her picker, she sees it too, since his agenda is on her screen. Tabs that don't show that agenda get no toast and no bell entry. The same rule applies to patient cancellations and moves.
- **Known limit: the bell's list is per device.** Each tab only adds entries for the agendas it shows, but the list is saved in `localStorage`, so after a reload a tab shows the entries last saved by any Salvia Pro tab. Making the bell per tab would empty it in every new tab; left as is.
- **The user menu is a real menu** (`role="menu"`, items `tabIndex=-1`, focus opens on the checked item), not the dialog-style popover the other top bar panels use. `Popover` gained `kind="menu"` rather than a second component. Tab leaves the menu and closes it, as before.

## Conversations, practice bookings and Book buttons (2026-12-11)

- **One conversation = one topic, started by one person.** Salvia Pro's "Send message" (patient file, appointment drawer, Messages › New message) always starts a new conversation; a reply typed inside a conversation in the Pro inbox stays in it. The appointment drawer used to continue the patient's latest conversation, which is how Nadia's message about an appointment landed under Dr. Nguyen's "Your skin test results". The drawer no longer offers to continue a conversation: its note points to Messages for replies. "By default" in the brief is read as "always, from these buttons": replying is the way to continue.
- **Subject suggestions.** Required everywhere and prefilled, so the user only edits it: from the appointment drawer, the visit ("Physiotherapy session on Friday 11 December at 17:30"); from the patient file and Messages, the sender ("A message from Dr. Thomas Nguyen", "A message from the front desk"). `?subject=` can pass another suggestion to the new message form.
- **Data model.** Each message stores `sender: { kind, id?, name, role }` and each conversation `startedBy` (same shape). Name and role are stored, not looked up, so a message reads the same if a profile changes later. `kind` is `practitioner`, `front_desk` or `patient`. A patient's messages are signed by the account holder, including those about a relative (Léa writes about Hugo). Messages sent without a sender (hub and patient-app demo tools) are signed by the front desk.
- **Who the conversation is "with" in the patient list:** whoever started it if it is someone at the practice; for a conversation the patient started, the latest staff member who replied; before any reply, the practice's name. The role is on its own line under the name: "Dr. Thomas Nguyen · Dermatologist" didn't fit one line at 390px. Screen readers hear name and role together in the link.
- **Inside a conversation** the patient app's app bar title is now the subject (with the practice name below), since one practice can have several conversations open. Each practice message shows "Name · Role" above its bubble; the patient's own messages don't (they are "You", read by screen readers only, as before). Salvia Pro shows the same signature on practice messages ("You" for the current profile) so the team can see who wrote what, and "Started by …" under the subject.
- **Notices about a cancelled or moved visit** (`notifyPatientOfChange`) used to go to the patient's latest conversation with the practice, another way topics got mixed. They now go to a conversation about that visit (`thread.appointmentId`), created the first time with the subject "Your appointment with Dr. …" and signed by whoever made the change (`cancelAppointment(…, { sender })`, `rescheduleAppointment(…, { sender })`); without one, the front desk.
- **Saved data from before this change** is upgraded when it is read (`upgradeThreads`): practice messages without a sender go to the front desk, patient ones to the patient, and each conversation is "started by" the author of its first message. No reseed, so a demo in progress keeps its conversations.
- **Seed.** Every seeded message is signed (Nadia for the practice's replies, as their text already said). One conversation started by a practitioner was added for Léa (Dr. Camille Laurent, "Your blood test results", already read) so the list shows both kinds from the start.
- **"New" on practice bookings.** `Appointment.seenByPatient` is `false` only for visits created by the practice (`by === 'practice'`); absent means nothing to flag, so seed and online bookings show no badge. Opening the appointment detail sets it to `true` (`markAppointmentSeen`). The badge uses the same "New" word as documents, with an icon (not color alone). Past visits never show it.
- **The booking toast** reads "Your practice booked an appointment" with "Physiotherapy session, Monday 14 December at 10:30" (", for Hugo" for a relative) and "View appointment". It shows for bookings by any Salvia Pro profile (front desk or practitioner), only for people on the patient's account. Toasts already sit in a polite `aria-live` region, so no separate `announce()` is made (it would read twice). "View appointment" opens the detail with no origin, so its back arrow goes to Appointments (SDD §8.1).
- **"Appears only after a reload":** not reproduced. With both apps in two windows, a booking made in Salvia Pro reached Upcoming and Home's Next appointment live every time (storage event + BroadcastChannel rehydrate). Nothing was changed in the sync itself.
- **"Book an appointment" on Appointments is "aligned with the title"** in one wrapping row: beside it when there is room, directly below it and left-aligned at 390px, where the title and a 44px button with that label don't fit side by side. The Upcoming empty state's "Search" button became "Book an appointment". Home's search-bar empty state ("Nothing planned") keeps its "Search" action.
- **Focus on Search when it opens for the first time.** The patient layout moved focus to the new screen one frame after navigating; on the first visit to a lazily loaded screen (Search), the old screen still held that focus and then unmounted, leaving it on the page. The layout now keeps watching for a few frames and, only if focus has fallen to the page, places it on the screen's `data-autofocus` field (or its h1). It never takes focus from where the user put it.

## Seed: one story in both apps; one stacking scale for floating layers (2026-12-11)

- **Where the "today 17:30, Dr. Rousseau" visit came from.** The seed never gave the Martins a visit at another practice; that one was booked live in the patient app during testing and kept in saved data. The seed now states the rule outright (SDD §9.3) and tests it on every day of a week, morning and evening: in the next 7 days the family only has Canal Saint-Martin visits, and other practices sit at least 14 days ahead or in the past.
- **"Within the next 1 to 2 days"** is read as 1–2 calendar days ahead, never today: Léa sees Dr. Laurent at 09:30 in 2 days, or tomorrow when the day after is a Sunday (he is open Saturday 09:00–12:30, so one of the two days is always open). "Hugo's video visit within the same week" is read as 3–7 days ahead, after Léa's, on Dr. Haddad's first open day in the order 5, 4, 6, 3, 7 days (5 was the old fixed value). Neither the time of day nor today's 14 visits for Dr. Laurent changed.
- **Dentist kept for realism:** a dental check-up for Léa with Dr. Amélie Rousseau (Centre Dentaire du Marais), about 20 days ahead (first open day from day 20). No past visit was added at another practice, so §9.3's "4 past with 3 shared documents" still holds.
- **Saved data is reseeded once.** A seed change used to reach a browser only the next day (data is replaced only when `seededOn` is not today). `DB_VERSION` (and `DbData.version`) went from 1 to 2, so today's saved data, including a stray live booking like the 17:30 dentist, is replaced by the new seed on the next load. A demo in progress loses its changes once.
- **"Shown in the Pro agenda" is tested with the agenda's own code.** The agenda's filter moved from `AgendaPage` into `agendaAppointments()` (`lib/agenda.ts`); the test builds the Week columns (all practitioners) and the practitioner's own Day column and places each Canal Saint-Martin visit of the patient app with `layoutColumn`, checking the same start and practitioner.
- **Practice name on cards:** one line with a building icon under the practitioner's name (`PracticeName`), on Appointments (both tabs), Home's next appointment and the detail header. Home keeps the street address in the badge row for in-person visits; the detail keeps "Where" (practice + address, or "Video call…").
- **z-index tokens** live in `@theme` as `--z-index-*`, so Tailwind generates `z-base`, `z-raised`, `z-raised-top`, `z-sticky`, `z-dropdown`, `z-drawer`, `z-modal`, `z-toast`, `z-tooltip`, `z-skip-link`. Tailwind's bare numbers (`z-10`) can't be switched off in v4, so an ESLint rule (`no-restricted-syntax`) rejects numeric `z-*` classes in strings and template literals. Recharts' hover card gets `zIndex: var(--z-index-tooltip)` through `wrapperStyle`.
- **Why the selector was behind the agenda headers:** the Pro top bar was `sticky z-20`, which made it a stacking context, so its popover's `z-40` only counted inside the top bar; the agenda's sticky column headers (`z-30`) painted over it, and the page cut it off. Raising numbers would not have fixed it. Floating layers now render outside: `FloatingLayer` portals them to the end of `<body>` with `position: fixed`.
- **Drawer < modal.** `Overlay` uses `z-drawer` on the right (drawers) and `z-modal` otherwise, so a dialog opened from a drawer stacks above it. Before, both were `z-50` and stacked by DOM order.
- **Floating layers inside a drawer or modal** portal into that overlay's layer (`FloatingContainerContext`, provided by `Overlay`), not `<body>`: they stack above the panel without outranking the next drawer or toast, and the focus trap ignores them (they sit inside `[data-overlay]`).
- **Positioning by hand** (`computeFloatingPosition`, `src/shared/lib/floating.ts`, unit-tested): preferred side, flips when the other side has more room, shifts horizontally to stay 8px inside the viewport, and when neither side is tall enough gets a `max-height` with its content scrolling. It follows the anchor on any scroll (capture listener), resize and size changes (ResizeObserver). The agenda's visit-type filter lost its own `max-h-[70dvh]`: the layer now caps the height by the space actually available, so the full list shows at 1440×900.
- **Tab order with a portaled panel.** The Pro `Popover` panel now sits at the end of `<body>`, so Tab is handled at its edges: past the last control, focus goes to the next tabbable element after the trigger (patient search, after the practitioner selector) and the panel closes; Shift+Tab before the first control goes back to the trigger. A menu (user menu) closes on Tab either way, as before. Outside-click and focus-out checks include the panel.
- **Tooltip** keeps its trigger wrapper (hover and focus) and portals the bubble; the bubble also keeps it open on hover (WCAG 1.4.13). It fades in only (`animate-fade-in`), because a hidden layer is `display: none`.
- **Esc inside a drawer closed the whole drawer** when a combobox list was open (found while testing, older than this change): the focus trap listened on the panel, which hears the key before React's handlers on `<body>`, so "an inner widget already handled it" was never seen. The trap now listens for Esc on `document` and acts only when focus is in its own overlay layer: the first Esc closes the list, the next one the drawer.
- **Native `<select>`s** (Billing status and payment, Settings) are drawn by the browser above everything and are unchanged. The `DatePicker` is an inline grid; in the Agenda it lives in a Popover, which is what floats.

## Conversation confidentiality in Salvia Pro (2026-12-11)

The rule comes from the user and overrides the SDD: each conversation has one practice-side participant, and only that profile sees it. Choices made where the request left room:

- **One owner field, `Thread.participantId`** (a practitioner id or `"front_desk"`), rather than inferring it from senders. "Sent by them" and "addressed to them" are the same thing once each conversation has exactly one practice-side participant.
- **Enforced in the data layer.** Salvia Pro reads conversations only through `src/shared/data/access.ts` (`threadsForProfile`, `unreadCountForProfile`, `threadForProfile`, `canAccessThread`); `messageFactsForProfile` gates toasts, bell entries and announcements. The store re-checks: `sendMessage` refuses a staff reply from a profile that isn't the participant (`forbidden`), and `markThreadRead(…, 'practice', profileId)` does nothing without the participant's id.
- **A prototype can't be a security boundary.** Every tab still holds all data in `localStorage`, so the rule shapes what each profile is shown and can do, not what a determined user could read in DevTools. SDD §10.4 says a real product must enforce it on the server.
- **Notices about cancels and moves** (`notifyPatientOfChange`) belong to whoever made the change: the practitioner who signed it, or the front desk by default (patient-side actions and demo tools). Each owner gets its own conversation about the visit, so a front-desk move and a doctor's cancel no longer share a thread.
- **Staff replies with no sender** (only the patient app's demo tool "practice replies") are signed by the conversation's participant, so they stay inside the rule.
- **Old data is reseeded, not migrated.** `DB_VERSION` goes to 3; guessing an owner for old conversations could have put one in the wrong inbox. Bell entries now carry `profileId`; old message entries without one are dropped (`salvia-pro-v1` version 5). Appointment notices without a profile still follow the shown agendas, as before.
- **Who the patient can write to:** the practitioners at that practice who have seen or booked that person (any appointment), then Front desk ("Appointments, invoices, practical questions"). A practitioner with no history with the patient isn't offered. Writing from an appointment (`messagePracticePath`) preselects that appointment's practitioner.
- **Front desk of another practice** is shown as a generic "Front desk" contact; only Canal Saint-Martin has Nadia.
- **"Assigned to me" removed**, and the Messages filters are Unread and All, both scoped. The practitioner picker no longer affects Messages or Today's unread task: a front desk looking at all agendas still sees only its own conversations.
- **Seed:** 14 conversations, each with one owner: Nadia 4, Dr. Laurent 3, Dr. Haddad 3, Dr. Nguyen 2, Inès Moreau 2; at least one unread per profile, so every inbox, badge and Today task has something to show.
- **Demo tool "Patient message"** gets a "Who receives it" select (four practitioners and Nadia), defaulting to the tab's own profile. The patient is someone that practitioner has seen.

### What else could leak, and what was done (item 6 of the request)

- **Fixed: the booking message in the appointment drawer.** "Message from the patient" (written in the booking flow, addressed to the practitioner) was shown to every profile. Now only the appointment's practitioner reads it; others see "Addressed to Dr. X. Only they can read it."
- **Fixed: the bell.** Message entries were per device and shown to every profile on that device; they now carry the profile and show only for it (marking read and clearing act on that profile's entries only).
- **Fixed: toasts and announcements** for new messages, the sidebar badge, Today's unread task, the Messages list and direct URLs (see above).
- **Checked, no content shown:** global patient search (patients only, no messages), Teleconsultation (appointments only), Insights (aggregates), Today's KPIs and timeline, Billing.
- **Patient file:** has no messages tab; "Send message" starts a conversation owned by the current profile. Its **internal notes** (visit notes, `internalNote`) are clinical notes, not conversations, and stay visible to the whole practice as before. They are outside this request; whether they should be restricted is a product decision.
- **Patient app:** unchanged scope (a patient sees all their own and their relatives' conversations), now with the recipient shown.

## Salvia Pro profile switch: landing page and reset (2026-12-11)

- **Landing pages:** practitioners land on Today, the front desk on the Agenda (Practitioners side by side, every practitioner). The rule is one pure function, `landingOf` in `lib/profiles.ts`.
- **How the reset is done:** `ProLayout` keys the shell by the profile id, so a switch remounts every page, popover, menu and dialog. Page state that lives in components (Patients search, sort and page, Billing page and filters, open dialogs) is dropped without per-page reset code. URL state (drawers, agenda date, patient file tab, open thread) goes because the tab navigates to the bare landing path. While the navigation is in flight (routes load lazily, so it is async), the shell shows no page, so the previous profile's page never renders as the new profile, and its effects can't rewrite the URL.
- **"Show cancelled" is now per tab, part of the profile's context.** Before, it was a per-device display preference (`salvia-pro-v1`). Resetting it there on a switch would have changed it in every other tab, against "must not affect the other open tabs". `salvia-pro-v1` goes to version 4 and drops the old key. This supersedes that point in "Salvia Pro profiles in the user menu" above.
- **History:** the current entry is replaced. Earlier entries in the tab can't be removed by a page. Going Back past the replaced entry opens that URL as the _current_ profile (the profile is per tab, not per entry), with the current profile's defaults, so no other profile's view state comes back.
- **Announcement wording:** "Now viewing as {name}, {role}. Showing Today." for practitioners, "… Showing the Agenda." for the front desk. The role is the practitioner's specialty from the data, or "Front desk".
- **Choosing the current profile again** still closes the menu and changes nothing. A "switch" to yourself isn't a new session.
- **Drawer open during a switch:** drawers are modal, so the menu can't be reached by hand while one is open. The reset still covers it (the URL drops `?drawer=…` and the shell remounts), and QA checks it by script.

## Demo clock (2026-12-15)

- **The demo clock runs.** A jump sets the time of day on the real date, then the clock moves on in real time from there (`{ mode: 'demo', minutes, setAt }` in `clock.ts`). A frozen clock would leave waiting-room counters at 0 minutes during a recording. "Use real time" is `{ mode: 'real' }`.
- **Saved with the data** (`demo.clock` in `salvia-db-v1`), so every tab shares it through the existing storage sync, and it survives reloads. Each tab computes `now()` from the same `minutes` and `setAt`, so they agree to the second. A new day reseeds the data, and the clock goes back to 08:30 with it; so does "Reset all data".
- **Default 08:30** on fresh data, reset and each new day; presets 08:30, 12:30, 16:30 and 19:00 plus any time in a `type="time"` field. The real date is always kept.
- **What a jump does to today** (`syncTodayStatuses` in `dayStatuses.ts`, used by the seed too):
  - Back in time: status changes recorded in the visit's history after the new time are undone, so the visit is in the state it had then; `arrivedAt` goes if it is later. Pending invoices of visits that are no longer Done are removed (as before).
  - Forward: a visit moves forward to the status that fits the time, never backwards, so a status set by hand stays (an early arrival stays Arrived until its time comes). Each step gets a history entry dated when it would have happened (arrival, start, end), never later than the clock. Someone already marked Arrived can't turn into a No-show; they become Done. _Changed the same day: the clock no longer moves on a status set by hand at all; see "Early arrivals" below._
  - Never touched: past and future days, cancelled visits, and visits whose invoice is paid or reimbursed (rewinding them would orphan a paid invoice and its shared document).
- **Today's seeded visits now have history entries** for their arrival, start and end, the same as visits moved on by a jump, so the drawer's history matches the status.
- **`DB_VERSION` 4** (the demo state changed shape): older saved data is reseeded, as for earlier versions. The version constant moved to `seed.ts`, which writes it, and `store.ts` re-exports it.
- **The Agenda opens at the start of the working day** (earliest opening time of the shown practitioners on the shown days, else 08:00) instead of near the current time: a demo starts from the morning. The keyboard's first stop is still near the current time on today's column.
- **"Demo time 08:30"** is a badge in the Today and Agenda headers, shown only in demo mode. It isn't a live region (it changes every minute); jumps are announced in the Demo panel's status line.
- **Still on the device clock, on purpose:** ids, toast and tooltip timers (they measure real durations), the store's "new day" check, and the styleguide's sample dates.

## Appointments on future days have no status (2026-12-15)

- **One rule in `transitions.ts`:** `checkTransition` refuses Arrived, In consultation, Done and No-show with reason `future_day` when the appointment is on a later calendar day than `now()` ("Available on the day of the appointment."). It is checked before the order rules, so all four actions give the same explanation. "Day" is the local calendar day: at 23:59 tomorrow's visit is still refused.
- **The UI shows it, not hides it:** the drawer's four status buttons stay focusable (`aria-disabled`) with the reason as their description and tooltip, and a sentence under the status says that changes are available on the day and the visit can still be moved or cancelled. Today only lists today's visits, and the Agenda's status actions are the drawer's, so they share the rule.
- **Badges are not masked on screen.** The Agenda, the patient file and the patient app show the stored status; the rule, the seed and the migration make sure a future appointment's status is always Confirmed or Cancelled. Masking would hide a data bug instead of preventing it.
- **Seed:** a visit later than the clock is booked: the old "arrived up to 20 minutes before" rule is gone (an early arrival is only ever set by hand). In its first minutes after the start time (0–10, per visit) a visit is Arrived, then In consultation. Seeded cancellations are dated no later than the clock.
- **Migration, not reseed:** `DB_VERSION` 5. Saved data of version 3 or 4 is repaired in place (`repairStatuses` in `dayStatuses.ts`), then today is brought in line with the clock, so the demo's bookings and messages survive. A future appointment with a visit status goes back to booked, losing its arrival time, its status and "Invoice paid" history entries, its invoice (even a paid one: the visit hasn't happened) and the invoice document shared from it. A visit later today keeps at most Arrived (if its arrival time isn't later than the clock). Version 3 data gets the 08:30 clock.

## Early arrivals: Arrived has no time limit on the day (2026-12-15)

- **Arrived is allowed at any time on the appointment's day,** with no window before the start: patients often come very early. It was already unrestricted in time; what changed is that the next step waits for the clock. Past days are unchanged (a forgotten arrival can still be recorded).
- **In consultation waits for the start time** (`too_early`, "Available once the appointment time is reached."), checked after the order rule, so a booked visit still says "Mark the patient as arrived first." Salvia Pro adds the time: "Available once the appointment time is reached (14:00)". Done still needs In consultation; No-show still needs a booked visit past its start.
- **The clock never moves a status set by hand.** Status steps the clock makes (seed and time jumps) are flagged `auto` in the visit's history; a visit whose latest step was set by someone at the practice is left alone by forward jumps. Otherwise, jumping past an early arrival's start time would start the consultation by itself and the "Start consultation" step couldn't be shown. Going back in time still undoes hand-set steps recorded after the new time.
- **Waiting room:** lists every Arrived visit of the day, early ones included, sorted by arrival; the counter starts at `arrivedAt` (the clock's time when the button was pressed). Each entry now shows the appointment time ("Arrived at 08:30 · appointment 14:00 · with …"), so an early arrival is obvious.
- **`DB_VERSION` 6:** history entries gained `auto`. Saved data from versions 3–5 can't tell the clock's steps from hand-set ones, so today's status steps there are all treated as the clock's (`flagClockSteps`): those visits keep moving with the clock. A hand-set early arrival saved before this version may therefore be moved on by the next jump; it only affects data saved before the update.

## The practice's patient database (2026-12-15)

- **Every profile sees every patient of the practice.** The task replaced any "practitioners only see patients they have treated" idea, limited summaries and an "All practice patients" toggle; none of these existed in the code, so nothing had to be removed. The Patients table, global search, New appointment and New message pickers all read `practicePatients` through `patientsForProfile(db, profileId, practiceId)`. The profile is taken on purpose and never narrows the list, so the rule sits next to the message rule in `access.ts` and has a test per profile.
- **"Patient of the practice"** is unchanged: a file there (`practiceIds`) or any non-cancelled visit with one of its practitioners.
- **Today, Agenda, Billing, Insights and Teleconsultation still follow the practitioner filter:** they list visits, invoices and counts, not patient records (SDD §6.2). Insights' "new patients" counts first visits per shown practitioner, a statistic, not a list of who may be seen.
- **A relative joins the account holder's practices when added,** not on their first booking: every dependent must be in the practice's database so the whole team can work with them. The patient app has no way to choose a practice there, and Léa's practices are the ones that know the family. Booking with another practice still opens a file there.
- **The link lives on the patient record** (`accountLink: { holderId, relation }`), as the task asks, and `Account.relatives` stays the patient app's list. The two are kept in step by `addRelative`, `updateRelation` and `removeRelative`. Removing a relative unlinks the file and keeps it (as before); it no longer inherits Léa's details.
- **"Partner" became "Spouse"** to match the four relations asked for (Spouse, Child, Parent, Other); the migration renames saved values.
- **Inheritance is per field:** each of phone, email and address is the relative's own, else the holder's. Hugo (7) has none of his own; Jean has his own phone, email and address. A one-line address is enough for the prototype.
- **"New" is per profile** (`fromApp.seenBy`), stored with the data so every tab and profile agrees: opening the file clears it for that profile only. Only relatives added in the app get it, not patients the practice creates itself.
- **The new-patient toast goes to every Salvia Pro tab, whatever its profile or shown agendas:** a new record concerns the whole team, and it carries no confidential content (name and the holder's name only). A bell entry is added too. Toasts already sit in a polite live region, so there is no separate announcement.
- **"My patients"** (practitioners only, default "All patients"): at least one completed (Done) consultation with that practitioner, whatever the date. The front desk has no such filter.
- **A practitioner books on their own agenda by default,** even if the top bar shows other agendas; the front desk keeps the first shown agenda. A slot clicked in the Agenda keeps that column's practitioner.
- **`DB_VERSION` 7:** a migration, not a reseed. Every relative on the account gets the holder's practices and the link; one that had no practice file is marked "New".

## Online source in Salvia Pro (2026-12-15)

- **"Online" in New appointment records a booking the patient made online elsewhere** (another platform, the practice's website). It is entered by the practice, so its history reads "Booked online" by the practice and Léa's app shows it as "New" like any visit the practice books. It counts as an online booking in Today's KPI and Insights and gets the globe icon, like a patient-app booking. Salvia Pro's "New online booking" toast stays for bookings made on the patient side.
- **No migration:** every patient-app booking was already saved as `'online'`, so no saved data needed fixing and the store version stays 7.
- **Labels kept as they were:** the drawer's options read Phone, Walk-in, Online; the drawer and patient file read "Online", "By phone", "Walk-in".

## Deployment (2026-12-15)

- **Production address `salvia-drab.vercel.app`:** `salvia.vercel.app` was taken, so Vercel gave the project that name. A custom domain can be added later (Project → Settings → Domains); then `og:url`, `og:image`, `twitter:image` and the canonical link in `index.html` must change with it, since link previews need absolute URLs.
- **`noindex` stays** (meta and header, SDD §10.7): the demo is shared by link, not found by search. LinkedIn and other link previews still read the Open Graph tags.
- **Deployment Protection left at Vercel's default:** preview URLs need a Vercel login, the production domain is public.
- **Uploads go through `.vercelignore`:** without it the CLI would upload local folders such as `.claude/`. Vercel installs and builds from `package.json` itself.
- **The share image is a committed PNG,** re-rendered with `node scripts/og-image.mjs` when the brand changes: no image library in the project, and the colours come from `tokens.css`.
- **The project's dashboard preset reads "Other";** `vercel.json` (`"framework": "vite"`, build command, output directory) is what each deployment uses.
