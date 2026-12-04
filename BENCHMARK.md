# Benchmark & Reference Research

**Date:** 2026-12-04
**Method:** Live browser sessions (Claude in Chrome) on public marketing/home pages, with screenshots at 1568 px viewport and a DOM probe that read computed font families, sizes, weights, body background and top-level navigation. No logged-in product sessions were used — observations about in-product UX come from the product screenshots each company publishes on its own homepage, and are labeled as such.

> Honesty note: this is a desk benchmark, not user research. Nothing here comes from interviews or analytics.

## 1. Access log

| # | Reference | URL | Access | What was actually inspected |
|---|-----------|-----|--------|-----------------------------|
| 1 | Linear | https://linear.app | ✅ | Home page, hero product shot, DOM type probe |
| 2 | Stripe | https://stripe.com | ✅ (localized to Spanish by geo) | Home hero, type probe |
| 3 | Vercel | https://vercel.com | ✅ | Home hero, type probe |
| 4 | Raycast | https://www.raycast.com | ✅ | Home hero, type probe |
| 5 | Ramp | https://ramp.com | ✅ | Home hero, product collage, type probe |
| 6 | Mercury | https://mercury.com | ✅ | Home hero, type probe |
| 7 | Attio | https://attio.com | ✅ | Home hero + in-app screenshot, type probe |
| 8 | Datadog | https://www.datadoghq.com | ✅ | Home hero dashboard illustration |
| 9 | Superhuman | https://superhuman.com | ✅ | Home hero, type probe |
| 10 | Framer | https://www.framer.com | ✅ | Home hero |
| 11 | Figma | https://www.figma.com | ✅ (blank on first load, rendered on retry) | Home hero |
| 12 | Notion | https://www.notion.com | ✅ | Home hero |
| 13 | Arc | https://arc.net | ✅ | Page now announces Arc's shutdown (Dec 2026) |
| 14 | Godly | https://godly.website | ⚠️ redirected to recent.design | Gallery grid |
| 15 | Awwwards | https://www.awwwards.com/websites/ | ✅ | Winning-sites gallery |
| 16 | Mobbin | https://mobbin.com | ✅ (logged-out) | Home only; screen library requires login |
| 17 | Layers | https://layers.to | ✅ | Feed |
| 18 | Behance | https://www.behance.net/search/projects/geospatial%20dashboard | ✅ | Search results for "geospatial dashboard" |
| 19 | Dribbble | https://dribbble.com/search/climate-dashboard | ❌ bot-check wall | Not inspected (CAPTCHA not bypassed by policy) |

**Domain competitors (after choosing extreme-heat response):**

| # | Reference | URL | Access | What was inspected |
|---|-----------|-----|--------|--------------------|
| 20 | NWS HeatRisk | https://www.wpc.ncep.noaa.gov/heatrisk/ | ✅ | Map UI, 7-day tabs, category legend & definitions |
| 21 | Heat.gov (NIHHIS) | https://heat.gov | ✅ (blank on first load) | Home, news, urban heat-island map graphic |
| 22 | First Street | https://firststreet.org | ⚠️ terms modal gate | Hero only; did not accept terms |
| 23 | Esri climate industry page | https://www.esri.com/en-us/industries/climate/overview | ❌ 404 | Not inspected |
| 24 | CDC Heat & Health Tracker | https://ephtracking.cdc.gov/Applications/HeatTracker/ | ❌ did not load | Not inspected |
| — | CDC "Use of Cooling Centers" report, Eos research spotlight | via web search | Search snippets only | Used for problem framing only |

## 2. Observations

### Typography (from DOM probe)
| Product | Display face | Hero size / weight | Note |
|---|---|---|---|
| Linear | Inter Variable | 64 px / 510 | Uses non-standard weight 510 for a "between regular and medium" voice |
| Stripe | Söhne (sohne-var) | 44–56 px / **300** | Light display weight; long, sentence-length headline |
| Vercel | Geist Sans | 64 px / 400 | Own open-licensed family |
| Raycast | Inter | 64 px / 600 | |
| Ramp | Lausanne | 64 px / 400 | Commercial grotesk, flat white page with dotted grid texture |
| Mercury | Arcadia Display | 62 px / 480 | Custom face, photographic hero |
| Attio | Inter Display | 67 px / 600 | |
| Superhuman | Super Sans VF | 64 px | Proprietary variable face |

**Pattern:** every premium product either commissions/licenses a distinctive grotesk (Söhne, Lausanne, Arcadia, Super Sans, Geist) or uses Inter with non-default weights. Inter alone no longer signals anything. Headlines cluster at 62–67 px; Stripe deliberately goes lighter and smaller.

### Color & surface
- **Near-black dark mode** dominates developer tools: Linear `rgb(8,9,10)`, Raycast `rgb(7,8,10)`, Vercel pure `#000`. Accent color is rationed (Raycast red streaks, Vercel only white).
- **Fintech splits:** Ramp uses white + an acid chartreuse CTA; Mercury uses a photographic landscape; Stripe keeps its signature gradient ribbon. Each owns *one* memorable color gesture.
- Attio and Notion: off-white, monochrome UI shots; color appears only in data.

### Information architecture & navigation (from published product shots)
- Linear, Attio: left sidebar (workspace → views) + main canvas + right detail/agent panel. Three-pane is the default B2B pattern.
- Datadog: dense tile grid of heterogeneous charts (hexbin map, big numbers in saturated red/orange fills, area charts). Powerful but visually noisy; color carries severity *and* decoration, diluting meaning.
- Raycast: command-palette-first; navigation via keyboard rather than chrome.

### Data visualization
- Datadog's hero shows the "wall of widgets" failure mode: every chart equal weight, no reading order.
- **NWS HeatRisk** (the most relevant competitor) uses a 5-step categorical ramp — green, yellow, orange, red, magenta — on a standard web map, with **7 day-tabs** above it. It answers "how bad, where, when" for forecasters, but: the map is a national basemap with administrative clutter; population by category showed "N/A" at the time of inspection; there is no notion of *response capacity* (shelters, outreach) — it describes hazard, not what to do.
- Heat.gov shows an urban heat-island temperature model as a yellow→red raster of a city — powerful, but a static image in a news post.

### Galleries (Godly/recent.design, Awwwards, Layers, Behance)
- Current visual trends: dark, cinematic 3D renders; oversized editorial serif headlines (Awwwards "CASA MOMO", "WHERE OPPORTUNITY TAKES ROOT"); bento grids.
- Behance "geospatial dashboard" results are dominated by dark-navy dashboards with neon accents and choropleth UK/US maps — highly interchangeable with each other.

## 3. Recurring patterns
1. Sidebar + canvas + inspector is near-universal in B2B tools.
2. Dark near-black is the default "premium" signal for tools; light off-white for fintech/CRM.
3. One owned color gesture per brand; everything else monochrome.
4. Command palette (⌘K) as a power-user spine (Linear, Raycast, Superhuman).
5. Product screenshots on homepages show *calm* interfaces — the noise is reserved for marketing.

## 4. Weaknesses observed
- Climate/geospatial dashboards (Behance results, Datadog-style) default to dark navy + neon, equal-weight widget grids, no reading order.
- Hazard tools (HeatRisk, heat-island maps) stop at "where is it hot" and do not connect hazard to **response capacity** or **who is exposed**.
- Map UIs use generic basemaps where most ink is irrelevant (roads, labels of other states).
- Category ramps that end in magenta/purple conflict with the cultural reading of "hottest = red/dark".

## 5. Opportunities for this project
1. **Connect hazard → exposure → capacity → action** in one surface. That is the gap between HeatRisk and a city's actual operations.
2. **Editorial reading order** instead of a widget wall: a briefing that reads top-to-bottom like a newspaper front page, then drills into instruments.
3. **Custom, purpose-drawn map** (abstract district geometry) instead of a commercial basemap — less ink, no licensing, and a visual signature.
4. **Light, paper-like operational surface** — differentiates from dark-neon climate dashboards and suits daytime operations rooms with projectors.
5. **Time as a first-class axis** (HeatRisk's 7 tabs → a continuous scrubber across 7 days × 24 hours) because heat danger is driven by *overnight* lows and duration, not only peaks.
6. Keyboard-first command palette for an operations audience.
