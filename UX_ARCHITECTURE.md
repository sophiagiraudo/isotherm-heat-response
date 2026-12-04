# UX Architecture — Isotherm

> **Update after critique round 1 (QA_REPORT.md):** sections are labelled in plain language in the UI — 01 Today, 02 Map, 03 Plan, 04 Centres, 05 Decisions — and the product is available in English and Spanish. "Exposure gap (person-hours)" is presented as *unprotected hours*, and the headline metric became *people with nowhere cool to go at the worst moment*.

> **Status of evidence.** Personas, pains and journeys below are **design hypotheses** derived from desk research (public-health literature on cooling centres, NWS HeatRisk definitions, municipal heat-plan structure). No interviews or usability tests were conducted. All product data is **simulated** for a fictional city, Port Calder.

## 1. Personas (hypothetical)

### Maya Okafor — Heat Response Coordinator, Office of Emergency Management
- Owns the city heat plan from May to September. Activates cooling sites, coordinates libraries, parks, transit and outreach.
- **Jobs to be done**
  - *When a heat event appears in the 7-day forecast, I want to know which neighbourhoods and nights will be dangerous, so I can activate the right level of response early.*
  - *When I change sites or hours, I want to see who is still unprotected, so I can justify the spend and close gaps.*
  - *When I brief leadership at 8 am, I want a one-page summary I can trust.*
- **Pains:** forecast is citywide, but risk is hyper-local; capacity lives in spreadsheets; decisions are justified with intuition; overnight heat is overlooked because sites close at 8 pm.

### Luis Ferreira — Outreach Supervisor, Department of Public Health
- Dispatches six outreach teams (water, wellness checks, transport to cooling sites).
- **JTBD:** *When teams are limited, I want to send them where vulnerable people are farthest from a cooling site, so every visit counts.*
- **Pains:** assignments are made by habit, not by measured gaps.

### Dana Whitcombe — Branch Manager, Port Calder Public Library (secondary)
- Runs a site that doubles as a cooling centre.
- **JTBD:** *When the city asks me to extend hours, I want to know exactly which days and why, and report occupancy so they don't over-send people.*

## 2. Core concepts (shared vocabulary)
| Term | Definition in Isotherm |
|---|---|
| **Heat index (HI)** | Apparent temperature from air temp + humidity (simulated hourly per district). |
| **Overnight relief** | Lowest HI between 22:00 and 06:00. Failure = night min ≥ 26 °C. |
| **HeatRisk level 0–4** | Daily category per district, modelled on the NWS scale (None, Minor, Moderate, Major, Extreme), using max HI and overnight relief. |
| **Vulnerable residents** | Simulated count per district: 65+ living alone, no home AC, outdoor workers, unhoused. |
| **Coverage** | Share of vulnerable demand that can reach an *open* cooling site (distance-decayed, capacity-limited) or is reached by an outreach team. |
| **Exposure gap** | Σ over danger hours (HI ≥ 32 °C) of vulnerable residents *not* covered. Unit: **person-hours**. The north-star planning metric. |
| **Scenario** | A set of response actions (open/close site, change hours, deploy outreach) evaluated against the forecast. |
| **Activation** | A scenario committed as the operating plan, recorded in the log. |

## 3. Information architecture

```
Isotherm
├── 01 Briefing        – what matters today and this week (read)
├── 02 Atlas           – where & when heat hits (explore)
│     └── District inspector (panel)
├── 03 Planner ★       – simulate and compare responses (decide)   ← signature
│     ├── Scenario list
│     ├── Actions: sites (open / hours), outreach (assign)
│     └── Activate → Log
├── 04 Sites           – registry of cooling sites (manage)
│     └── Site detail (drawer): status, hours, capacity, occupancy
├── 05 Log             – activations and plan history (record / export)
└── System             – design-system showcase (internal)
Global: Time cursor (day × hour) · Command palette (Ctrl/⌘ K) · Data-is-simulated notice · Reset demo data
```

### Navigation decision — no sidebar
A newspaper-style **masthead** carries: product mark, numbered sections (01–05), the **global time cursor** (e.g. "Thu 9 Jul · 15:00") and the palette trigger. Rationale:
- Only five destinations; a sidebar would waste ~240 px of map width on a spatial product.
- The sections form a *sequence* — read → explore → decide → manage → record — which numbered horizontal sections express.
- Time is the most important global filter; it deserves the masthead, not a dropdown.
On ≤ 768 px the masthead collapses to mark + current section + a menu sheet, with the time cursor as a sticky bottom bar on map views.

## 4. Journeys (all three implemented end-to-end)

### J1 — Morning triage (Maya)
1. Opens **Briefing**. Headline is generated from data: e.g. *"Heat peaks Thursday; 7 districts get no overnight relief."*
2. 7-day strip shows HeatRisk per day; she selects Thursday → global time cursor moves to Thursday's peak hour.
3. "Districts to watch" list ranks by exposure gap; she opens **Harbourside** → navigates to **Atlas** with the district selected and the time cursor set.
4. Atlas inspector shows hourly HI curve, overnight relief, vulnerable residents, nearest open sites and their hours.
5. CTA *"Plan for this gap"* → opens **Planner** with a new scenario focused on that district.
**Success:** she knows *where, when, who* in < 1 minute.

### J2 — Plan and activate a response (Maya + Luis) ★
1. In **Planner**, the baseline (current registry) shows the exposure gap ribbon across 168 hours and the gap total.
2. She adds actions: extends Harbourside Library to 23:00 on Wed–Fri, opens a standby pop-up at Calder Terminal, assigns Outreach Team 3 to Harbourside Thu.
3. Each action instantly recomputes the gap; the ribbon shows *baseline (ghost) vs scenario (solid)*; delta is announced to screen readers.
4. She duplicates the scenario as an alternative, compares two scenarios side-by-side (gap, sites used, staff-hours).
5. Activates the better scenario → confirmation dialog summarises changes → recorded in **Log**; registry statuses update; Briefing now reflects the active plan.
**Success:** a quantified, comparable decision is recorded.

### J3 — Keep the site registry true (Dana / Maya)
1. In **Sites**, filters by *Status: At capacity* and *Type: Library*; sorts by occupancy.
2. Opens a site → updates status (e.g. *Closed — power outage*) or hours.
3. The change propagates: Atlas map, Planner baseline and Briefing numbers recompute; a toast offers *Undo*.
4. Searching via ⌘K "Harbour…" finds districts and sites from anywhere.
**Success:** operations data is current and its consequences are visible.

### Secondary flows
- Export active plan (JSON download + print-friendly view) from Log.
- Reset demo data (with confirm) from palette / footer.
- Reduced-motion and theme preference (light "paper" / dark "night shift") persisted.

## 5. States
| State | Where | Treatment |
|---|---|---|
| Loading | App boot (fonts + data generation) | Masthead skeleton; content fades in ≤ 200 ms (instant under reduced motion) |
| Empty | Planner with no actions | Explainer + three suggested actions computed from the largest gaps |
| Empty | Sites filter with no results | "No sites match" + clear-filters button |
| Empty | Log with no activations | Explains what an activation is + link to Planner |
| Error | Corrupt/old localStorage | Detected by schema version; non-blocking banner, data reset to seed, offer to dismiss |
| Error | Route not found | Editorial 404 with links to sections |
| Conflict | Activating while another plan is active | Dialog: replace current plan (previous archived to Log) |
| Validation | Hours editor | Close must be after open (or overnight explicitly); inline message |

## 6. Accessibility plan
- WCAG 2.2 AA contrast for text and UI; heat ramp never the only carrier of meaning (numbers + level labels + patterns for Extreme).
- Every map district is a focusable element with an accessible name (`"Harbourside, heat index 39 °C, Major risk"`) and arrow-key roving focus; a **table equivalent** of the map is one keystroke away.
- Time scrubber is a native-semantics slider (`role="slider"`, aria-valuetext "Thursday 15:00, heat index citywide max 41 °C"), with ←/→ hour, Shift ←/→ day, Home/End.
- Live region announces scenario deltas.
- Visible focus ring token, skip link, landmarks, logical heading order.
- `prefers-reduced-motion`: no ribbon morphing, no playback auto-advance; state changes are instant cross-fades ≤ 1 frame.
- Layout works to 390 px; no horizontal scroll except intentionally scrollable data tables.

## 7. Metric discipline (every number must earn its place)
| Metric | Decision it supports |
|---|---|
| Exposure gap (person-hours) | Is the plan good enough? Which scenario is better? |
| Peak-hour uncovered residents | Where to put outreach at the worst hour |
| Nights without relief (per district) | Whether to extend hours overnight |
| Site occupancy vs capacity | Whether to open overflow sites |
| Staff-hours added by a scenario | Cost of the plan (trade-off against gap) |
No vanity metrics (no "total page views", no unrelated trend sparklines).
