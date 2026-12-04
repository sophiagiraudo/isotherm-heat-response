# Project Plan — Isotherm

Resume point for any future session. Update **Progress** and **Decisions** at every milestone.

## Phases & acceptance criteria
| # | Phase | Acceptance criteria | Status |
|---|---|---|---|
| 0 | Workspace & GitHub | Dedicated dir, brief copied, git on `main`, private repo created, initial push verified | 🟡 repo pending gh auth |
| 1 | Research | ≥15 references inspected, BENCHMARK.md with URLs, access log, patterns, opportunities | ✅ |
| 2 | Strategy | 5 concepts scored, choice justified, name + scope in PRODUCT_STRATEGY.md | ✅ |
| 3 | UX architecture | Personas, JTBD, IA, ≥3 journeys, states, a11y in UX_ARCHITECTURE.md | ✅ |
| 4 | Creative direction | 3 rendered directions compared, one chosen in CREATIVE_DIRECTION.md | ✅ |
| 5 | Design system | Tokens, type, grid, components, viz & motion rules; showcase route; DESIGN_SYSTEM.md | ✅ |
| 6 | Implementation | 5 views, signature simulator, persistence, palette, responsive, no dead controls | ✅ |
| 7 | QA & critique | lint/typecheck/test/build green, 5 widths captured, 3 critique rounds in QA_REPORT.md | ✅ |
| 8 | Case study & README | CASE_STUDY.md, README with screenshots, portfolio/ folder | ✅ |
| 9 | Deployment | Pages workflow prepared; publication only after user approval | ✅ repo made public and published 2026-12-04 at https://sophiagiraudo.github.io/isotherm-heat-response/ (gh-pages branch; verified with Playwright) |

## Decisions
- 2026-12-04 — Domain: extreme-heat response operations. Product: **Isotherm**. Fictional city "Port Calder", all data simulated.
- 2026-12-04 — Creative direction: A "Almanac" (paper/ink/heat), B "Night shift" kept as dark theme.
- 2026-12-04 — Stack: React 19 + TS 6 + Vite 8, Zustand (persist), d3-delaunay/contour/scale/shape, Radix Dialog/Tooltip/Popover, cmdk, Lucide, Fontsource (OFL). TypeScript 7.0.2 was rejected by the npm registry security policy (403), pinned to 6.0.x.
- 2026-12-04 — Repo-local git credential helper uses gh for github.com so pushes go as `sophiagiraudo` (global config has another account).
- 2026-12-04 — GitHub CLI was not installed; portable gh 2.106.1 installed to `~/.local/gh/bin` (no admin, no system changes).

- 2026-12-04 — Owner feedback: first version "looks AI-made / unclear" → plain-language redesign, onboarding, EN/ES switch. Owner asked to finish efficiently; public citizen view left out of scope.

## Blockers
- None. (gh authenticated as `sophiagiraudo` on 2026-12-04; repo https://github.com/sophiagiraudo/isotherm-heat-response, private.)

## Progress log
- 2026-12-04 — Research done (BENCHMARK.md), strategy done (PRODUCT_STRATEGY.md).
- 2026-12-04 — UX architecture + creative direction done; data model, forecast, coverage model and store written.
- 2026-12-04 — All five views, Plan simulator, i18n, tests, QA sweep, docs and screenshots done.
