import type { Site } from '../data/sites';
import { TEAMS } from '../data/sites';
import { DAYS } from '../lib/time';

/** How a site is scheduled on a given day. */
export type Preset = 'closed' | 'standard' | 'extended' | 'allday';
export const PRESETS: Preset[] = ['closed', 'standard', 'extended', 'allday'];
export const PRESET_LABEL: Record<Preset, string> = {
  closed: 'Closed',
  standard: 'Standard hours',
  extended: 'Extended to 23:00',
  allday: 'Open 24 h',
};
export const PRESET_SHORT: Record<Preset, string> = { closed: '—', standard: 'Std', extended: 'Late', allday: '24h' };
/** Hour at which an "extended" day closes. */
export const EXTENDED_CLOSE = 23;

export interface Scenario {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  /** siteId → preset per day (length 7). Sites not listed follow the baseline. */
  schedule: Record<string, Preset[]>;
  /** teamId → districtId per day (null = unassigned). */
  outreach: Record<string, (string | null)[]>;
}

/** Window [open, close) for a preset, or null when closed. */
export function windowFor(site: Pick<Site, 'open' | 'close'>, preset: Preset): [number, number] | null {
  switch (preset) {
    case 'closed':
      return null;
    case 'standard':
      return [site.open, site.close];
    case 'extended':
      return [site.open, Math.max(site.close, EXTENDED_CLOSE)];
    case 'allday':
      return [0, 24];
  }
}

export const baselinePreset = (site: Site): Preset => (site.status === 'open' ? 'standard' : 'closed');

/** The baseline is "what the registry does with no plan": open sites on standard hours, nothing else. */
export function baselineSchedule(sites: Site[]): Record<string, Preset[]> {
  return Object.fromEntries(sites.map((s) => [s.id, Array(DAYS).fill(baselinePreset(s))]));
}

export function emptyOutreach(): Record<string, (string | null)[]> {
  return Object.fromEntries(TEAMS.map((t) => [t.id, Array(DAYS).fill(null)]));
}

/** Resolves the preset actually in force; unavailable sites are always closed. */
export function effectivePreset(site: Site, scenario: Scenario | null, day: number): Preset {
  if (site.status === 'unavailable') return 'closed';
  const p = scenario?.schedule[site.id]?.[day];
  return p ?? baselinePreset(site);
}

export function newScenario(sites: Site[], name: string, id: string, now: number): Scenario {
  return { id, name, createdAt: now, updatedAt: now, schedule: baselineSchedule(sites), outreach: emptyOutreach() };
}

export interface Change {
  kind: 'site' | 'team';
  id: string;
  day: number;
  from: string;
  to: string;
}

/** Lists the differences between a scenario and the registry baseline. */
export function diffFromBaseline(sites: Site[], sc: Scenario): Change[] {
  const out: Change[] = [];
  for (const s of sites) {
    for (let d = 0; d < DAYS; d++) {
      const p = sc.schedule[s.id]?.[d] ?? baselinePreset(s);
      const b = baselinePreset(s);
      if (p !== b && s.status !== 'unavailable') out.push({ kind: 'site', id: s.id, day: d, from: b, to: p });
    }
  }
  for (const t of TEAMS) {
    (sc.outreach[t.id] ?? []).forEach((districtId, d) => {
      if (districtId) out.push({ kind: 'team', id: t.id, day: d, from: '', to: districtId });
    });
  }
  return out;
}
