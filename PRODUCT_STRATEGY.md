# Product Strategy

## 1. Five concepts

### A. Isotherm — extreme-heat response operations (climate × geospatial × predictive)
- **Problem.** Heat is the deadliest weather hazard in many countries, yet municipal response is run from spreadsheets, PDFs and a forecast page. Public-health literature (e.g. CDC's report on the use of cooling centers) repeatedly points out that cooling centers are under-used and often sited or scheduled without regard to *who* is exposed and *when* (overnight lows matter most). Forecast tools such as NWS HeatRisk describe the hazard but not the city's response capacity.
- **Audience.** City / county emergency-management and public-health heat coordinators; outreach supervisors; facility managers of libraries & community centres used as cooling sites.
- **Value proposition.** One operational surface that joins *hazard* (forecast heat, overnight relief), *exposure* (residents 65+, no AC, outdoor workers, unhoused) and *capacity* (cooling sites, hours, transit, outreach teams) — and lets planners simulate a response before activating it.
- **Key features.** Daily heat briefing; district map with 7-day × hourly time scrubber; coverage simulator (open pop-up sites, extend hours, deploy outreach); cooling-site registry; activation log & exportable plan; command palette.
- **UX depth.** High: spatial + temporal + scenario comparison + operational workflows.
- **Visual opportunity.** Custom abstract city map, heat ramps, isotherm contour lines, editorial briefing. Strong, non-generic identity.
- **Feasibility.** Good — deterministic simulated city, SVG/D3, no basemap licensing.

### B. Tripwire — attack-path rehearsal for mid-size security teams (cybersecurity)
- **Problem.** Graph-based attack-path tools exist (Wiz, BloodHound) but are dense and expert-only; small teams can't tell which single fix removes most paths.
- **Features.** Entity graph, "cut-set" simulator showing which remediation breaks the most paths, blast-radius timeline.
- **Visual.** Node-link graph — powerful but a common portfolio trope; risk of looking like every "cyber neon" dashboard.
- **Feasibility.** Medium (graph layout, performance).

### C. Provenance — rights & licence clearance for creative operations
- **Problem.** Agencies lose time and money on unlicensed fonts, stock and music in deliverables.
- **Features.** Asset lineage graph, licence expiry timeline, territory matrix, clearance workflow.
- **Visual.** Editorial, but mostly tables; signature viz is weaker.
- **Feasibility.** High.

### D. Driftline — evaluation drift monitor for production LLM features (AI)
- **Problem.** Teams ship prompts/models without seeing regressions across slices.
- **Features.** Eval matrix, slice explorer, regression diff, release gate.
- **Visual.** Heatmaps & diffs; overlaps with many dev-tool dashboards.
- **Feasibility.** High, but market crowded with near-identical products.

### E. Runway Room — treasury scenario simulator for startups (fintech)
- **Problem.** Founders model cash runway in spreadsheets; scenario comparison is painful.
- **Features.** Cash-flow river chart, hiring/revenue levers, bank-risk diversification.
- **Visual.** Strong chart opportunity; but fintech dashboards are the most saturated portfolio genre.
- **Feasibility.** High.

## 2. Scoring (1–5, design-team judgement — not market validation)

| Criterion | A Isotherm | B Tripwire | C Provenance | D Driftline | E Runway Room |
|---|---|---|---|---|---|
| Originality | 5 | 3 | 4 | 2 | 2 |
| Utility (real, consequential problem) | 5 | 4 | 3 | 4 | 3 |
| Visual impact | 5 | 4 | 3 | 3 | 4 |
| UX complexity (depth to show) | 5 | 5 | 3 | 4 | 3 |
| Feasibility (static, no backend) | 4 | 3 | 5 | 5 | 5 |
| Portfolio differentiation | 5 | 3 | 4 | 2 | 2 |
| **Total / 30** | **29** | **22** | **22** | **20** | **19** |

## 3. Decision: Isotherm
Isotherm is not the easiest concept — it requires a spatial view, a time model, a coverage algorithm and multiple operational workflows — but it is the strongest:
- It solves a life-safety problem where better *decisions* (not just better charts) are the outcome.
- The benchmark exposed a concrete gap: hazard tools stop at "where is it hot"; Isotherm connects hazard → exposure → capacity → action.
- It invites a distinctive visual identity (paper, ink and heat; isotherm contours) far from the dark-neon climate-dashboard cliché.
- It demonstrates the full range hiring managers look for: research framing, information design, interaction design, data viz, systems thinking and engineering.

## 4. Name & narrative
**Isotherm** — a line on a map connecting points of equal temperature. The product draws the lines that matter for a city: where heat, vulnerability and help meet.

> *"Heat doesn't hit a city evenly. Neither should the response."*

Tagline: **Heat response, drawn to scale.**

## 5. Scope (v1, static web app)
In scope:
- A fictional coastal city, **Port Calder** (≈ 1.1 M residents, 24 districts) — *all data simulated and labeled as such*.
- 7-day hourly forecast per district, deterministic.
- Five connected views: Briefing, Heat Atlas (map + time), Response Planner (signature simulator), Cooling Sites, Activation Log; plus a Design System showcase.
- Local persistence (scenarios, site edits, activations, preferences).
- Keyboard command palette, reduced-motion mode, responsive to 390 px.

Out of scope: real weather ingestion, authentication, multi-user sync, routing engines, SMS alerting.

## 6. Repository
Slug: `isotherm-heat-response` (private).
