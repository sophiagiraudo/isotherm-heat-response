# QA Report — Isotherm

Date: 2026-12-04. Everything below was actually run in this session; nothing is estimated.

## Automated checks
| Check | Command | Result |
|---|---|---|
| Lint | `npm run lint` (oxlint, warnings denied) | ✅ 0 warnings, 0 errors |
| Typecheck | `npm run typecheck` | ✅ |
| Unit / component tests | `npm test` (Vitest + Testing Library) | ✅ 9/9 — forecast bounds, heat index, coverage monotonicity, outreach effect, unavailable sites, EN/ES key parity, App render + language switch |
| Production build | `npm run build` | ✅ JS 504 kB (163 kB gzip), CSS 54 kB (11 kB gzip). Single main chunk; design system page is lazy-loaded |
| End-to-end journeys | `BASE_URL=http://localhost:5173 npm run test:e2e` (Playwright, Chromium) | ✅ see below, **0 console errors** |
| Responsive sweep | `node scripts/screens.mjs` at 1920, 1440, 1280, 768, 390 px, EN + ES, 5 views | ✅ no horizontal page overflow after fixes (round 3) |

## Journeys (Playwright, real app)
1. **Morning triage** — Today → select Thursday → first neighbourhood in "Neighbourhoods to watch" → Map opens with it selected (`/atlas?d=saltmarsh`) → "Plan for …" creates a plan.
2. **Plan and activate** — change Thu/Fri hours of a centre, assign an outreach team twice → worst-moment figure dropped 3,727 → 3,641 → Activate (confirmation dialog) → Decisions shows the entry and the active plan; it survives a reload (localStorage).
3. **Keep the registry true** — Centres → open Harbourside Library → set "Out of service" → saved; Undo from the toast restores "Open". Search "zzz" → empty state with "Clear filters".
4. Extra: Ctrl+K palette search "Kestrel" → map with Kestrel Flats; ES switch translates the Plan view; unknown URL → 404 in Spanish.

## Design critique rounds (acting as Design Director)

### Round 1 — "It looks AI-made and I don't understand what it does" (feedback from the portfolio owner)
Findings: jargon (`person-hours`, `exposure gap`, `baseline`, `HeatRisk`), uppercase monospace micro-labels everywhere, a technical dateline bar, and no sentence explaining the product.
Changes: onboarding panel (what it is, who it's for, 3 steps) on first visit with a "What is this?" link to reopen it; headline rewritten as plain prose; key figure changed to **"people with nowhere cool to go at the worst moment"** with unprotected hours as a secondary, explained metric; labels to sentence case UI font; dateline removed; danger levels renamed (Low … Extreme); **full Spanish translation with an EN/ES switch** (requested).
Evidence: `portfolio/qa/round1-before.jpg` → `portfolio/qa/round1-after.jpg`.

### Round 2 — First screen showed a calm Monday
Finding: the default time cursor was "now" (Mon 07:00), so the map was flat beige and the watch table full of zeros — the most important day was hidden.
Change: the app opens at the hottest hour of the week (Fri 15:00); "Now" remains one click away in the header.

### Round 3 — Mobile and robustness
Findings: Plan view overflowed by 407 px at 390 px (grid child not constrained); Spanish layer labels overflowed the Map controls; centre names scrolled out of view in the hours grid; lint flagged a ref read during render and two state updates inside effects.
Changes: `minmax(0, 1fr)` columns, scrollable segmented controls, sticky first column in the hours grid, derived state instead of effects. Re-ran the sweep: no overflow at any width in either language.

## Accessibility checks performed
- Keyboard: Tab order through header, map districts (arrow keys between neighbours), time slider (←/→, Shift), hours grid (arrows/Enter/0–3), dialogs (focus trapped, Esc).
- Every interactive element in the journeys was reached through accessible roles/names by Playwright (`getByRole`), which doubles as a check of accessible names.
- Reduced motion: in-app setting disables playback (button disabled with explanation).
- Dark theme visually checked at 1440 px (`portfolio/screens/08-map-dark.jpg`).

## Live deployment check
https://sophiagiraudo.github.io/isotherm-heat-response/ — `/`, `/atlas?d=harbourside`, `/planner`, `/sites` render their views in Playwright. Deep links are served through the `404.html` fallback, so the browser logs one 404 for the document request; no application errors.

## Not done / known limitations
- No automated contrast audit (axe) was run; contrast was chosen by token design, not measured tool-side.
- No screen-reader session (NVDA/VoiceOver) was performed.
- Only Chromium was tested.
- Some log detail text for centre edits is stored in English regardless of language.
- Main JS chunk is ~500 kB (Radix, cmdk, d3 modules, React); could be split per route.
