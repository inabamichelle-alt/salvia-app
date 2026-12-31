# Salvia — Phase prompts for Claude Code

How to use:
1. Create an empty folder `salvia/`. Put `CLAUDE.md` at the root and `SDD.md` inside `salvia/docs/`.
2. Open the folder in Claude Code (Desktop app → Code tab → choose the folder).
3. Paste **one phase at a time**. Approve the plan, let it build, check the result in the preview, then move on.
4. Start each new phase in a **fresh session** (or type `/clear`) — the SDD and CLAUDE.md keep the context, so a clean session avoids confusion from earlier work.
5. If something looks wrong, fix it inside the same phase before moving on. Don't carry bugs forward.

---

## Phase 0 — Project setup + design system + styleguide

```
Read CLAUDE.md and docs/SDD.md sections 1, 3, 4, 5 and 10.

Phase 0 goal: set up the project and build the design system. No product screens yet.

1. Scaffold Vite + React 18 + TypeScript (strict) in this folder. Install only the dependencies listed in SDD §10.1. Configure ESLint (with jsx-a11y) and Prettier. Add npm scripts: dev, build, lint.
2. Create src/styles/tokens.css with every token from SDD §4.1–4.5 as CSS variables, mapped into Tailwind v4 via @theme. Load Figtree from @fontsource-variable/figtree. Set html lang="en", base font size 100%, body uses --color-bg and --color-text.
3. Build the shared component library in src/shared/ui listed in SDD §4.6, with all states, both densities (comfortable/compact via a prop or context), and the accessibility rules of SDD §5 (focus-visible ring, keyboard, ARIA, focus trap for Modal/BottomSheet/Drawer, Esc to close and return focus).
4. Create the folder structure of SDD §10.3 (empty placeholders are fine for apps).
5. Set up routing: "/" (simple placeholder hub), "/styleguide", "/pro/*" and "/app/*" placeholders. The /app layout must already use the PhoneFrame rule of SDD §8.1 (frame at ≥768px, full screen below).
6. Build /styleguide: color swatches with hex and contrast notes, type scale, spacing, radius, shadows, and every component in every state.
7. Create docs/DECISIONS.md and docs/CHANGELOG.md.

Start by showing me your plan. After I approve, implement, run build + lint, open /styleguide in the preview at 1440px and at 390px, fix issues, then summarize and commit.
```

---

## Phase 1 — Data layer, seed data, cross-tab sync, demo hub

```
Read CLAUDE.md and docs/SDD.md sections 1.4, 6.3, 9 and 10.4–10.5.

Phase 1 goal: the shared mock backend that both apps will use.

1. src/shared/data/types.ts with the data model of SDD §10.4.
2. src/shared/data/seed.ts generating all seed data of SDD §9, with dates relative to the real current date (so the demo is always fresh). Deterministic (seeded random) so reloading gives the same data.
3. src/shared/data/store.ts — Zustand store with persist (localStorage key "salvia-db-v1") and typed actions: create/update/cancel/reschedule appointment, change status, create patient, add relative, send message, mark read, share/upload document, update visit types, update weekly hours, add/remove time block, update booking settings, reset data.
4. src/shared/data/slots.ts — slot generation and conflict detection exactly as SDD §10.5. Add Vitest unit tests for slots and status transitions.
5. src/shared/data/sync.ts — cross-tab sync (storage event + BroadcastChannel "salvia" with typed events) and a useLiveRegion hook for aria-live announcements + toasts.
6. src/shared/lib/format.ts — date/time/currency formatters (enGB, Monday week start, EUR, 24h).
7. Build the demo hub at "/" (SDD §10.2) and the Demo controls panel (SDD §10.5).

To verify sync, add a temporary debug section on /styleguide that lists today's appointments and a button to create a fake one — open two tabs and confirm it updates live. Remove it at the end of the phase.

Show me your plan first. After approval: implement, run tests, build, lint, summarize, commit.
```

---

## Phase 2 — Patient app (mobile), part A: shell, home, search, profile, booking

```
Read CLAUDE.md and docs/SDD.md sections 6.1, 7.1, 8.1, 8.4 and 9.4.

Phase 2 goal: the core of the B2C mobile app. Design viewport 390×844.

1. Patient app layout: status bar placeholder, top app bar patterns, bottom tab bar (Home, Appointments, Messages, Documents, Account) with badges, safe areas, PhoneFrame on wide screens. Tabs not built yet show a simple "Coming in the next phase" placeholder — this will be replaced in Phase 3.
2. Welcome/onboarding + mock sign-in (only on first launch; "Sign out" later returns here).
3. Home screen exactly as SDD §6.1.
4. Search: full-screen search, recent searches, results list with next 3 slots per practitioner, filters bottom sheet, empty state, skeleton loading.
5. Practitioner profile with sticky "Book appointment" CTA.
6. Complete booking flow SDD §7.1 (5 steps with Stepper, back navigation keeps choices, slot conflict re-check at confirm, confirmation screen). The new appointment must be written to the shared store.

Check every screen in the preview at 390px and 360px. Do a keyboard pass on the booking flow. Then open /pro in another tab is NOT needed yet — just confirm in the store debug (or localStorage) that the appointment is saved.

Show me your plan first, then implement, build, lint, summarize, commit.
```

---

## Phase 3 — Patient app (mobile), part B: appointments, teleconsult, messages, documents, account

```
Read CLAUDE.md and docs/SDD.md sections 6.1, 7.2, 7.3, 8.1, 8.4.

Phase 3 goal: finish the B2C app. Replace all placeholders from Phase 2.

1. Appointments: Upcoming/Past tabs, appointment detail with all actions (add to calendar = real .ics download, directions = map placeholder + link, reschedule, cancel bottom sheet with reason, message the practice), preparation checklist, live status from the store.
2. Teleconsultation waiting room and mock call (SDD §7.3). The call starts only when a "call.started" sync event arrives (Phase 5 will send it from B2B); for now add a Demo tools button "Simulate doctor joins".
3. Messages: thread list + thread view (send message, attach a document from Documents, read state, unread badge on tab).
4. Documents: filters by person and type, viewer, upload flow, "New" badge for documents shared by the practice.
5. Account: profile, relatives (list, add, edit — adding a relative creates a Patient), notifications switches, privacy switches, help, demo tools, sign out.
6. Toasts + aria-live announcements when sync events arrive (appointment changed by practice, new message, new document).

Check every screen at 390px, test empty states using "Reset data" + deleting items where possible, keyboard pass. Show me your plan first, then implement, build, lint, summarize, commit.
```

---

## Phase 4 — Pro app (desktop), part A: shell, Today, Agenda

```
Read CLAUDE.md and docs/SDD.md sections 6.2, 7.4, 7.5, 8.2, 8.3, 8.4.

Phase 4 goal: the heart of the B2B desktop app. Design viewport 1440×900, compact density.

1. Pro layout: collapsible sidebar, top bar (practice name, practitioner multi-select, global patient search with "/", New appointment button with "N", notifications, user menu with role switch Camille/Nadia), skip link, small-screen notice below 1024px, keyboard shortcuts help modal ("?"). Sidebar items not built yet show a placeholder page.
2. Today page (SDD §6.2) with live KPIs, timeline, waiting room with waiting-time counter, tasks.
3. Agenda exactly as SDD §8.3: Day, Week and Practitioners-side-by-side views, current-time line, motive colors legend, blocked time, outside-hours shading, show-cancelled toggle, roving-tabindex keyboard navigation.
4. Appointment drawer: patient summary, status transitions (SDD §10.5 rules), notes, reschedule, cancel, message patient.
5. New appointment drawer (SDD §7.5) including inline new-patient mini-form and overlap warning with "Book anyway".
6. Block time dialog.
7. Toast + aria-live when an online booking arrives from the patient app.

Test the B2B2C loop: open /app in one tab and /pro/agenda in another, book on mobile, confirm the event appears live on desktop. Change status to Arrived/In consultation/Done on desktop and confirm the patient app updates. Check at 1280px and 1440px, keyboard-only pass on the agenda.

Show me your plan first, then implement, build, lint, summarize, commit.
```

---

## Phase 5 — Pro app (desktop), part B: patients, messages, teleconsultation, billing, insights, settings

```
Read CLAUDE.md and docs/SDD.md sections 6.2, 6.3, 7.4, 7.6, 7.7, 8.2.

Phase 5 goal: finish the B2B app. Replace all placeholders from Phase 4.

1. Patients table (search, sort with aria-sort, pagination, new patient form) and Patient file page with tabs (Overview, Appointments history, Documents, Notes, Billing) and actions.
2. Messages inbox with filters, thread view, quick replies; replies appear live in the patient app.
3. Teleconsultation list and mock consultation room: "Start call" sends call.started to the patient app; "End call" → summary + Share document → document appears in patient Documents with "New" badge.
4. "Finish consultation → Share document" flow from the appointment drawer (SDD §7.4).
5. Billing table with period totals and real CSV export. Marking an appointment as Done must create an invoice (pending) that appears in Billing and in the patient file.
6. Insights with Recharts (occupancy, online vs phone, no-show rate, new patients) + "Show as table" toggle for accessibility.
7. Settings: online booking switch and rules, visit types CRUD, weekly opening hours editor per practitioner + exceptions, reminders, team, practice profile with live preview of what patients see. All changes must immediately affect slots and profiles in the patient app (SDD §6.3).

Test flows 7.6 and 7.7 end to end in two tabs. Check at 1280px and 1440px, keyboard pass. Show me your plan first, then implement, build, lint, summarize, commit.
```

---

## Phase 6 — Integration QA, accessibility audit, polish, deploy

```
Read CLAUDE.md and the whole docs/SDD.md, especially sections 5, 6.3, 8.4 and 11.

Phase 6 goal: make it portfolio-ready.

1. Walk through every flow in SDD §7 in both apps and fix anything broken. Produce a checklist in docs/QA.md marking each item of SDD §6 and §7 as working.
2. Accessibility audit: add @axe-core/react in development only, fix all serious/critical issues on every main route; keyboard-only walkthrough of flows 7.4, 7.5, 7.6; check 200% zoom on the patient app; check prefers-reduced-motion.
3. Consistency pass: no hardcoded colors/sizes (search the codebase), consistent spacing, all empty/loading/error states present (SDD §8.4), copy tone (SDD §9.4).
4. Performance: lazy-load the /pro and /app route bundles and Recharts.
5. README.md as described in SDD §11, including a 2-minute demo script for portfolio visitors.
6. Prepare for Vercel deployment (SPA rewrite config, meta tags from SDD §10.7). Tell me the exact steps to deploy; don't deploy yourself.

Show me your plan first, then implement, build, lint, summarize, commit.
```
