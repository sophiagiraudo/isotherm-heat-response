# Isotherm — heat response, drawn to scale

**Isotherm helps a city's heat-response team protect people during a heatwave.** It shows where and when at-risk residents are left with nowhere cool to go, and lets the team test a plan — longer cooling-centre hours, standby sites, outreach teams — before acting.

Portfolio concept · React + TypeScript · English / Español · **all data is simulated for a fictional city, Port Calder.**

![Today view](portfolio/screens/01-today-en.jpg)

| Map | Plan (signature feature) |
|---|---|
| ![Map](portfolio/screens/02-map-en.jpg) | ![Plan](portfolio/screens/03-plan-en.jpg) |
| **Cooling centres** | **Dark theme** |
| ![Centres](portfolio/screens/04-centres-en.jpg) | ![Dark](portfolio/screens/08-map-dark.jpg) |

Spanish and mobile: [`06-today-es.jpg`](portfolio/screens/06-today-es.jpg), [`07-mobile-es.jpg`](portfolio/screens/07-mobile-es.jpg).

**Live demo:** https://sophiagiraudo.github.io/isotherm-heat-response/

## What you can do
1. **Today** — the week's outlook in one sentence, the key number (people with nowhere cool to go at the worst moment) and suggested decisions.
2. **Map** — a custom map of 24 neighbourhoods with live temperature lines (isotherms), four layers, a 168-hour time slider and a neighbourhood inspector.
3. **Plan** — change each centre's hours per day and assign outreach teams; every number updates instantly against "no plan"; activate the plan.
4. **Centres** — search, filter, sort and edit centres (status, hours, capacity) with undo.
5. **Decisions** — record of activations and edits, JSON export, print.

Ctrl/⌘ K opens search and commands. Settings: theme (light/dark), animation, language, reset demo.

## Run it
```bash
npm install
npm run dev          # http://localhost:5173
npm run lint         # oxlint
npm run typecheck    # tsc
npm test             # Vitest unit + component tests
npm run build        # production build to dist/ (also writes 404.html for Pages)
BASE_URL=http://localhost:5173 npm run test:e2e   # Playwright journeys (needs `npx playwright install chromium`)
node scripts/screens.mjs                          # screenshots at 1920/1440/1280/768/390 + overflow check
```
Requires Node 20+ (developed on Node 24).

## Architecture
```
src/
  data/        fictional city, simulated forecast, cooling centres and teams
  model/       coverage model, scenarios, map layers, briefing rules
  store/       Zustand state + localStorage persistence, derived coverage hooks
  i18n/        typed English and Spanish dictionaries
  components/  shell (masthead, command palette), map, time slider, UI primitives
  views/       Today, Map, Plan, Centres, Decisions, System, 404
  styles/      design tokens and base styles
```
How the numbers are made is explained in `src/model/coverage.ts` and the case study.

## Deployment (GitHub Pages)
Currently published from the `gh-pages` branch (built with `BASE_PATH=/isotherm-heat-response/ npm run build`; `404.html` gives deep links an SPA fallback, so direct links return HTTP 404 status but render the app). To redeploy, rebuild and push `dist/` to `gh-pages`.

A ready-made workflow is in `docs/deploy/pages.yml`. To enable it, copy it to `.github/workflows/pages.yml` and push (the CLI token used to create this repo had no `workflow` scope, so it was not added automatically). It builds and deploys **only when run manually** (Actions → "Deploy to GitHub Pages" → Run workflow). The Vite base path is set automatically to `/isotherm-heat-response/` on GitHub Actions. GitHub Pages for a **private** repository requires a paid plan; on a free account the repository must be made public first.

## Documentation
[PROJECT_PLAN](PROJECT_PLAN.md) · [BENCHMARK](BENCHMARK.md) · [PRODUCT_STRATEGY](PRODUCT_STRATEGY.md) · [UX_ARCHITECTURE](UX_ARCHITECTURE.md) · [CREATIVE_DIRECTION](CREATIVE_DIRECTION.md) · [DESIGN_SYSTEM](DESIGN_SYSTEM.md) · [QA_REPORT](QA_REPORT.md) · [CASE_STUDY](CASE_STUDY.md)

## Credits & licences
Fonts: Newsreader, Schibsted Grotesk, IBM Plex Mono (SIL Open Font License, via Fontsource). Icons: Lucide (ISC). Libraries: React, React Router, Zustand, Radix UI, cmdk, d3-delaunay/contour/scale/shape (MIT/ISC). No third-party images. Heat index formula: US National Weather Service (public domain). Port Calder and all its data are fictional.
