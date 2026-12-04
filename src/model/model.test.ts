import { describe, expect, it } from 'vitest';
import { DISTRICTS } from '../data/city';
import { FORECAST, heatIndex, riskLevel } from '../data/forecast';
import { SEED_SITES, TEAMS } from '../data/sites';
import { computeCoverage } from './coverage';
import { diffFromBaseline, newScenario, effectivePreset } from './scenario';

describe('forecast', () => {
  it('is deterministic and bounded', () => {
    expect(DISTRICTS).toHaveLength(24);
    for (const d of DISTRICTS) {
      const hi = FORECAST[d.id].hi;
      expect(hi).toHaveLength(168);
      for (const v of hi) {
        expect(v).toBeGreaterThan(15);
        expect(v).toBeLessThan(50);
      }
    }
  });
  it('heat index at 32 °C / 50 % RH is about 34–36 °C (NWS chart: 90 °F / 50 % → 96 °F)', () => {
    expect(heatIndex(32, 50)).toBeGreaterThan(34);
    expect(heatIndex(32, 50)).toBeLessThan(36);
  });
  it('peaks on Friday', () => {
    const fri = Math.max(...DISTRICTS.map((d) => riskLevel(d.id, 4)));
    const mon = Math.max(...DISTRICTS.map((d) => riskLevel(d.id, 0)));
    expect(fri).toBe(4);
    expect(mon).toBeLessThan(fri);
  });
});

describe('coverage model', () => {
  const base = computeCoverage(SEED_SITES, null);
  it('has a positive baseline gap that never exceeds demand', () => {
    expect(base.totalGap).toBeGreaterThan(0);
    expect(base.totalGap).toBeLessThanOrEqual(base.totalDemand);
  });
  it('opening more hours never increases the gap', () => {
    const sc = newScenario(SEED_SITES, 'x', 'x', 0);
    for (const s of SEED_SITES) sc.schedule[s.id] = Array(7).fill('allday');
    const more = computeCoverage(SEED_SITES, sc);
    expect(more.totalGap).toBeLessThan(base.totalGap);
    expect(more.staffHours).toBeGreaterThan(base.staffHours);
  });
  it('outreach teams reduce the gap in their district', () => {
    const sc = newScenario(SEED_SITES, 'x', 'x', 0);
    sc.outreach[TEAMS[0].id] = [null, null, null, null, 'kestrel-flats', null, null];
    expect(computeCoverage(SEED_SITES, sc).totalGap).toBeLessThan(base.totalGap);
  });
  it('treats unavailable sites as closed whatever the plan says', () => {
    const off = SEED_SITES.find((s) => s.status === 'unavailable')!;
    const sc = newScenario(SEED_SITES, 'x', 'x', 0);
    sc.schedule[off.id] = Array(7).fill('allday');
    expect(effectivePreset(off, sc, 3)).toBe('closed');
    expect(diffFromBaseline(SEED_SITES, sc)).toHaveLength(0);
  });
});
