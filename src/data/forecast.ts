import { DISTRICTS, type District } from './city';
import { clamp, lerp } from '../lib/rng';
import { HOURS, DAYS, dayOf, hourOf } from '../lib/time';

/**
 * SIMULATED 7-day hourly forecast for Port Calder (Mon 6 – Sun 12 July 2026).
 * City-wide daily max/min air temperatures describe a heat wave that builds to a
 * Friday peak. District values add an urban-heat-island offset (stronger at night)
 * and an afternoon sea-breeze for coastal districts. Heat index uses the NWS
 * Rothfusz regression.
 */
export const CITY_MAX = [29, 31, 33, 34.5, 36, 33.5, 30] as const;
export const CITY_MIN = [20, 21, 22.5, 24.5, 26, 25, 21.5] as const;
const PREV_MAX = 28;
const NEXT_MIN = 20.5;

const maxOf = (d: number) => (d < 0 ? PREV_MAX : CITY_MAX[Math.min(d, DAYS - 1)]);
const minOf = (d: number) => (d >= DAYS ? NEXT_MIN : CITY_MIN[Math.max(d, 0)]);

/** City-wide air temperature at hour index h (can be outside 0..167). */
export function cityAir(h: number) {
  const d = Math.floor(h / 24);
  const hr = ((h % 24) + 24) % 24;
  if (hr >= 5 && hr <= 15) {
    const f = (1 - Math.cos((Math.PI * (hr - 5)) / 10)) / 2;
    return lerp(minOf(d), maxOf(d), f);
  }
  // cooling from 15:00 to 05:00 next day (14 h)
  const [from, to, t] = hr > 15 ? [maxOf(d), minOf(d + 1), hr - 15] : [maxOf(d - 1), minOf(d), hr + 9];
  const f = (1 + Math.cos((Math.PI * t) / 14)) / 2;
  return lerp(to, from, f);
}

/** Relative humidity (%): low in the afternoon, high before dawn; wetter at the coast. */
function humidity(hr: number, coastal: number) {
  const f = (1 + Math.cos((2 * Math.PI * (hr - 15)) / 24)) / 2; // 1 at 15:00
  return clamp(lerp(62, 30, f) + 8 * coastal, 15, 95);
}

/** NWS heat index (°C) from air temperature (°C) and RH (%). */
export function heatIndex(tc: number, rh: number) {
  const t = tc * 1.8 + 32;
  let hi = 0.5 * (t + 61 + (t - 68) * 1.2 + rh * 0.094);
  if ((hi + t) / 2 >= 80) {
    hi =
      -42.379 + 2.04901523 * t + 10.14333127 * rh - 0.22475541 * t * rh - 0.00683783 * t * t -
      0.05481717 * rh * rh + 0.00122874 * t * t * rh + 0.00085282 * t * rh * rh - 0.00000199 * t * t * rh * rh;
    if (rh < 13 && t >= 80 && t <= 112) hi -= ((13 - rh) / 4) * Math.sqrt((17 - Math.abs(t - 95)) / 17);
    else if (rh > 85 && t >= 80 && t <= 87) hi += ((rh - 85) / 10) * ((87 - t) / 5);
  }
  return (hi - 32) / 1.8;
}

export interface DistrictForecast {
  air: Float32Array;
  hi: Float32Array;
}

function districtForecast(d: District): DistrictForecast {
  const air = new Float32Array(HOURS);
  const hi = new Float32Array(HOURS);
  const coastal = clamp(1 - d.coastDist / 260, 0, 1);
  for (let h = 0; h < HOURS; h++) {
    const hr = hourOf(h);
    const nightW = (1 + Math.cos((2 * Math.PI * (hr - 3)) / 24)) / 2; // 1 at 03:00
    const breeze = hr >= 12 && hr <= 19 ? -1.3 * coastal * Math.sin((Math.PI * (hr - 12)) / 7) : 0;
    const t = cityAir(h) + lerp(d.uhiDay, d.uhiNight, nightW) + breeze;
    air[h] = t;
    hi[h] = Math.max(t, heatIndex(t, humidity(hr, coastal)));
  }
  return { air, hi };
}

export const FORECAST: Record<string, DistrictForecast> = Object.fromEntries(DISTRICTS.map((d) => [d.id, districtForecast(d)]));

/** Threshold where heat starts to be dangerous for vulnerable people (°C heat index). */
export const DANGER_HI = 32;
/** Overnight minimum heat index at or above which the night gives no relief. */
export const NO_RELIEF_HI = 28;

export function dayMaxHI(id: string, day: number) {
  const hi = FORECAST[id].hi;
  let m = -Infinity;
  for (let h = day * 24; h < day * 24 + 24; h++) m = Math.max(m, hi[h]);
  return m;
}

/** Lowest heat index during the night that follows `day` (22:00 → 06:00). */
export function nightMinHI(id: string, day: number) {
  const hi = FORECAST[id].hi;
  let m = Infinity;
  const end = Math.min(HOURS, day * 24 + 30);
  for (let h = day * 24 + 22; h < end; h++) m = Math.min(m, hi[h]);
  return m === Infinity ? hi[HOURS - 1] : m;
}

export type RiskLevel = 0 | 1 | 2 | 3 | 4;
export const RISK_LABEL = ['Low', 'Elevated', 'Moderate', 'High', 'Extreme'] as const;
export const RISK_DESCRIPTION = [
  'Little or no danger from the heat.',
  'Dangerous only for people who are very sensitive to heat and have no way to cool down.',
  'Dangerous for older people, young children and anyone with health conditions who cannot cool down.',
  'Dangerous for anyone without a cool place or enough water.',
  'Rare, long-lasting heat with hot nights. Dangerous for everyone without a cool place.',
] as const;

/** Daily HeatRisk-style level (modelled on the NWS 0–4 scale; thresholds are Isotherm's own). */
export function riskLevel(id: string, day: number): RiskLevel {
  const max = dayMaxHI(id, day);
  let lvl = max < 33 ? 0 : max < 36 ? 1 : max < 39 ? 2 : max < 42 ? 3 : 4;
  if (nightMinHI(id, day) >= NO_RELIEF_HI && lvl >= 1) lvl += 1;
  return clamp(lvl, 0, 4) as RiskLevel;
}

export function cityRisk(day: number): RiskLevel {
  return Math.max(...DISTRICTS.map((d) => riskLevel(d.id, day))) as RiskLevel;
}

export function cityMaxHI(h: number) {
  let m = -Infinity;
  for (const d of DISTRICTS) m = Math.max(m, FORECAST[d.id].hi[h]);
  return m;
}

export function cityPeakHour(day: number) {
  let best = day * 24, val = -Infinity;
  for (let h = day * 24; h < day * 24 + 24; h++) {
    const v = cityMaxHI(h);
    if (v > val) { val = v; best = h; }
  }
  return best;
}

export const districtsWithoutRelief = (day: number) => DISTRICTS.filter((d) => nightMinHI(d.id, day) >= NO_RELIEF_HI);

export { dayOf };
