# Design System — Isotherm

Source of truth: `src/styles/tokens.css` (tokens), `src/styles/base.css` (primitives), `src/components/ui/*` (components). Live showcase: `/system` in the app.

## Principles
1. **Colour means temperature.** Warm ramps are only used for heat or danger. Teal (`--cool`) is reserved for *protection* (open centres, coverage, assigned teams).
2. **Plain language first.** Labels are sentence case and use everyday words ("people with nowhere cool to go", not "exposure gap"). Monospace is only for times and coordinates.
3. **Rules, not boxes.** Content is grouped with hairlines and whitespace; no card shadows.
4. **Every number answers a decision** (see UX_ARCHITECTURE.md §7).

## Tokens
| Group | Tokens | Notes |
|---|---|---|
| Surface | `--bg`, `--bg-raised`, `--bg-sunken`, `--bg-inverse` | Warm paper (light) / graphite (dark) |
| Text | `--fg`, `--fg-muted`, `--fg-subtle`, `--fg-faint` | `--fg-subtle` ≥ 4.5:1 on `--bg` |
| Lines | `--rule`, `--rule-strong` | 1 px hairline, 2 px section rule |
| Signal | `--accent` (vermilion), `--cool` (teal), `--positive`, `--caution`, `--focus` | |
| Heat ramp | `--heat-0…7` | Sequential; on paper hot = darker, on dark hot = brighter |
| Danger | `--risk-0…4` | Modelled on NWS HeatRisk; level 4 also gets a hatch pattern so it never relies on colour alone |
| Without cooling | `--gap-0…6` | Paper → ink: "left in the dark" |
| People at risk | `--vuln-0…6` | Cool, sequential |
| Type | `--font-display` Newsreader, `--font-ui` Schibsted Grotesk, `--font-data` IBM Plex Mono | All OFL, self-hosted via Fontsource |
| Scale | `--text-2xs…5xl` (11 → 68 px, fluid display) | |
| Space | `--s-1…s8` (2 → 96 px, 4 px base) | `--gutter` fluid 16–40 px |
| Shape | `--radius-1` 2 px, `--radius-2` 4 px | Near-square, editorial |
| Motion | `--dur-1` 110 ms, `--dur-2` 200 ms, `--dur-3` 340 ms, `--ease-out` | |

Themes: `data-theme="light|dark"` on `<html>`, resolved from the user's choice or the OS.

## Components
| Component | File | Variants / states |
|---|---|---|
| Button | `ui/ui.tsx` | primary, accent, secondary, ghost, danger · sm/md · hover, active, focus-visible, disabled |
| Segmented control | `ui/ui.tsx` | Native radio inputs (arrow keys built-in) · sm/md · scrolls horizontally on narrow screens |
| RiskTag | `ui/ui.tsx` | Levels 0–4 · compact (number + screen-reader label) |
| Stat | `ui/ui.tsx` | md/lg · delta tone good/bad/neutral |
| Bar, StatusDot, EmptyState, Kbd, Tooltip | `ui/ui.tsx` | |
| Modal, Sheet | `ui/Dialog.tsx` | Radix Dialog: focus trap, Esc, labelled; sheet becomes a bottom sheet < 640 px |
| Toast | `ui/Toast.tsx` | Polite live region, optional action (Undo), pauses on hover/focus |
| CityMap | `map/CityMap.tsx` | Layers: feels like, night, people at risk, without cooling, danger · isotherms · site symbols · keyboard roving between neighbouring districts |
| HourTrack | `time/HourTrack.tsx` | 168-hour chart that is also the time slider (`role="slider"`, ←/→, Shift, Home/End, PageUp/Down) |
| Loom | `views/Planner.tsx` | Centre × day grid, roving tabindex, Enter cycles, 0–3 sets |

## Data visualisation rules
- One encoding per chart; legends always show the ramp with values.
- Comparison = solid (this plan) vs dashed outline (no plan).
- Night is shown as a sunken band on every time chart, because night heat drives risk.
- The map has a table equivalent (Map → Table toggle).

## Motion
View enter: 340 ms fade + 6 px rise. Toasts/popovers: 200 ms. Map fills: 200 ms colour transition. Reduced motion (OS setting or in-app "Animation: Reduced") sets all durations to ~0 and disables the week playback, with a tooltip explaining why.

## Accessibility standards
WCAG 2.2 AA target: visible focus ring (`--focus` + halo), skip link, landmarks, one `h1` per view, `lang` attribute follows the language switch, live regions for plan deltas and toasts, every chart/map has an accessible name and a text alternative.
