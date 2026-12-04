import { DISTRICTS } from '../data/city';
import { FORECAST } from '../data/forecast';
import { OUTREACH_END, OUTREACH_START, OUTREACH_STAFF, TEAMS, reachRadius, type Site } from '../data/sites';
import { HOURS, DAYS, isNight } from '../lib/time';
import { clamp } from '../lib/rng';
import { effectivePreset, windowFor, type Scenario } from './scenario';

/**
 * Coverage model (an explicit, explainable simplification — not an epidemiological model):
 *
 *  demand(d,h)  = vulnerable(d) × useRate(HI(d,h)) × nightFactor
 *  reach(s,d)   = exp(−(dist / radius(s))²)            distance-decayed access to site s
 *  each open site serves at most `capacity` people at a time; requests above capacity are shed
 *  outreach teams cover up to `reachPerHour` of what is still uncovered, 09:00–21:00
 *  gap(d,h)     = demand − covered                       → summed into person-hours
 */
const ND = DISTRICTS.length;
const NIGHT_FACTOR = 0.8;
const PEAK_USE = 0.04;

export function useRate(hi: number) {
  const x = clamp((hi - 31) / 10, 0, 1);
  return PEAK_USE * Math.pow(x, 1.2);
}

/** Demand matrix [district × hour], computed once — it depends only on the forecast. */
export const DEMAND: Float32Array = (() => {
  const m = new Float32Array(ND * HOURS);
  DISTRICTS.forEach((d, i) => {
    const hi = FORECAST[d.id].hi;
    for (let h = 0; h < HOURS; h++) m[i * HOURS + h] = d.vulnerable * useRate(hi[h]) * (isNight(h % 24) ? NIGHT_FACTOR : 1);
  });
  return m;
})();

const weightCache = new Map<string, Float32Array>();
function weights(site: Site) {
  const key = `${site.id}:${site.x}:${site.y}:${site.type}`;
  let w = weightCache.get(key);
  if (!w) {
    w = new Float32Array(ND);
    const r = reachRadius(site);
    DISTRICTS.forEach((d, i) => {
      const dist = Math.hypot(d.x - site.x, d.y - site.y);
      w![i] = dist > r * 2.6 ? 0 : Math.exp(-((dist / r) ** 2));
    });
    weightCache.set(key, w);
  }
  return w;
}

export interface CoverageResult {
  /** Uncovered demand per district-hour [district × hour]. */
  gap: Float32Array;
  /** People served per site-hour [site × hour]. */
  load: Float32Array;
  /** Whether a site is open per site-hour. */
  open: Uint8Array;
  gapByHour: Float32Array;
  demandByHour: Float32Array;
  totalGap: number;
  totalDemand: number;
  staffHours: number;
  siteHours: number;
  outreachDays: number;
  sites: Site[];
}

export function siteOpenAt(site: Site, scenario: Scenario | null, h: number) {
  const day = Math.floor(h / 24), hr = h % 24;
  const win = windowFor(site, effectivePreset(site, scenario, day));
  return !!win && hr >= win[0] && hr < win[1];
}

export function computeCoverage(sites: Site[], scenario: Scenario | null): CoverageResult {
  const NS = sites.length;
  const W = sites.map(weights);
  const cap = sites.map((s) => s.capacity);
  const open = new Uint8Array(NS * HOURS);
  let siteHours = 0, staffHours = 0;
  sites.forEach((s, j) => {
    for (let h = 0; h < HOURS; h++) {
      if (siteOpenAt(s, scenario, h)) {
        open[j * HOURS + h] = 1;
        siteHours++;
        staffHours += s.staff;
      }
    }
  });

  // outreach capacity per district-day
  const teamCap = new Float32Array(ND * DAYS);
  const idx = new Map(DISTRICTS.map((d, i) => [d.id, i]));
  let outreachDays = 0;
  if (scenario) {
    for (const t of TEAMS) {
      (scenario.outreach[t.id] ?? []).forEach((dist, day) => {
        const i = dist ? idx.get(dist) : undefined;
        if (i !== undefined) {
          teamCap[i * DAYS + day] += t.reachPerHour;
          outreachDays++;
        }
      });
    }
  }
  staffHours += outreachDays * (OUTREACH_END - OUTREACH_START) * OUTREACH_STAFF;

  const gap = new Float32Array(ND * HOURS);
  const load = new Float32Array(NS * HOURS);
  const gapByHour = new Float32Array(HOURS);
  const demandByHour = new Float32Array(HOURS);
  const Wsum = new Float32Array(ND);
  const requested = new Float32Array(NS);
  const factor = new Float32Array(NS);
  let totalGap = 0, totalDemand = 0;

  for (let h = 0; h < HOURS; h++) {
    Wsum.fill(0);
    requested.fill(0);
    for (let j = 0; j < NS; j++) {
      if (!open[j * HOURS + h]) continue;
      const w = W[j];
      for (let i = 0; i < ND; i++) Wsum[i] += w[i];
    }
    for (let j = 0; j < NS; j++) {
      if (!open[j * HOURS + h]) continue;
      const w = W[j];
      let req = 0;
      for (let i = 0; i < ND; i++) {
        if (!w[i] || !Wsum[i]) continue;
        req += DEMAND[i * HOURS + h] * Math.min(1, Wsum[i]) * (w[i] / Wsum[i]);
      }
      requested[j] = req;
      const served = Math.min(cap[j], req);
      factor[j] = req > 0 ? served / req : 0;
      load[j * HOURS + h] = served;
    }
    const day = Math.floor(h / 24), hr = h % 24;
    const outreachActive = hr >= OUTREACH_START && hr < OUTREACH_END;
    for (let i = 0; i < ND; i++) {
      const dem = DEMAND[i * HOURS + h];
      if (dem <= 0) continue;
      let covered = 0;
      if (Wsum[i] > 0) {
        const reach = Math.min(1, Wsum[i]);
        for (let j = 0; j < NS; j++) {
          if (!open[j * HOURS + h]) continue;
          const w = W[j][i];
          if (w) covered += dem * reach * (w / Wsum[i]) * factor[j];
        }
      }
      if (outreachActive) covered += Math.min(dem - covered, teamCap[i * DAYS + day]);
      const g = Math.max(0, dem - covered);
      gap[i * HOURS + h] = g;
      gapByHour[h] += g;
      demandByHour[h] += dem;
      totalGap += g;
      totalDemand += dem;
    }
  }
  return { gap, load, open, gapByHour, demandByHour, totalGap, totalDemand, staffHours, siteHours, outreachDays, sites };
}

/** Gap for one district over all hours, or a range. */
export function districtGap(r: CoverageResult, i: number, from = 0, to = HOURS) {
  let s = 0;
  for (let h = from; h < to; h++) s += r.gap[i * HOURS + h];
  return s;
}

export function districtDemand(i: number, from = 0, to = HOURS) {
  let s = 0;
  for (let h = from; h < to; h++) s += DEMAND[i * HOURS + h];
  return s;
}

/** Share of demand covered at hour h for district i (1 when there is no demand). */
export function coverageAt(r: CoverageResult, i: number, h: number) {
  const dem = DEMAND[i * HOURS + h];
  return dem > 0 ? 1 - r.gap[i * HOURS + h] / dem : 1;
}

export function districtIndex(id: string) {
  return DISTRICTS.findIndex((d) => d.id === id);
}
