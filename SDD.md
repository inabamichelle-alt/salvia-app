# Salvia — Spec-Driven Design Document (SDD)

**Version:** 1.0 · **Owner:** Michelle Inaba · **Type:** Portfolio Playground concept (B2B2C healthcare booking)
**Reference product:** Doctolib (used as a functional benchmark only; no Doctolib name, logo, colors or assets appear anywhere in the build)

> This document is the single source of truth. Every implementation phase must read the relevant sections before writing code. If something is ambiguous, choose the simplest option that respects Section 3 (Design principles) and note the decision in `docs/DECISIONS.md`.

---

## 1. Product overview

### 1.1 Concept
**Salvia** (Latin *salvare*, "to heal"; also the sage plant) is a healthcare booking and practice-management platform with two connected sides:

| Side | Who | Device | Product name |
|---|---|---|---|
| **B2B** | Practitioners and front-desk staff of a medical practice | Desktop web app | **Salvia Pro** |
| **B2C** | Patients and the relatives they manage (children, parents) | Mobile app | **Salvia** |

Both prototypes share one data layer. **An action on one side is visible on the other side in real time** (e.g., a patient books on mobile → the appointment appears in the practitioner's agenda on desktop). This connection is the core story of the portfolio case.

### 1.2 Goals of the prototype
1. Two fully clickable, fully functional prototypes: no dead buttons, no lorem ipsum, realistic data.
2. Demonstrate the B2B2C loop: practice settings → patient availability → booking → practice agenda → consultation → documents back to patient.
3. Show a calm, light, minimalist visual language suited to health and wellness.
4. Meet WCAG 2.2 AA.

### 1.3 Out of scope
Real authentication, real payments, real video calls, real maps, backend/server, push notifications, multi-language switching (UI is English; code must be i18n-ready with all strings in one `copy` module per app).

### 1.4 Market context (for realism)
Fictional practices are located in **Paris, France**. Currency **EUR (€)**, date format **DD/MM/YYYY**, 24-hour time, week starts on **Monday**. No star ratings or patient reviews of practitioners (industry norm in France; ethical choice).

---

## 2. Personas

**P1 — Dr. Camille Laurent (B2B primary user)**
General practitioner, 41, works at *Centre de Santé Canal Saint-Martin* (Paris 10e) with 3 colleagues. Uses the agenda all day on a 14–15" laptop and a large monitor. Needs: see today at a glance, know who is in the waiting room, reduce no-shows, open a patient file in two clicks.

**P2 — Nadia Benali (B2B secondary user)**
Front-desk assistant at the same practice. Manages all 4 practitioners' agendas, answers phone bookings, handles patient messages, checks billing.

**P3 — Léa Martin (B2C primary user)**
34, product manager, books for herself and her son **Hugo (7)**. Uses the app on her phone between meetings or on the metro. Needs: find a slot fast, book in under a minute, get reminders, find documents (prescriptions) when at the pharmacy.

**P4 — Jean Martin (B2C relative profile)**
Léa's father, 68, managed from Léa's account (relative profile). Validates the "book for a relative" flow.

---

## 3. Design principles

1. **Lightness first.** Generous whitespace, one primary action per screen, soft surfaces, no heavy shadows, no dense borders. Opening the app should feel like a breath, not a dashboard.
2. **Calm, not clinical.** Warm off-white backgrounds and sage greens instead of hospital blue and pure white. Red appears only for real errors or destructive actions.
3. **Clarity over decoration.** No gradients, no illustrations inside functional screens, no stock photos. Practitioners are shown with initials avatars.
4. **Reassuring language.** Plain, short, sentence-case copy. Always tell the user what happens next ("You'll get a reminder 24 h before").
5. **Same system, two densities.** Mobile (B2C) uses the comfortable density; desktop (B2B) uses the compact density. Same tokens, same components.
6. **Never rely on color alone.** Every status has color + icon + text label.

---

## 4. Design system

All values are implemented as CSS variables in `src/styles/tokens.css` and exposed through Tailwind CSS v4 `@theme`. **No hardcoded hex values in components.**

### 4.1 Color palette — "Sage & Linen"
All pairs below were contrast-checked (WCAG 2.2). Ratios are noted.

**Neutrals**
| Token | Hex | Usage |
|---|---|---|
| `--color-bg` | `#FAFAF7` | App background (warm linen off-white) |
| `--color-surface` | `#FFFFFF` | Cards, sheets, panels, table body |
| `--color-surface-subtle` | `#F2F5F1` | Section backgrounds, hover rows, sidebar |
| `--color-border` | `#E3E8E2` | Decorative dividers (non-essential) |
| `--color-border-strong` | `#C9D3CD` | Card outlines when needed |
| `--color-border-input` | `#7E9189` | Input, checkbox, radio borders (3.33:1 on white ✔ non-text 3:1) |
| `--color-text` | `#1F2A26` | Primary text (14.17:1 on bg ✔) |
| `--color-text-secondary` | `#5A6A63` | Secondary text, captions (5.46:1 on bg ✔) |
| `--color-text-placeholder` | `#66766F` | Placeholders (4.79:1 on white ✔) |

**Brand**
| Token | Hex | Usage |
|---|---|---|
| `--color-primary` | `#2F6B5A` | Primary buttons, links, active nav, focus ring (white text on it: 6.23:1 ✔) |
| `--color-primary-hover` | `#25574A` | Hover/pressed (8.27:1 ✔) |
| `--color-primary-soft` | `#E5EFEA` | Selected states, chips, soft highlights |
| `--color-primary-strong` | `#1F4A3E` | Text on `primary-soft` (8.48:1 ✔) |
| `--color-accent-soft` | `#FBEDE3` | Warm highlight (apricot) for "next appointment", gentle nudges |
| `--color-accent-text` | `#8A4A22` | Text on `accent-soft` (5.94:1 ✔) |

**Semantic** (always paired with an icon and a label)
| Token | Text/icon | Soft background | Usage |
|---|---|---|---|
| success | `#2E7A4B` | `#E6F2EA` | Confirmed, paid, done |
| warning | `#8A5A00` | `#FBF1DC` | Pending, late, action needed |
| error | `#B3261E` | `#FBE9E7` | Errors, cancellations, no-show, destructive |
| info | `#3E5491` | `#EAEEF8` | Teleconsultation, informational banners |

**Calendar motive colors** (B2B agenda event left-border + soft fill; text stays `--color-text`):
sage `#2F6B5A`/`#E5EFEA` · apricot `#C46A35`/`#FBEDE3` · lavender `#6B5FA8`/`#EFEDF8` · sky `#3E7CA8`/`#E7F1F8` · sand `#9A7B3C`/`#F5EFE1` · rose `#A8506B`/`#F8E9EE`.

**Dark mode:** out of scope for v1. Keep all colors in tokens so it can be added later.

### 4.2 Typography
- **Font:** Figtree (variable), self-hosted via `@fontsource-variable/figtree`. Fallback: `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`.
- **Numbers:** `font-variant-numeric: tabular-nums` on times, prices, tables, stats.
- **Weights:** 400 (body), 500 (labels, buttons), 600 (headings). Never 700+.
- **Units:** `rem` only, so the UI respects browser/OS text size. Layout must not break at 200% zoom.

| Token | Size / line-height | Mobile use | Desktop use |
|---|---|---|---|
| `display` | 32 / 40 | Home greeting | — |
| `h1` | 28 / 36 | Screen titles | Page titles |
| `h2` | 22 / 30 | Section titles | Section titles |
| `h3` | 18 / 26 | Card titles | Panel titles |
| `body-lg` | 17 / 26 | Main body | — |
| `body` | 16 / 24 | Secondary body, inputs (≥16px on mobile inputs prevents iOS zoom) | Main body |
| `body-sm` | 14 / 20 | Captions, metadata | Table cells, secondary text |
| `caption` | 12 / 16 | Tab bar labels, badges | Badges, timestamps |

Minimum body size: 16px mobile, 14px desktop. Max line length for reading text: ~70 characters.

### 4.3 Spacing, radius, elevation
- **Spacing scale (8-pt grid, 4-pt for fine adjustments):** 4, 8, 12, 16, 24, 32, 40, 48, 64.
- **Mobile:** screen side padding 20px; vertical gap between sections 24–32px.
- **Desktop:** page padding 32px; card padding 24px; table row height 48px (compact) / 56px (comfortable).
- **Radius:** `sm` 8px (inputs, badges), `md` 12px (buttons, cards), `lg` 20px (bottom sheets, modals), `full` (pills, avatars).
- **Elevation:** only two levels. `shadow-1`: `0 1px 2px rgba(31,42,38,0.06)` for cards; `shadow-2`: `0 8px 24px rgba(31,42,38,0.10)` for sheets, popovers, modals. Prefer surface color contrast over shadows.

### 4.4 Iconography & imagery
- `lucide-react`, stroke width 1.75. Sizes: 20px (desktop, inline), 24px (mobile nav, primary actions).
- Every icon-only button has an `aria-label` and a tooltip on desktop.
- Avatars: initials on a soft motive color, circle. No photos of people.
- Maps: a static, stylised placeholder block (soft grid + pin) with the address and an "Open in Maps" link. No external map libraries.

### 4.5 Motion
- Durations 150ms (hover, press), 200ms (expand/collapse), 250ms (sheets, page transitions). Easing `cubic-bezier(0.2, 0, 0, 1)`.
- Only opacity and transform. No bouncing, no parallax.
- `prefers-reduced-motion: reduce` → transitions become instant fades.

### 4.6 Core components (shared library in `src/shared/ui/`)
Each component: all states (default, hover, focus-visible, active, disabled, loading, error where relevant), keyboard support, ARIA, and both densities.

Button (primary, secondary, ghost, destructive; sizes sm/md/lg; icon-left; loading) · IconButton · Link · TextField · TextArea · Select · Combobox (searchable) · Checkbox · Radio group · Switch · DatePicker (simple month grid) · SegmentedControl · Chip / FilterChip · Badge / StatusBadge · Avatar · Card · ListItem · EmptyState · Skeleton · Toast · Banner (info/warning/error/success) · Modal (desktop) · BottomSheet (mobile) · SidePanel / Drawer (desktop) · Tabs · Table (sortable headers, sticky header, row selection) · Tooltip · Pagination · Stepper (booking progress) · TimeSlotButton · PhoneFrame (desktop wrapper for the mobile app).

A `/styleguide` route renders every token and component with its states. It is part of the portfolio deliverable.

---

## 5. Accessibility requirements (WCAG 2.2 AA)

1. Contrast: text ≥ 4.5:1; large text and UI component boundaries/icons ≥ 3:1 (palette pre-validated in 4.1).
2. Touch targets ≥ 44×44 px on mobile; ≥ 24×24 px on desktop with spacing (2.5.8).
3. Visible focus on everything interactive: 2px `--color-primary` outline + 2px offset, never removed. Focus is not hidden behind sticky headers/footers (2.4.11).
4. Full keyboard operability on desktop: Tab order follows visual order; arrow keys inside calendar grid, tabs, radio groups, time-slot grid; `Esc` closes modal/drawer/sheet and returns focus to the trigger; focus is trapped inside open modals.
5. Semantic HTML first: landmarks (`header`, `nav`, `main`, `aside`), one `h1` per screen, logical heading levels, real `button`/`a` elements, `table` for tabular data.
6. Every form field has a visible label (no placeholder-only labels). Errors are shown in text below the field, linked with `aria-describedby`, announced via `aria-live="polite"`, and the first invalid field receives focus on submit.
7. Status never by color alone (icon + text).
8. Dynamic content (toasts, live sync updates, waiting-room changes) announced via an `aria-live` region.
9. Skip link "Skip to main content" on desktop.
10. `lang="en"` on `<html>`; descriptive `<title>` per route ("Agenda · Salvia Pro").
11. Respect `prefers-reduced-motion` and 200% zoom / large OS text without horizontal scrolling on mobile.
12. Time slots read as full sentences for screen readers: "Tuesday 14 January, 9:30, available".
13. No time limits on any flow (booking holds are visual only).

---

## 6. Information architecture

### 6.1 B2C — Salvia (mobile)

**Bottom tab bar (5 items, labels always visible):**
`Home` · `Appointments` · `Messages` · `Documents` · `Account`

```
Salvia (mobile)
├── Onboarding (first launch only)
│   ├── Welcome (3 calm intro cards, skippable)
│   └── Sign in (mock: prefilled as Léa Martin → "Continue")
├── Home
│   ├── Greeting + search bar ("Name, specialty, practice")
│   ├── "Book an appointment" (primary button, full width, ≥ 44px, directly below the search bar) → Search with the field focused
│   ├── Next appointment card (accent-soft) → Appointment detail ("New" badge when the practice booked it and it hasn't been opened)
│   ├── Quick actions: Book again · Teleconsultation · Upload a document
│   ├── Your practitioners (recently seen) → Practitioner profile
│   └── Health reminders (e.g., "Hugo's vaccine booster is due")
├── Search (full-screen from Home search bar)
│   ├── Query + location ("Paris 10e" default) + recent searches
│   ├── Results list (practitioner cards with next 3 slots)
│   │   └── Filters (bottom sheet): Availability (today, next 3 days, this week), Visit type (in person/video), Languages, Accepts new patients, Convention sector
│   └── Practitioner profile
│       ├── Header (avatar, name, specialty, practice, address)
│       ├── Book appointment (sticky CTA)
│       ├── Sections: About · Visit types & fees · Languages · Address & access · Opening hours · Payment methods
│       └── Booking flow (see 7.1)
├── Appointments
│   ├── "Book an appointment" (primary button aligned with the title; below it when the width is too narrow) → Search with the field focused
│   ├── Tabs: Upcoming · Past (sorted by date; a visit the practice booked shows "New" until opened; the Upcoming empty state also offers "Book an appointment")
│   └── Appointment detail
│       ├── Date, time, practitioner, motive, mode, patient (me or relative)
│       ├── Actions: Add to calendar · Get directions · Reschedule · Cancel · Message the practice
│       ├── Preparation checklist (bring Carte Vitale, previous results…)
│       ├── Teleconsultation → Waiting room (camera/mic check, "Your doctor will join soon")
│       └── Past: documents shared after the visit, "Book again"
├── Messages
│   ├── Conversation list: one row per conversation, newest activity first. Each row: sender's name and role ("Nadia · Front desk", "Dr. Thomas Nguyen · Dermatologist"), subject, preview, time, its own unread badge
│   └── Conversation (chat UI, attach document, read receipts); each practice message is signed with the sender's name and role above the bubble
├── Documents
│   ├── Filter by person (Léa / Hugo / Jean) and type (Prescription, Lab result, Report, Invoice)
│   ├── Document viewer (mock PDF preview card + Share + Download)
│   └── Upload document (camera/file mock → choose type → choose person)
└── Account
    ├── My profile (personal info, Carte Vitale on file)
    ├── Relatives (list, add relative form, edit)
    ├── Notifications (switches: reminders, messages, document available)
    ├── Privacy & security (data sharing consent switches)
    ├── Help
    └── Sign out (resets to onboarding)
```

### 6.2 B2B — Salvia Pro (desktop)

**Layout:** left sidebar (240px, collapsible to 72px icon rail) + top bar + main content + contextual right drawer (400px).

**Top bar:** practice name + practitioner switcher (multi-select: view one or several agendas) · global patient search (`/` shortcut) · "New appointment" primary button (`N`) · notifications bell · user menu.

**User menu (view the prototype as…):** lists 5 profiles with avatar initials, name and role: Dr. Camille Laurent (General practitioner, default), Dr. Thomas Nguyen (Dermatologist), Inès Moreau (Physiotherapist), Dr. Sofia Haddad (Pediatrician), Nadia (Front desk). The current one is checked. A menu button: profiles are `menuitemradio` with `aria-checked`, ↑/↓/Home/End move, Esc closes and returns focus to the trigger; switching is one click. Below: Keyboard shortcuts, Back to the demo hub.
- **A switch is a new session as that person.** The tab goes to the profile's landing page, replacing the current history entry (Back can't return to the previous profile's page), whatever page it was on, including the landing page itself:

  | Profile | Landing page |
  | --- | --- |
  | Dr. Camille Laurent, Dr. Thomas Nguyen, Inès Moreau, Dr. Sofia Haddad (practitioners) | **Today**, only their own agenda |
  | Nadia (front desk) | **Agenda**, Practitioners side by side, all practitioners selected |

  Every drawer, modal, popover and menu closes; the selected appointment or patient, search text, table filters, sorting, pagination, tabs, the agenda date and "Show cancelled" are cleared. Focus moves to the landing page's h1 and the switch is announced ("Now viewing as Nadia, Front desk. Showing the Agenda."). Data (appointments, messages, invoices) is untouched, and other tabs keep their own profile.
- **Switching resets the tab's context to the profile's defaults.** A practitioner: practitioner filter = only themselves, greeting with their own name on Today ("Good afternoon, Dr. Nguyen"; untitled practitioners by first name, "Inès"), Agenda in Week view. The front desk: all practitioners, Agenda in Practitioners side by side. The visit-type filter and "Show cancelled" are cleared. The practitioner multi-select can still be changed afterwards.
- **Everything practitioner-scoped follows the practitioner filter:** Today's KPIs, timeline, waiting room and tasks (documents to share, pending invoices), Agenda, Teleconsultation, Billing and Insights. Messages do not: they follow the confidentiality rule below. Patient records do not either: they follow the next rule.
- **The patient database belongs to the practice (replaces any "practitioners only see patients they have treated" rule).** Every profile, practitioner or front desk, sees every patient of the practice whatever the practitioner filter says, including patients with no appointment or no practitioner yet and relatives just added in the patient app. Every profile can open the whole patient file (`/pro/patients/:id`, all tabs) and book for any patient, even one who has never seen that practitioner; a practitioner's New appointment uses their own agenda by default (a slot clicked in the Agenda keeps that slot's practitioner). Patients appear in the Patients table, the global search, the New appointment search and the Send message picker (Share document opens from the patient file). The data layer gives the same list to every profile (`patientsForProfile` in `access.ts`). Message privacy, invoices and documents are unchanged.
- **Conversations are confidential (overrides anything else in this document).** Each conversation has exactly one practice-side participant: a practitioner or the front desk (Nadia), plus the patient. A profile sees only the conversations it is the participant of, the ones addressed to it or started by it. Nobody has an override, not the front desk and not the practitioners, and the practitioner filter never widens it. This applies to everything derived from messages:
  - Messages list (filters **Unread** and **All**, both scoped; there is no "Assigned to me"), the sidebar unread badge, and the "unread messages" task on Today.
  - The bell, toasts and aria-live announcements for new messages: only tabs showing the addressed profile get them; other tabs hear nothing, not even the patient's name or subject.
  - Direct access: `/pro/messages/:threadId` for someone else's conversation shows "You don't have access to this conversation" with a link back to Messages, never the content. Switching profile while a conversation is open follows the landing-page rule.
  - Writing: "Send message" and "New message" start a conversation owned by the current profile. A profile cannot read, reply to or mark read a conversation it doesn't take part in; the data layer refuses it, not only the screen.
  - The booking message a patient writes to a practitioner ("Message from the patient" in the appointment drawer) is shown only to that practitioner; other profiles see that it exists and who it is for.
  - Counts without content (Insights, KPIs) are not affected.
- **Per tab:** the profile and its context are kept in `sessionStorage`, so two Salvia Pro tabs can show two profiles, and a reload keeps the tab's profile. A practitioner never starts with a filter that leaves them out. Data still syncs between tabs. The sidebar and the bell stay per device (`localStorage`).
- **Sync toasts follow the shown agendas:** "New online booking" (and patient cancel/move) toasts and bell entries appear only in tabs whose shown agendas include that practitioner.

**Sidebar:**
```
Salvia Pro (desktop)
├── Today (default home)
│   ├── KPIs: appointments today, in waiting room, online bookings (24h), no-shows this week
│   ├── Timeline of today's appointments with live status
│   ├── Waiting room list (arrived patients + waiting time)
│   └── Tasks: unread messages, documents to sign, pending invoices
├── Agenda
│   ├── Views: Day · Week (default) · Practitioners side by side (day)
│   ├── Navigation: Today button, prev/next, date picker, keyboard ←/→
│   ├── Click empty slot → New appointment drawer
│   ├── Click event → Appointment drawer (status actions, patient summary, notes, reschedule, cancel)
│   ├── Block time (time off, meeting) with reason
│   └── Legend of visit-type colors + filter by practitioner / visit type
├── Patients
│   ├── Table: name, age, phone, last visit, next visit, practitioner, tags (sortable, searchable, paginated)
│   │   ├── Every patient of the practice for every profile; "New" badge on a patient added from the patient app until this profile opens the file
│   │   ├── "Relative of Léa Martin" tag on relatives linked to an account; the phone column shows the account holder's number when they have none
│   │   └── Practitioners only: "All patients" (default) / "My patients" (at least one completed consultation with them)
│   ├── New patient form (identity, phone, email, address, Carte Vitale)
│   └── Patient file (page)
│       ├── Header: identity, contact, Carte Vitale status, alerts (allergies as free text); for a relative "Linked to Léa Martin's account · Spouse" with a link to her file
│       ├── Contact: phone, email and address, the account holder's ("From Léa Martin's account") when the relative has none of their own
│       ├── Relatives (account holder's file): each relative with relation and age, linking to their file
│       ├── Tabs: Overview · Appointments history · Documents · Notes · Billing
│       └── Actions: Book appointment · Send message · Share document
├── Messages
│   ├── Inbox of the current profile's own conversations (filters: unread, all) · thread view · quick replies
├── Teleconsultation
│   └── List of today's video visits → mock consultation room (patient tile, notes, end call → write summary → share document)
├── Billing
│   ├── Table of consultations: date, patient, act, amount, payment method, status (Paid / Pending / Reimbursed)
│   └── Totals for period + export CSV (real CSV download from mock data)
├── Insights
│   ├── Occupancy rate, online vs phone bookings, no-show rate, new patients (last 30 days)
│   └── Simple charts (bar + line), accessible with data table toggle
└── Settings
    ├── Online booking (master switch; booking window; minimum notice; allow new patients)
    ├── Visit types (CRUD: name, duration, price, color, in person/video, new patients only)
    ├── Opening hours & availability (weekly schedule per practitioner, exceptions)
    ├── Reminders (SMS/email 24h and 2h before — switches)
    ├── Team (list of practitioners and staff, roles)
    └── Practice profile (what patients see on the public profile — live preview)
```

### 6.3 Cross-side data map (what connects B2B ↔ B2C)
| B2B action | B2C effect |
|---|---|
| Edit opening hours / visit types / booking window | Available slots and motives update in Search and Booking |
| Turn off "allow new patients" | "Accepts new patients" filter + booking flow blocks new-patient motives |
| Change appointment status (Arrived, In consultation, Done) | Appointment detail shows live status; teleconsult waiting room shows "Doctor is joining" |
| Cancel/reschedule an appointment | Appointment updates + message in thread + toast on mobile |
| Share a document after consultation | Appears in Documents with "New" badge; Home shows notification |
| Reply to a message | Message appears in thread with unread badge on tab |
| Send a new message (patient file, appointment drawer, Messages) | A new conversation with its own subject, signed by the sender (practitioner or front desk) and owned by that profile, toast "New message from …" whose "View message" opens it; the tab badge counts unread conversations |
| Practice cancels or moves a visit | The notice goes to a conversation about that visit owned by whoever made the change (the front desk by default) |
| Practice creates an appointment for a patient | Appears live in Appointments › Upcoming (and as Next appointment on Home if it is the soonest) with a "New" badge, and a toast "Your practice booked an appointment: …" with "View appointment" |

| B2C action | B2B effect |
|---|---|
| Book an appointment | Event appears in Agenda (source: online), Today KPI increments, toast "New online booking" |
| Cancel / reschedule | Slot freed / moved, event history updated |
| Start a new message | The patient first chooses the recipient: one of the practitioners who saw or will see that person, or "Front desk". The conversation list and header show it ("To Dr. Sofia Haddad"). Only that profile's inbox, unread badge, Today task, bell and toast get it |
| Reply in a conversation | Always goes to the same practice-side participant |
| Share a document by message | The patient chooses the recipient the same way |
| Send a message / upload a document | Inbox unread count (the addressed profile only), patient file Documents tab |
| Add a relative (Account › Relatives, or booking step 1) | A new patient record at once, at the account holder's practices, linked to the holder with the relation (Spouse, Child, Parent, Other). Live in every Salvia Pro profile's Patients list, searches and pickers, with a "New" badge until each profile opens the file; toast and bell entry for everyone using Salvia Pro: "New patient from the patient app: Joe Martin (relative of Léa Martin)" with "Open file". Messages about a relative are written by the account holder and keep the confidentiality rule |
| Book for a relative | The visit appears in the chosen practitioner's Agenda under the relative's name |

---

## 7. Key user flows (must be fully functional)

### 7.1 B2C — Book an appointment (core flow)
1. Home → search "General practitioner" → results with next available slots.
2. Open practitioner profile → "Book appointment".
3. **Step 1 — Who is it for?** Me / Hugo / Jean / Add a relative.
4. **Step 2 — Have you consulted this practitioner before?** Yes / No (No filters to new-patient motives; blocked if practice doesn't accept new patients, with a kind explanation and alternatives).
5. **Step 3 — Visit type** (motive list with duration, price, in person/video).
6. **Step 4 — Choose a slot:** horizontal day strip (14 days) + time-slot grid; unavailable days are disabled with label; "No availability this week → Next available: Thu 16".
7. **Step 5 — Review & confirm:** summary, optional message to practitioner (textarea), consent checkbox for reminders, "Confirm appointment".
8. **Confirmation screen:** calm success state, "Add to calendar", "Back to home" (primary) and "View appointment" (secondary); appointment now in Appointments and in B2B Agenda. The tab bar stays visible throughout (§8.1).
- A stepper shows progress (Step x of 5); back navigation keeps previous choices.
- Slot conflicts: if the slot was taken meanwhile (e.g., booked from B2B in another tab), show an inline error and refresh the slots.

### 7.2 B2C — Reschedule / cancel
Appointment detail → Reschedule (reuses step 4 with the same motive) or Cancel (bottom sheet with reason radio + confirm; destructive button). Cancellation inside 24h shows a gentle notice.

### 7.3 B2C — Teleconsultation
Appointment detail (video) → "Join waiting room" (enabled from 15 min before in demo: always enabled with a note) → device check (mock toggles) → waiting state → when the B2B user starts the call, the screen switches to the mock call (two tiles, mute/camera/end) → end → "Your doctor will share documents here".

### 7.4 B2B — Manage the day
Today → see arrivals → mark patient "Arrived" (waiting time counter starts) → "Start consultation" → "Finish" → optional "Share document" (choose type, title) → status Done → document appears in B2C.

### 7.5 B2B — Create an appointment (phone booking)
Agenda → click empty slot (or `N`) → drawer: search existing patient or create new (inline mini-form) → visit type (duration auto-sets end time) → mode → notes → Save → event appears; overlapping slot shows a warning but allows "Book anyway" (overbooking is a real practice need).

### 7.6 B2B — Configure online booking
Settings → Visit types → add "Sports certificate, 20 min, €30, new patients allowed" → Settings → Opening hours → close Wednesday afternoons → switch to B2C tab → profile and slots reflect both changes.

### 7.7 B2B — Patient file
Patients → search "Martin" → open Léa Martin → tabs → see booking history including the online booking just made.

---

## 8. Screen specifications

### 8.1 Mobile (B2C) — global rules
- Design viewport: **390 × 844** (iPhone 14/15). Must work from 360 to 430 width.
- On screens ≥ 768px wide, render the app inside a `PhoneFrame` (rounded device outline, 390×844, centered on `--color-surface-subtle`) with a small caption: "Salvia — patient app (mobile prototype)". Below 768px, render full-screen.
- Status bar placeholder (time 9:41) inside the frame; respect `env(safe-area-inset-*)` when full-screen.
- Top app bar: back chevron (44px target) + title (h3) + optional action. Large title (h1) on tab root screens.
- Bottom tab bar: 64px + safe area, white surface, top hairline border; active = primary color icon + label 500 weight; badge counts for Messages and Documents.
- **Tab bar always visible, no dead ends.** After sign-in the bottom tab bar is fixed and visible on every screen, whatever flow the user is in: tab roots, search, practitioner profile, every booking step and the confirmation, reschedule and cancel, appointment detail, the teleconsultation waiting room and call, message threads, the document viewer and upload, and all Account subscreens. No screen, flow or sheet may hide, cover or dim it. The only screens without it are those before sign-in (welcome/onboarding and the mock sign-in). Home is always one tap away.
  - It is rendered once by the patient layout, outside every flow: a `nav` landmark with an `aria-label`, `aria-current="page"` on the active tab (search, profile and booking belong to Home), every target ≥ 44px.
  - Tapping a tab always opens that tab's root screen, including the active tab, closes any open sheet, and moves focus to the new screen's h1. There is no confirmation prompt.
  - Leaving a booking through the tab bar keeps the draft for the session; opening that practitioner's booking again resumes at the step the user left ("Continue your booking" on the profile).
  - Content scrolls above the tab bar and is never hidden behind it. Sticky bottom CTAs and the call controls sit directly above it; with the on-screen keyboard open, the focused field stays visible.
- Nested screens keep the back chevron (previous step or screen). After a booking is confirmed, the steps leave the browser history: Back from the confirmation goes to the screen before the booking.
  - No back chevron or browser Back may lead into a finished flow (booking steps, confirmation, reschedule, cancel). The appointment detail's back chevron goes to where it was opened from: Home (from the Home card) or the Appointments tab (from the list, the booking confirmation, or with no known origin). Cancelling ends on the Appointments tab.
- Sticky bottom CTA area on profile and booking steps (white, subtle top shadow, button full width, 52px height), directly above the tab bar.
- Lists over tables; cards with 16px padding, 12px radius.
- Sheets instead of modals; sheet has a grab handle, title, close button, and traps focus. Sheets open above the tab bar: their scrim covers the screen content only, never the tab bar.
- Pull-to-refresh not required. Loading uses skeletons (300–600ms simulated delay on search and booking confirmation).

### 8.2 Desktop (B2B) — global rules
- Design viewport: **1440 × 900**; must work from 1280 up to 1920. Below 1024px show a friendly notice: "Salvia Pro is designed for desktop. Widen your window or open the patient app" (with link).
- Content max width 1440 inside main area for non-agenda pages; Agenda uses full width.
- Page header: h1 title + short description (optional) + page actions aligned right.
- Right drawer for details (appointment, new appointment); full page for patient file.
- Tables: sticky header, sortable columns with `aria-sort`, row hover `surface-subtle`, zebra off, 48px rows, row click opens detail, checkbox selection where bulk actions exist.
- Keyboard shortcuts (listed in a "?" help modal): `/` search, `N` new appointment, `T` today, `←`/`→` previous/next period, `D`/`W` day/week view, `Esc` close.

### 8.3 Agenda specification (B2B)
- Time grid 07:00–20:00, 15-min gridlines (lighter) and hour lines (stronger), hour labels in `caption` tabular nums.
- Current-time indicator line in `--color-primary` with a dot, at the demo clock's time (§10.5).
- An early arrival keeps its Arrived badge at its scheduled place in the grid until the consultation starts.
- Opens with the start of the working day in view: the earliest opening time of the shown practitioners on the shown days (08:00 when nobody works), with one quarter hour above it, whatever the time. It scrolls there again when the period or view changes. The header shows "Demo time 08:30" while the demo clock is on (also on Today).
- Events: left border 3px in motive color + soft fill; content: time, patient name (500), motive (secondary), icons for video, new patient, online-booked. Status shown via small StatusBadge (Arrived, In consultation, Done, No-show, Cancelled — cancelled events are shown with strikethrough-free muted style and a "Cancelled" label, toggle "Show cancelled"). An appointment on a future day only ever shows Confirmed or Cancelled (§10.5).
- Blocked time: diagonal hatched neutral pattern + label.
- Unavailable hours (outside opening hours): `surface-subtle` background.
- Week view: 7 columns Mon–Sun (Sun usually closed); practitioners side-by-side view: one column per selected practitioner.
- Keyboard: grid cells focusable via roving tabindex; Enter on empty cell opens New appointment; Enter on event opens drawer.

### 8.4 Empty, loading, error states (both apps)
Every list/screen defines all three. Examples:
- No upcoming appointments → "Nothing planned. Book your next visit when you need it." + Search button.
- No search results → suggestions (widen dates, enable video, nearby areas).
- Agenda day with no events → subtle centered text "No appointments. Enjoy the calm." (B2B tone stays professional but warm).
- Error (simulated via demo panel) → Banner with retry.

---

## 9. Content & mock data

### 9.1 Practices & practitioners (seed)
- **Centre de Santé Canal Saint-Martin**, 12 Rue des Récollets, 75010 Paris — the B2B practice. Practitioners: Dr. Camille Laurent (General practitioner), Dr. Thomas Nguyen (Dermatologist), Inès Moreau (Physiotherapist), Dr. Sofia Haddad (Pediatrician).
- 8 other practitioners in other fictional Paris practices (11e, 3e, 18e, 20e, Montreuil) across: General practitioner, Dentist, Gynecologist, Ophthalmologist, Psychologist, Osteopath — so B2C search feels real.
- Each practitioner: languages (French, English, + one of Spanish/Portuguese/Arabic/Vietnamese), convention sector (Sector 1 / Sector 2 / Not contracted), accepts new patients (bool), teleconsultation (bool), 3–6 visit types with realistic Paris prices (GP €30, specialist €50–80, physio €35, psychologist €60).

### 9.2 Patients
- B2C account: **Léa Martin** (self), relatives **Hugo Martin** (7, son) and **Jean Martin** (68, father).
- Practice database: 40 realistic, diverse fictional patients with French-context names, ages 1–90, phone numbers in `06 xx xx xx xx` format, emails at `example.com`.

### 9.3 Appointments
- Generated **relative to the real current date** so the demo is always fresh: past 30 days (mostly Done, some No-show/Cancelled) and next 21 days (~65% occupancy for Dr. Laurent).
- Léa has: 1 upcoming in-person (Dr. Laurent, in 1–2 days at 09:30, always inside his opening hours: it is the "Next appointment" on Home), 1 upcoming video (Dr. Haddad for Hugo, later the same week, 3–7 days ahead), 1 upcoming dental check-up at another practice (Dr. Amélie Rousseau, Centre Dentaire du Marais, about 20 days ahead), 4 past with 3 shared documents.
- **Both apps tell the same story:** in the next 7 days the family's visits are only with Canal Saint-Martin practitioners, and each of them appears in the Salvia Pro agenda with the same date, time and practitioner. Visits at other practices are at least 14 days ahead or in the past. The patient app names the practice on every appointment card (lists, Home, detail). The seed is deterministic for a given day (seeded random generator); saved data from another seed version or day is replaced by a fresh seed.
- Today in B2B: 14 appointments for Dr. Laurent with mixed statuses consistent with the current time of day.

### 9.4 Copy guidelines
Sentence case. Short. Second person for patients ("Your appointment is confirmed"), neutral professional for practice. Dates written in full on patient side ("Tuesday 14 January at 09:30"). Avoid medical jargon on B2C. No exclamation marks except the booking confirmation.

---

## 10. Technical architecture

### 10.1 Stack
- **Vite + React 18 + TypeScript (strict)**
- **Tailwind CSS v4** (CSS-first `@theme` mapped to tokens)
- **React Router** (data/declarative routing, nested layouts)
- **Zustand** with `persist` middleware (localStorage) as the mock database
- **date-fns** (locale `enGB`, week starts Monday)
- **lucide-react** icons, **@fontsource-variable/figtree**
- **Recharts** for B2B Insights only
- Tooling: ESLint + Prettier, `eslint-plugin-jsx-a11y`. Optional: Vitest for the data layer (slot generation, conflict detection).
- No component library (shadcn, MUI…) — the custom library in `src/shared/ui` is part of the portfolio value. Radix primitives allowed only for Dialog, Popover, Tooltip, Tabs if accessibility is hard to achieve otherwise.

### 10.2 Routes
| Route | Content |
|---|---|
| `/` | Demo hub: product intro, two big cards "Open Salvia Pro (desktop)" and "Open Salvia (mobile)", a "How to try it" note (open both side by side in the same browser for the live sync; data stays in your browser; Demo → Reset all data), link to Styleguide, Demo controls |
| `/pro/*` | B2B app (`/pro/today`, `/pro/agenda`, `/pro/patients`, `/pro/patients/:id`, `/pro/messages`, `/pro/teleconsultation`, `/pro/billing`, `/pro/insights`, `/pro/settings/*`) |
| `/app/*` | B2C app (`/app/home`, `/app/search`, `/app/practitioners/:id`, `/app/book/:practitionerId/*`, `/app/appointments`, `/app/appointments/:id`, `/app/messages`, `/app/messages/:threadId`, `/app/documents`, `/app/account/*`, `/app/welcome`) |
| `/styleguide` | Tokens + components |

### 10.3 Folder structure
```
src/
  styles/tokens.css, globals.css
  shared/
    ui/            # component library
    data/          # types.ts, seed.ts, store.ts, selectors.ts, slots.ts, sync.ts
    hooks/         # useLiveRegion, useKeyboardShortcuts, useMediaQuery
    lib/           # format (dates, currency), ids, a11y helpers
  apps/
    pro/           # layouts, pages, components, copy.ts
    patient/       # layouts, pages, components, copy.ts
  hub/             # demo hub + demo controls
  styleguide/
docs/
  SDD.md, DECISIONS.md, CHANGELOG.md
```

### 10.4 Data model (TypeScript, simplified)
```ts
type ID = string;
type Practice = { id: ID; name: string; address: string; postcode: string; city: string; phone: string; paymentMethods: string[]; openingNote?: string };
type Practitioner = { id: ID; practiceId: ID; firstName: string; lastName: string; title: 'Dr.' | ''; specialty: string; languages: string[]; sector: 'Sector 1' | 'Sector 2' | 'Not contracted'; acceptsNewPatients: boolean; teleconsultation: boolean; bio: string; avatarColor: MotiveColor };
type VisitType = { id: ID; practitionerId: ID; name: string; durationMin: number; priceEur: number; mode: 'in_person' | 'video' | 'both'; newPatientsAllowed: boolean; existingPatientsOnly: boolean; color: MotiveColor; active: boolean };
type WeeklyHours = { practitionerId: ID; weekday: 1|2|3|4|5|6|7; ranges: { start: string; end: string }[] }; // "08:30"
type TimeBlock = { id: ID; practitionerId: ID; start: string; end: string; reason: string }; // ISO
type BookingSettings = { practiceId: ID; onlineBookingEnabled: boolean; bookingWindowDays: number; minNoticeHours: number; remindersSms: boolean; remindersEmail: boolean };
type Relation = 'Spouse' | 'Child' | 'Parent' | 'Other';
type Patient = { id: ID; firstName: string; lastName: string; birthDate: string; sex: 'F' | 'M' | 'X'; phone?: string; email?: string; address?: string; carteVitale: boolean; notes?: string; tags: string[];
  practiceIds: ID[] /* practices holding a file */; accountLink?: { holderId: ID; relation: Relation } /* a relative managed from that account */;
  fromApp?: { at: string; seenBy: ID[] } /* added in the patient app: Salvia Pro profiles that opened the file since ("New") */ };
// A relative's phone, email and address are their own, or else the account holder's (patients.ts → contactFor).
// The patient list is the practice's (patients.ts → practicePatients: a file there or a visit there), the same for every
// Salvia Pro profile (access.ts → patientsForProfile). Persisted data version 7: older relatives get their file and link on load.
type Account = { id: ID; holderPatientId: ID; relatives: { patientId: ID; relation: Relation }[] };
type AppointmentStatus = 'booked' | 'arrived' | 'in_consultation' | 'done' | 'no_show' | 'cancelled_patient' | 'cancelled_practice';
type Appointment = { id: ID; practitionerId: ID; patientId: ID; visitTypeId: ID; start: string; end: string; mode: 'in_person' | 'video'; status: AppointmentStatus; source: 'online' | 'phone' | 'walk_in'; patientMessage?: string; internalNote?: string; arrivedAt?: string; createdAt: string; history: { at: string; event: string; by: 'patient' | 'practice' }[]; seenByPatient?: boolean /* false: booked by the practice, not opened yet */ };
// source: how the visit was booked. The patient app always saves 'online' (by: 'patient'). Salvia Pro's New appointment offers
// Phone (default), Walk-in and Online (a booking the patient made online elsewhere, entered by the practice; by: 'practice').
// Labels: Online, By phone / Phone, Walk-in. Online visits count as online bookings (Today KPI, Insights) and show the globe icon.
type MessageSender = { kind: 'practitioner' | 'front_desk' | 'patient'; id?: ID; name: string; role: string }; // "Nadia", "Front desk"
type ParticipantId = ID; // a practitioner id, or "front_desk"
type Thread = { id: ID; practiceId: ID; patientId: ID; participantId: ParticipantId; subject: string; startedBy: MessageSender; appointmentId?: ID; messages: { id: ID; from: 'patient' | 'practice'; sender: MessageSender; body: string; sentAt: string; readByPatient: boolean; readByPractice: boolean; attachmentDocId?: ID }[] };
// One conversation = one topic started by one person. "Send message" in Salvia Pro starts a new one; replying inside a conversation keeps it there.
// participantId is the one practice-side participant (§6.2). Salvia Pro reads conversations only through
// src/shared/data/access.ts (threadsForProfile, unreadCountForProfile, threadForProfile), and the store's
// sendMessage / markThreadRead refuse a profile that isn't the participant. Persisted data version 3: older data is reseeded.
// In a real product the server must enforce this rule (authorization on every read, count, search and notification):
// in this prototype every tab holds all data in localStorage, so the browser enforcement is a demo of the behaviour, not a security boundary.
type Document = { id: ID; patientId: ID; type: 'prescription' | 'lab_result' | 'report' | 'invoice' | 'other'; title: string; date: string; sharedBy: 'practice' | 'patient'; practitionerId?: ID; seenByPatient: boolean };
type Invoice = { id: ID; appointmentId: ID; amountEur: number; method: 'Card' | 'Cash' | 'Carte Vitale' | 'Transfer'; status: 'paid' | 'pending' | 'reimbursed' };
```

### 10.5 Business logic rules
- **Slot generation** (`slots.ts`): available slots = weekly hours ∩ booking window ∩ min notice − existing non-cancelled appointments − time blocks; step = visit type duration; only if `onlineBookingEnabled`.
- **Conflict detection** used by both apps; B2C must re-check at confirm time.
- **Status transitions** (B2B): booked → arrived → in_consultation → done; booked → no_show (only after start time); any non-done → cancelled_*. Invalid transitions are disabled, not hidden.
  - **Arrived has no time limit on the day:** patients often come early, so a booked appointment can be marked Arrived at any time on its day, even hours before the start. It then shows in Today's waiting room, with a waiting time counted from the moment of arrival.
  - **In consultation** only after Arrived and once the scheduled start time is reached ("Available once the appointment time is reached"). **Done** only after In consultation. **No-show** only for a booked appointment once its start time has passed.
  - **The clock never moves a status set by hand:** a time jump moves on the visits the clock itself set (seed or earlier jumps); an early arrival stays Arrived until someone starts the consultation.
  - **Future days have no status.** An appointment on a later day than the clock can only be booked or cancelled: Arrived, In consultation, Done and No-show are refused by the data layer, and their actions (appointment drawer, Today, Agenda) are disabled with "Available on the day of the appointment", reachable by keyboard and screen reader. Cancel and reschedule stay allowed. No invoice or document exists for a visit that hasn't happened.
  - **Seed:** every appointment on a future day, and every one later today than the clock, is booked (or cancelled). Visits that have started are Arrived or In consultation, finished ones Done or No-show. A test checks this for every practitioner at the four demo times.
  - **Saved data is repaired** by the store migration (version 5): a future appointment with a visit status goes back to booked and loses its arrival time, status history, invoice and invoice document; one later today keeps at most Arrived. The demo's other changes are kept.
- Marking an appointment as Done creates a pending invoice that appears in Billing and in the patient file.
- **Invoice paid → shared with the patient.** When an invoice goes from Pending to Paid (invoice drawer in Billing or the patient file), the store records the payment method, adds "Invoice paid (method)" to the visit's history and shares the invoice once as an `invoice` document with the patient (`invoice.documentId` links them). It emits `document.shared`, so it appears in the patient app's Documents with a "New" badge and a toast. Reimbursing or editing a paid invoice shares nothing more.
- **Cross-tab sync** (`sync.ts`): listen to the `storage` event and rehydrate the Zustand store; additionally use `BroadcastChannel('salvia')` to emit typed events (`appointment.created`, `appointment.updated`, `message.created`, `document.shared`, `call.started`) that trigger toasts and `aria-live` announcements on the other side.
- **Demo controls** (floating "Demo" button bottom-left on hub and B2B; in B2C inside Account → "Demo tools"): Reset all data, Simulate incoming online booking, Simulate patient message, Simulate network error (next request fails), Demo time (below).
- **Demo clock** (`clock.ts`): the single source of "now" for both apps and the whole data layer: statuses and their rules, slot generation and minimum notice, "Today at…", greetings, waiting-room timers, the Agenda's current-time line. Code reads `now()`, never `new Date()`.
  - It starts at a time of day on the real current date and then runs in real time (waiting times keep counting). Default **08:30**: on fresh data, after "Reset all data" and on every new day (the data is reseeded on a new day).
  - The Demo panel shows the simulated time and jumps to **Morning 08:30, Midday 12:30, Afternoon 16:30, Evening 19:00**, a custom time, or **Use real time**. The setting is saved with the data, so every open tab shares it, and it stays until a reset.
  - A jump keeps today in step with the clock: forward, today's visits move on to the status that fits the time (each step added to the history, with a pending invoice for each new Done), and a status set by hand is never moved back. Backward, status changes recorded after the new time are undone and their pending invoices removed. Past and future days, cancelled visits and visits whose invoice is paid or reimbursed are never touched.

### 10.6 Quality gates (every phase)
- `npm run build` and `npm run lint` pass with zero errors.
- No `any` in TypeScript unless justified in a comment.
- No hardcoded colors/sizes outside tokens.
- Every new screen checked at 390px (B2C) or 1440px (B2B) in the browser preview, plus keyboard pass.
- Update `docs/CHANGELOG.md` and commit with a descriptive message.

### 10.7 Deployment
Static build deployable to Vercel or Netlify (SPA fallback rewrite to `index.html`). Add `<meta name="robots" content="noindex">` and Open Graph tags (title "Salvia — B2B2C healthcare prototype by Michelle Inaba").
- **Live:** Vercel project `salvia`, production <https://salvia-drab.vercel.app> (hub), `/pro` (Salvia Pro), `/app` (Salvia). Preview deployments stay behind Vercel login (default Deployment Protection); the production domain is public.
- `vercel.json`: framework Vite, `npm run build` → `dist`; every path except `/assets/*` rewrites to `index.html` (a missing asset is a 404, not the app); hashed assets cached for a year; `X-Robots-Tag: noindex`.
- Link preview: `og:image` / `twitter:image` `public/og-image.png` (1200×630, absolute URL, `summary_large_image`), made from the tokens by `scripts/og-image.mjs`; `og:url` and canonical point at production.

---

## 11. Definition of done (whole project)
- [ ] Every item in Sections 6 and 7 reachable and working in the browser; no dead links/buttons.
- [ ] B2B2C loop demonstrable in two tabs without page reload: book on mobile → appears on desktop; share document on desktop → appears on mobile.
- [ ] Styleguide page complete.
- [ ] Axe DevTools (or `@axe-core/react` in dev) shows zero serious/critical issues on all main routes.
- [ ] Keyboard-only walkthrough of flows 7.4, 7.5, 7.6 succeeds.
- [ ] Lighthouse accessibility ≥ 95 on `/app/home` and `/pro/today`.
- [ ] README with: concept, how to run, demo script (2-minute walkthrough), design decisions, credits ("Functional benchmark: Doctolib. All brand, visuals and data are original and fictional.").
