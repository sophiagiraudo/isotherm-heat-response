import { DISTRICTS } from '../data/city';
import { cityMaxHI, cityPeakHour, cityRisk, dayMaxHI, districtsWithoutRelief, type RiskLevel } from '../data/forecast';
import { DAYS, HOURS } from '../lib/time';
import { TEAMS, type Site } from '../data/sites';
import { computeCoverage, type CoverageResult } from './coverage';
import { baselineSchedule, emptyOutreach, type Preset, type Scenario } from './scenario';

export interface DaySummary {
  day: number;
  risk: RiskLevel;
  maxHI: number;
  peakHour: number;
  noRelief: number;
  gap: number;
}

export function weekSummary(r: CoverageResult): DaySummary[] {
  return Array.from({ length: DAYS }, (_, day) => {
    const peakHour = cityPeakHour(day);
    let gap = 0;
    for (let h = day * 24; h < day * 24 + 24; h++) gap += r.gapByHour[h];
    return { day, risk: cityRisk(day), maxHI: cityMaxHI(peakHour), peakHour, noRelief: districtsWithoutRelief(day).length, gap };
  });
}

export function headline(week: DaySummary[]) {
  const peak = week.reduce((a, b) => (b.maxHI > a.maxHI ? b : a));
  const worstNights = week.reduce((a, b) => (b.noRelief > a.noRelief ? b : a));
  const firstNoRelief = week.find((d) => d.noRelief > 0);
  return {
    hotNights: worstNights.noRelief,
    peak,
    firstNoRelief: firstNoRelief?.day ?? null,
  };
}

export function hottestDistrict(day: number) {
  return DISTRICTS.reduce((a, b) => (dayMaxHI(b.id, day) > dayMaxHI(a.id, day) ? b : a));
}

/** Share of uncovered person-hours that fall between 21:00 and 07:00. */
export function nightShare(r: CoverageResult) {
  let night = 0;
  for (let h = 0; h < HOURS; h++) {
    const hr = h % 24;
    if (hr >= 21 || hr < 7) night += r.gapByHour[h];
  }
  return r.totalGap > 0 ? night / r.totalGap : 0;
}

/** Hour of the week with the most people left without cooling. */
export function worstHour(r: CoverageResult) {
  let best = 0;
  for (let h = 1; h < HOURS; h++) if (r.gapByHour[h] > r.gapByHour[best]) best = h;
  return { hour: best, people: r.gapByHour[best] };
}

/** Days at HeatRisk Major or above. */
export const severeDays = () => Array.from({ length: DAYS }, (_, d) => d).filter((d) => cityRisk(d) >= 3);

export interface StandbyOpportunity {
  site: Site;
  days: number[];
  preset: Preset;
  reduction: number;
}

/** Estimates what each standby site would save if opened late on severe days. */
export function standbyOpportunities(sites: Site[], plan: Scenario | null, current: CoverageResult): StandbyOpportunity[] {
  const days = severeDays();
  const base: Scenario = plan ?? { id: 'tmp', name: 'tmp', createdAt: 0, updatedAt: 0, schedule: baselineSchedule(sites), outreach: emptyOutreach() };
  return sites
    .filter((s) => s.status === 'standby')
    .map((site) => {
      const row = [...(base.schedule[site.id] ?? Array(DAYS).fill('closed'))] as Preset[];
      if (days.every((d) => row[d] !== 'closed')) return null;
      days.forEach((d) => (row[d] = 'extended'));
      const r = computeCoverage(sites, { ...base, schedule: { ...base.schedule, [site.id]: row } });
      return { site, days, preset: 'extended' as Preset, reduction: current.totalGap - r.totalGap };
    })
    .filter((x): x is StandbyOpportunity => !!x && x.reduction > 50)
    .sort((a, b) => b.reduction - a.reduction);
}

export function outreachUnassigned(plan: Scenario | null) {
  const days = severeDays();
  if (!plan) return days;
  return days.filter((d) => !TEAMS.some((t) => plan.outreach[t.id]?.[d]));
}
