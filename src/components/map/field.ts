import { contours } from 'd3-contour';
import { COAST, DISTRICTS, MAP_H, MAP_W } from '../../data/city';

const LAND: [number, number][] = [...COAST, [MAP_W, MAP_H], [MAP_W, 0]];

export function onLand(x: number, y: number) {
  let inside = false;
  for (let i = 0, j = LAND.length - 1; i < LAND.length; j = i++) {
    const [xi, yi] = LAND[i], [xj, yj] = LAND[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

const GW = 64;
const GH = 45;
const SX = MAP_W / (GW - 1);
const SY = MAP_H / (GH - 1);

/** Inverse-distance weights from each grid node to each district centroid, precomputed once. */
const WEIGHTS: Float32Array = (() => {
  const w = new Float32Array(GW * GH * DISTRICTS.length);
  for (let j = 0; j < GH; j++)
    for (let i = 0; i < GW; i++) {
      const x = i * SX, y = j * SY;
      let sum = 0;
      const base = (j * GW + i) * DISTRICTS.length;
      DISTRICTS.forEach((d, k) => {
        const dist = Math.hypot(d.x - x, d.y - y) + 8;
        const v = 1 / Math.pow(dist, 2.6);
        w[base + k] = v;
        sum += v;
      });
      for (let k = 0; k < DISTRICTS.length; k++) w[base + k] /= sum;
    }
  return w;
})();

export interface IsoLine {
  value: number;
  d: string;
  label: { x: number; y: number; angle: number } | null;
}

/** Interpolates district values to a smooth field and traces isotherms every `step` degrees. */
export function isotherms(values: number[], step = 2): IsoLine[] {
  const n = DISTRICTS.length;
  const grid = new Float64Array(GW * GH);
  let lo = Infinity, hi = -Infinity;
  for (let g = 0; g < GW * GH; g++) {
    let v = 0;
    for (let k = 0; k < n; k++) v += WEIGHTS[g * n + k] * values[k];
    grid[g] = v;
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  const thresholds: number[] = [];
  for (let t = Math.ceil(lo / step) * step; t < hi; t += step) thresholds.push(t);
  return contours().size([GW, GH]).thresholds(thresholds)(Array.from(grid)).map((c) => {
    let best: [number, number][] = [];
    const d = c.coordinates
      .map((poly) =>
        poly
          .map((ring) => {
            const pts = ring.map(([x, y]) => [x * SX - SX / 2, y * SY - SY / 2] as [number, number]);
            if (pts.length > best.length) best = pts;
            return 'M' + pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L') + 'Z';
          })
          .join(''),
      )
      .join('');
    // label: a point on the longest ring that is on land and away from the frame
    let label: IsoLine['label'] = null;
    for (let k = Math.floor(best.length * 0.2); k < best.length - 1; k++) {
      const [x, y] = best[k];
      if (x > 60 && x < MAP_W - 60 && y > 40 && y < MAP_H - 40 && onLand(x - 20, y) && onLand(x + 20, y)) {
        const [x2, y2] = best[Math.min(best.length - 1, k + 2)];
        let angle = (Math.atan2(y2 - y, x2 - x) * 180) / Math.PI;
        if (angle > 90) angle -= 180;
        if (angle < -90) angle += 180;
        label = { x, y, angle };
        break;
      }
    }
    return { value: c.value, d, label };
  });
}
