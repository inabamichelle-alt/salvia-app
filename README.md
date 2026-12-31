# Salvia — B2B2C healthcare prototype

**Salvia** (Latin _salvare_, "to heal"; also the sage plant) is a healthcare booking platform with two connected sides, built as a portfolio case:

| Side    | For                                      | Device                                   | Route  |
| ------- | ---------------------------------------- | ---------------------------------------- | ------ |
| **B2B** | Practitioners and front-desk staff       | Desktop web app                          | `/pro` |
| **B2C** | Patients and the relatives they book for | Mobile app (phone frame on wide screens) | `/app` |

Both apps share one mock data layer that lives in your browser. **What you do on one side shows up on the other, live, without reloading**: a patient books on the phone and the booking appears in the practice agenda; the doctor shares a prescription and it lands in the patient's Documents.

Everything is clickable and works: there are no dead buttons and no lorem ipsum. The data is fictional and generated around today's date, so the demo always looks current.

## Try it online

| What                                                  | Link                                 |
| ----------------------------------------------------- | ------------------------------------ |
| Demo hub (start here)                                 | <https://salvia-drab.vercel.app/>    |
| Salvia Pro (desktop, 1024px and wider)                | <https://salvia-drab.vercel.app/pro> |
| Salvia, the patient app (phone, or framed on desktop) | <https://salvia-drab.vercel.app/app> |

Open Salvia Pro and Salvia side by side **in the same browser** to see the live sync. Your data stays in your own browser; use **Demo → Reset all data** to start over.

> The full specification is in [`docs/SDD.md`](docs/SDD.md). Decisions taken along the way are in [`docs/DECISIONS.md`](docs/DECISIONS.md), changes in [`docs/CHANGELOG.md`](docs/CHANGELOG.md) and the final QA checklist in [`docs/QA.md`](docs/QA.md).

---

## 2-minute demo script

For portfolio visitors. Open the site on a laptop, then follow along.

**Set-up (10 s).** On the demo hub, open **Salvia Pro** and **Salvia** in two browser tabs (the "Open in a new tab" links), and put the windows side by side. In Salvia, tap **Skip** then **Continue**: you are Léa Martin.

1. **Book on the phone (40 s).** In Salvia, tap the search bar and choose **General practitioner**. Open **Dr. Camille Laurent** → **Book appointment** → _Léa Martin (me)_ → _Yes_ → _General consultation_ → pick a time (today, if one is offered) → **Confirm appointment**.
   ↳ On the desktop, a **"New online booking"** toast appears and the Today counters go up. Click **Open** to see it in the agenda.
2. **Run the day (40 s).** In Salvia Pro, on **Today**, find Léa's new visit in the timeline (or any patient's, if you booked another day). **Mark arrived** (the waiting room starts counting), then **Start consultation**, then **Finish**. Click **Share a document**, keep the suggested title, and share.
   ↳ Salvia follows each step on Léa's appointment ("Checked in", "In consultation", "Done"), and the document lands in **Documents** with a **New** badge.
3. **Change the rules (30 s).** In Salvia Pro, go to **Settings → Opening hours**, switch off Wednesday afternoon (remove 14:00–19:00) and **Save opening hours**.
   ↳ In Salvia, open Dr. Laurent's profile again: Wednesday now reads 08:30–12:30, and no afternoon slots are offered.
4. **Finish with the details (optional).** Try a video visit (Salvia → Appointments → the visit with Dr. Haddad → **Join waiting room**, then **Start call** from Salvia Pro → Teleconsultation), the keyboard shortcuts in Salvia Pro (press **?**), or the **Demo** button for simulated bookings, messages and network errors.

**Reset** at any time: Demo button (hub or Salvia Pro) → **Reset all data**, or Salvia → Account → Demo tools.

---

## Run it locally

Requirements: Node.js 20.19+ or 22.12+ (Vite 8).

```bash
npm install
npm run dev        # http://localhost:5173
```

| Command           | What it does                                                             |
| ----------------- | ------------------------------------------------------------------------ |
| `npm run dev`     | Dev server with hot reload, plus axe accessibility checks in the console |
| `npm run build`   | Type-check (`tsc -b`) and production build to `dist/`                    |
| `npm run preview` | Serve the production build locally                                       |
| `npm run lint`    | ESLint, including `jsx-a11y`                                             |
| `npm test`        | Vitest: slots, conflicts, status rules, sync, CSV, ICS, PDF              |

### Routes

- `/` — demo hub
- `/pro/today`, `/pro/agenda`, `/pro/patients`, `/pro/messages`, `/pro/teleconsultation`, `/pro/billing`, `/pro/insights`, `/pro/settings/*` — Salvia Pro
- `/app/home`, `/app/search`, `/app/appointments`, `/app/messages`, `/app/documents`, `/app/account` — Salvia
- `/styleguide` — the design system: every token and component, in every state

---

## Design decisions

- **Calm, not clinical.** The "Sage & Linen" palette uses warm off-white and sage instead of hospital blue and pure white. Red appears only for real errors and destructive actions. No gradients, stock photos or illustrations in functional screens; practitioners are initials avatars.
- **One system, two densities.** The same tokens and components run both apps: comfortable on mobile, compact on desktop.
- **Never colour alone.** Every status has a colour, an icon and a text label.
- **Reassuring copy.** Short, sentence case, and it always says what happens next ("You'll get a reminder 24 h before").
- **Realistic, not real.** Paris practices, euros, DD/MM/YYYY, 24-hour time, weeks starting on Monday. No star ratings or reviews of practitioners, which is the norm in France and an ethical choice.
- **Overbooking is allowed, with a warning.** Front desks need to squeeze in urgent patients, so an overlap shows a warning and a "Book anyway" button instead of a block.
- **Design tokens only.** Colours, type, radii, shadows and layout sizes live in [`src/styles/tokens.css`](src/styles/tokens.css) and reach components through Tailwind CSS v4 `@theme`. No hex values in components.

## Accessibility (WCAG 2.2 AA)

- Semantic landmarks, one `h1` per screen and a descriptive `<title>` per route; a skip link on desktop.
- Full keyboard support: roving focus in the agenda grid, slot grid, tabs and radio groups; `Esc` closes drawers, sheets and dialogs and returns focus to the trigger; focus is trapped in overlays; Salvia Pro has shortcuts (`/`, `N`, `T`, `D`, `W`, `P`, `←`/`→`, `?`).
- Live regions announce toasts, waiting-room changes and updates from the other app.
- Time slots read as full sentences ("Friday 11 December, 15:00, available").
- 44 px touch targets on mobile, visible focus everywhere, `prefers-reduced-motion` respected, and the patient app reflows at 200% text size.
- Checked with axe-core on every main route (zero serious or critical issues) and with keyboard-only walkthroughs of the practice flows. See [`docs/QA.md`](docs/QA.md).

## Tech stack

Vite · React 18 · TypeScript (strict) · Tailwind CSS v4 · React Router 7 · Zustand (with `persist`, as the mock database) · date-fns · lucide-react · Figtree (self-hosted) · Recharts (Insights only) · Vitest · ESLint + `jsx-a11y` · Prettier. No component library: the components in [`src/shared/ui`](src/shared/ui) are part of the work.

**How the two apps stay in sync.** The store persists to `localStorage`. Other tabs rehydrate on the `storage` event, and a `BroadcastChannel('salvia')` carries typed events (`appointment.created`, `document.shared`, `call.started`…) that trigger toasts and screen-reader announcements on the other side.

**Performance.** Each app loads as its own bundle on first visit, and Recharts only loads with the Insights page.

```
src/
  styles/        tokens.css, globals.css
  shared/        ui/ (component library) · data/ (types, seed, store, slots, sync) · hooks/ · lib/
  apps/pro/      Salvia Pro: layouts, pages, components, copy.ts
  apps/patient/  Salvia: layouts, pages, components, copy.ts
  hub/           demo hub and demo controls
  styleguide/    /styleguide
docs/            SDD, decisions, changelog, QA checklist
```

## Deploy

The build is a static single-page app. [`vercel.json`](vercel.json) rewrites every path to `index.html` (so deep links such as `/pro/agenda` work), caches hashed assets, and sends `X-Robots-Tag: noindex`; `index.html` carries `noindex` and the Open Graph tags.

1. Push the repository to GitHub.
2. In Vercel, **Add New → Project**, import the repository. Vercel detects Vite; the settings in `vercel.json` (build `npm run build`, output `dist`) apply.
3. **Deploy.** Every push to `main` then redeploys.

Or from the command line: `npx vercel` (preview) and `npx vercel --prod` (production).

## Credits

Concept, UX/UI design and specification: **Michelle Inaba**. Built with Claude Code.

Functional benchmark: Doctolib. All brand, visuals and data are original and fictional.

Figtree typeface by Erik Kennedy (SIL Open Font License). Icons by Lucide (ISC License).
