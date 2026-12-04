# Case Study — Isotherm: heat response, drawn to scale

> **Evidence key.** 🔎 *Research* = observed in public sources during this project (see BENCHMARK.md). 💡 *Hypothesis* = design assumption, not validated with users. 🧪 *Simulated* = generated data for the fictional city of Port Calder. No interviews, usability tests or business results exist for this project.

## Overview
Isotherm is a concept web app that helps a city's heat-response team decide **which cooling centres to open, until when, and where to send outreach teams** during a heatwave — and see how many at-risk people are still left with nowhere cool to go. It is a working front-end prototype (React + TypeScript), available in English and Spanish.

## Problem
- 🔎 Cities open cooling centres (libraries, community halls, stations) and send outreach teams during heatwaves; public-health literature (e.g. the CDC report on the use of cooling centres) notes they are often under-used because they are far from people at risk or close too early.
- 🔎 Forecast tools such as NWS HeatRisk describe *how hot and where* (a 0–4 scale over a 7-day map) but not the city's *capacity to respond*.
- 💡 Coordinators therefore plan with a forecast page, spreadsheets and phone calls, and night-time exposure — the most dangerous for people without air conditioning — is under-planned.

## Product vision
Connect **hazard → people at risk → capacity → action** in one place, and let the team test a plan before committing to it.

## Benchmark findings (🔎)
19 references + 5 domain sources inspected (BENCHMARK.md). Key takeaways: premium tools own one colour gesture and keep the rest calm; climate dashboards cluster around dark-navy + neon widget walls with no reading order; hazard tools stop at "where is it hot". Opportunities: editorial reading order, a purpose-drawn map instead of a generic basemap, time as a first-class axis, and plain language.

## Hypothetical users (💡)
- **Heat-response coordinator** (emergency management) — owns the plan, briefs leadership every morning.
- **Outreach supervisor** — six teams, must send them where they help most.
- **Branch manager** of a library used as a cooling centre — needs to know which days to stay open late.
People at risk (older adults living alone, homes without AC, outdoor workers, people sleeping rough) benefit indirectly; they are *not* the users of this tool. A public "find a cool place" view was considered and deliberately left out of scope.

## UX strategy & architecture
Five connected views in a numbered masthead (no sidebar — only five destinations and the map needs the width):
**01 Today** (summary + decisions) → **02 Map** (where/when, district inspector) → **03 Plan** (signature simulator) → **04 Centres** (registry) → **05 Decisions** (record/export).
A global **time cursor** (168 hours) is shared by all views; **Ctrl/⌘ K** searches neighbourhoods, centres, plans and actions. Three journeys are implemented end-to-end (QA_REPORT.md).

## Design exploration
Three directions were rendered in the browser on the same content (`docs/explorations/`): **Almanac** (paper, ink, heat — chosen), **Night shift** (graphite + amber — kept as dark theme), **Civic signal** (loud signage — rejected for long reading). Reasoning in CREATIVE_DIRECTION.md.

## Key decisions
1. **Colour always means temperature**; teal is reserved for protection.
2. **Lead with people, not abstractions**: the headline metric is "people with nowhere cool to go at the worst moment"; "unprotected hours" is secondary and explained in a tooltip.
3. **Open on the hottest hour**, not on "now", so the first screen shows what matters.
4. **Compare to doing nothing**: every plan metric is shown against centres on their usual hours.
5. **Bilingual (EN/ES)** after feedback from the portfolio owner.

## Design system
Semantic tokens, three OFL typefaces (Newsreader, Schibsted Grotesk, IBM Plex Mono), heat/danger/coverage ramps tuned for light and dark, a small component set on Radix primitives, motion and accessibility rules — DESIGN_SYSTEM.md, live at `/system`.

## Signature feature — the Plan
A grid of **cooling centres × days**: each cell cycles *Closed → Usual hours → Until 23:00 → 24 h*, plus a row per outreach team with a neighbourhood picker ordered by need. Every change recomputes, in ~5 ms, the week of coverage for 24 neighbourhoods and shows: people without cooling at the worst moment, unprotected hours, and staff hours — all against "no plan" — plus an hour-by-hour chart (solid = this plan, dashed = no plan) and a map of who is still uncovered. Plans can be duplicated, renamed, compared and **activated**, which records them in Decisions with their numbers. Keyboard: arrows move, Enter cycles, 0–3 set a value; live region announces the new figures.

## Technical implementation
- React 19, TypeScript, Vite; Zustand with a defensive `localStorage` wrapper (corrupt data → reset + banner); React Router with GitHub Pages fallback.
- 🧪 Deterministic simulation: Voronoi city (d3-delaunay), hourly temperature/humidity with urban-heat-island and sea-breeze effects, NWS Rothfusz heat index, NWS-style danger levels, distance-decayed and capacity-limited coverage model (`src/model/coverage.ts`, documented in code).
- Isotherms are traced live from an inverse-distance-weighted field (d3-contour) for the selected hour.
- i18n with typed dictionaries (Spanish must match the English shape — enforced by a test).
- Tests: Vitest unit/component tests, Playwright journey and responsive scripts.

## Accessibility
Keyboard paths for map, time slider and plan grid; focus rings; skip link; live regions; text alternatives (map → table); reduced-motion support; danger level 4 has a pattern, not only colour. Not yet done: axe audit, screen-reader session (see QA_REPORT.md).

## Challenges
- Making an epidemiology-flavoured model **explainable**: every assumption is a named constant with a comment, and the UI explains the method in one paragraph.
- Calibrating simulated weather so the week tells a believable story (a Friday peak with hot nights) without exaggeration.
- Turning dense data into language a non-specialist understands — the biggest redesign came from that feedback.

## Outcome
A working, bilingual, responsive prototype with five views, three tested journeys and a documented design system. There are **no real-world outcomes or user metrics**; the numbers in the app are simulated.

## Future improvements
Real data sources (weather service, census, municipal centre lists); multi-user backend; live occupancy reported by centres; public "find a cool place" companion view; transit-time instead of straight-line reach; axe/screen-reader audits; route-level code splitting.

## Process and AI assistance
Research, design and implementation were produced with an AI coding assistant (Claude Code) working from a written brief, with browser automation for research and QA. Direction and review decisions by the portfolio owner during the project included: rejecting the first version as too technical and unclear, requiring a Spanish version, and keeping the scope to the staff-facing tool.

> **Owner's contribution — to complete:** _describe here your own decisions, critiques, edits and what you would do differently._
