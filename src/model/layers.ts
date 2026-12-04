import { DISTRICTS } from '../data/city';
import { FORECAST, nightMinHI, riskLevel } from '../data/forecast';
import { dict } from '../i18n';
import { clamp } from '../lib/rng';
import { HOURS } from '../lib/time';
import { int } from '../lib/format';
import type { CoverageResult } from './coverage';

export type MapLayer = 'hi' | 'night' | 'vulnerable' | 'gap' | 'risk';

export interface LayerValue {
  value: number;
  /** Index into the layer's colour ramp. */
  step: number;
  text: string;
}

const RAMP: Record<MapLayer, { ramp: 'heat' | 'vuln' | 'gap' | 'risk'; legend: string[] | null; unit: string }> = {
  hi: { ramp: 'heat', legend: ['≤27', '29', '31', '33', '36', '38', '40', '≥42'], unit: '°C' },
  night: { ramp: 'heat', legend: ['≤21', '22', '24', '25', '27', '28', '29', '≥31'], unit: '°C' },
  vulnerable: { ramp: 'vuln', legend: ['<3k', '4k', '5k', '7k', '9k', '11k', '13k+'], unit: '' },
  gap: { ramp: 'gap', legend: ['0', '<25', '<75', '<150', '<300', '<600', '600+'], unit: '' },
  risk: { ramp: 'risk', legend: null, unit: '' },
};

/** Layer metadata in the current language. */
export function layerMeta(layer: MapLayer) {
  const t = dict();
  const r = RAMP[layer];
  const label = layer === 'risk' ? t.risk.label : t.atlas.layers[layer][0];
  return { ...r, label, legend: r.legend ?? t.risk.levels };
}

const GAP_STEPS = [0, 25, 75, 150, 300, 600];

export function layerValue(layer: MapLayer, i: number, hour: number, coverage: CoverageResult | null): LayerValue {
  const d = DISTRICTS[i];
  const day = Math.floor(hour / 24);
  switch (layer) {
    case 'hi': {
      const v = FORECAST[d.id].hi[hour];
      return { value: v, step: clamp(Math.floor((v - 26.5) / 2.2), 0, 7), text: `${Math.round(v)} °C` };
    }
    case 'night': {
      const v = nightMinHI(d.id, day);
      return { value: v, step: clamp(Math.floor((v - 20.5) / 1.4), 0, 7), text: `${Math.round(v)} °C` };
    }
    case 'vulnerable': {
      const v = d.vulnerable;
      return { value: v, step: clamp(Math.floor((v - 2000) / 1800), 0, 6), text: `${int(v)}` };
    }
    case 'gap': {
      const v = coverage ? coverage.gap[i * HOURS + hour] : 0;
      let step = 0;
      if (v >= 1) step = 1 + GAP_STEPS.slice(1).filter((t) => v >= t).length;
      return { value: v, step: clamp(step, 0, 6), text: v < 1 ? dict().atlas.covered : dict().atlas.withoutN(int(v)) };
    }
    case 'risk': {
      const v = riskLevel(d.id, day);
      return { value: v, step: v, text: dict().risk.levels[v] };
    }
  }
}

export function rampVar(layer: MapLayer, step: number) {
  const r = RAMP[layer].ramp;
  return `var(--${r}-${step})`;
}
