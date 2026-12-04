# Creative Direction

Three directions were built as **browser-rendered prototypes** of the same Briefing screen (same content, same simulated data, same layout skeleton) so that only the art direction varies. Source: `docs/explorations/build-explorations.mjs`; captures at 1440 px: `docs/explorations/*.png`.

| | A — Almanac | B — Night Shift | C — Civic Signal |
|---|---|---|---|
| Capture | ![A](docs/explorations/a-almanac.png) | ![B](docs/explorations/b-night-shift.png) | ![C](docs/explorations/c-civic-signal.png) |
| Idea | A city's heat desk as a morning newspaper: paper, ink and heat | An operations console for overnight duty | Public-safety signage: loud, unmissable |
| Type | Newsreader (display serif) · Schibsted Grotesk (UI; a grotesk born at a newspaper) · IBM Plex Mono (data) | JetBrains Mono everywhere + Space Grotesk headline | Archivo variable, condensed 62 % width at 800 weight |
| Color | Warm paper `#F6F2E9`, ink `#1A1915`, ochre → vermilion → oxblood heat ramp; teal for "cool/covered" | Graphite `#0E1012`, amber heat, mint accent | White, black, signal orange → red |
| Density | Medium; generous leading, hairline rules | High; boxed panels | Medium-low; huge type |
| Composition | Asymmetric lede (headline left, dek right), hairline grid, contour lines over map | Equal-weight bordered boxes | Heavy borders, full-bleed colour blocks |
| Data viz | Ramp reads as "temperature on paper"; isotherm lines legible in black | Amber on graphite glows; dashed contours | Saturated fills are loud but flatten hierarchy — every hot day screams |
| Motion fit | Calm, ink-like transitions | Terminal-style instant swaps | Hard cuts |

## Critique

**A — Almanac.** Most distinctive among the benchmark set (none of the 19 references uses a warm paper surface with a serif display face in an operational tool). The headline-as-sentence turns data into a decision prompt. Risks seen in the capture: (1) the map frame and sea read as a grey box — needs a real coastline and land clip; (2) contours are unlabeled; (3) ribbon has no baseline comparison. All three are fixable in implementation.

**B — Night Shift.** Excellent for a dim operations room and long sessions; amber-on-graphite is a strong data palette. But it lands close to the "dark-neon geospatial dashboard" cluster observed on Behance, and all-mono text tires quickly in long lists. **Kept as the dark theme** ("Night shift") — the palette logic (hot = brighter on dark) is reused.

**C — Civic Signal.** Highest urgency and great at 3 m from a projector. But saturated risk blocks make Mon–Sun all compete for attention; the condensed all-caps headline is hard to read in long strings and for dyslexic readers. Better suited to public-facing alerts than to an analyst's planning tool. **Borrowed:** numbered section labels and the hard selected-day outline.

## Decision: A — Almanac, with B as "Night shift" dark mode

- **Why:** the product's job is judgement under uncertainty, read every morning by a coordinator and shared with leadership. An editorial voice (headline → dek → evidence) matches that job, and paper + ink keeps the heat ramp as the *only* loud thing on screen, so colour = temperature, always.
- **Typography:** Newsreader for headlines and large numerals (optical sizes make 64 px headlines and 13 px captions both sing); Schibsted Grotesk for UI — chosen over Inter because it has newspaper heritage, tighter rhythm and more character in figures; IBM Plex Mono for timestamps, coordinates and tabular values. All OFL-licensed, self-hosted via Fontsource.
- **Colour:** semantic tokens; heat ramp 8 steps (ochre → oxblood) on paper, inverted brightness on dark. HeatRisk levels reuse the ramp but end in oxblood instead of NWS magenta — magenta on a warm palette reads as an error, and "darkest = worst" is the intuitive reading on paper. Teal is reserved for *coverage/cooling* — the only cool hue in the system — so "what we did about it" is visually distinct from "how hot it is".
- **Geometry:** hairline rules (1 px) and a 2 px ink rule for the masthead; 2 px radius; no card shadows; one popover shadow. Data is grouped by rules and whitespace, not by boxes.
- **Composition:** asymmetric 12-column grid; ledes span 7 columns, evidence 5; maps are allowed to bleed to the column edge.
- **Navigation:** masthead with numbered sections, not a sidebar (see UX_ARCHITECTURE.md §3).
- **Iconography:** Lucide (ISC licence) at 1.5 px stroke, used sparingly and always with a text label; custom map glyphs for site types.
- **Motion:** ink-like — opacity and short translate (≤ 6 px), 110–340 ms, `cubic-bezier(.2,.7,.2,1)`. Data transitions interpolate values, never bounce. Reduced motion: instant.

## Anti-patterns explicitly avoided
Purple-blue gradients · glassmorphism · stacked rounded cards · emoji icons · drop-shadow cards · default shadcn look · generic "Dashboard / Overview / Analytics" copy · badge clutter · decorative charts.
