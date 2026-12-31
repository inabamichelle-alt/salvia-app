# CLAUDE.md — Salvia (B2B2C healthcare prototype)

## What this project is
A portfolio prototype with two connected apps sharing one mock data layer:
- **Salvia Pro** (B2B, desktop) at `/pro/*` — practice management for practitioners and front desk.
- **Salvia** (B2C, mobile) at `/app/*` — patient booking app, shown inside a phone frame on wide screens.

The full specification is in **`docs/SDD.md`**. It is the single source of truth. Read the sections named in each task before coding.

## Working rules
1. **Plan first.** For every phase, propose a short plan (files to create/change, order, risks) and wait for my approval before writing code.
2. **Only do the current phase.** Do not start features from later phases. If you see something missing from an earlier phase, list it at the end instead of silently fixing large things.
3. **Design tokens only.** Never hardcode colors, font sizes, radii or shadows in components. Use the tokens in `src/styles/tokens.css` (SDD §4).
4. **Accessibility is not optional.** Follow SDD §5 for every component and screen: semantic HTML, labels, focus-visible, keyboard support, aria-live for dynamic updates, 44px touch targets on mobile.
5. **Reuse before creating.** Check `src/shared/ui` before building a new component. Shared logic lives in `src/shared/data` and `src/shared/lib`.
6. **No dead ends.** Every button and link must do something real in the prototype (navigate, change data, open a sheet/drawer, show a toast).
7. **Copy lives in `copy.ts`** per app. English, sentence case, calm tone (SDD §9.4).
8. **Quality gates before saying "done":** `npm run build` and `npm run lint` pass; check new screens in the browser preview at 390px (patient app) or 1440px (Pro); do a quick keyboard pass.
9. **Log decisions** in `docs/DECISIONS.md` when the SDD is ambiguous; log changes in `docs/CHANGELOG.md`; then commit with a clear message.
10. **No new dependencies** beyond SDD §10.1 without asking me first.

## Commands
- `npm run dev` — dev server
- `npm run build` — type-check and build
- `npm run lint` — ESLint (including jsx-a11y)
