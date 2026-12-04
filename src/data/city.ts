import { Delaunay } from 'd3-delaunay';
import { mulberry32, clamp, lerp } from '../lib/rng';

/**
 * Port Calder — a FICTIONAL coastal city. Geometry is drawn in an abstract
 * 1000 × 700 unit plane (1 unit ≈ 15 m, so the city is ~15 × 10.5 km).
 * Every number in this file is simulated.
 */
export const MAP_W = 1000;
export const MAP_H = 700;
export const METRES_PER_UNIT = 15;

/** Coastline, north → south (the sea lies to the west). */
export const COAST: [number, number][] = [
  [175, 0], [150, 70], [138, 130], [112, 190], [150, 246], [228, 270], [262, 312],
  [236, 352], [176, 372], [118, 404], [94, 468], [150, 522], [205, 566], [250, 618],
  [300, 660], [330, 700],
];

const toPath = (pts: [number, number][]) => 'M' + pts.map(([x, y]) => `${x},${y}`).join('L');
export const LAND_PATH = `${toPath(COAST)}L${MAP_W},${MAP_H}L${MAP_W},0Z`;
export const COAST_PATH = toPath(COAST);

/** The Ness river, drawn east → west into Calder Bay. */
export const RIVER_PATH =
  'M1000,236 C930,250 890,268 840,262 C780,255 760,232 700,258 C640,286 600,312 540,300 C480,288 450,326 390,322 C330,318 300,300 258,306';

export type DistrictKind = 'core' | 'port' | 'industrial' | 'estate' | 'suburb' | 'green';

interface Seed {
  id: string;
  name: string;
  x: number;
  y: number;
  kind: DistrictKind;
}

const SEEDS: Seed[] = [
  { id: 'harbourside', name: 'Harbourside', x: 300, y: 362, kind: 'port' },
  { id: 'lantern-quay', name: 'Lantern Quay', x: 318, y: 252, kind: 'port' },
  { id: 'ferry-point', name: 'Ferry Point', x: 212, y: 176, kind: 'suburb' },
  { id: 'westshore', name: 'Westshore', x: 214, y: 470, kind: 'suburb' },
  { id: 'saltmarsh', name: 'Saltmarsh', x: 320, y: 596, kind: 'estate' },
  { id: 'mariners-reach', name: "Mariner's Reach", x: 440, y: 650, kind: 'suburb' },
  { id: 'market-square', name: 'Market Square', x: 436, y: 386, kind: 'core' },
  { id: 'foundry-row', name: 'Foundry Row', x: 530, y: 342, kind: 'industrial' },
  { id: 'tannery-lane', name: 'Tannery Lane', x: 410, y: 488, kind: 'core' },
  { id: 'cobble-end', name: 'Cobble End', x: 538, y: 458, kind: 'estate' },
  { id: 'old-mill', name: 'Old Mill', x: 630, y: 384, kind: 'industrial' },
  { id: 'kestrel-flats', name: 'Kestrel Flats', x: 566, y: 566, kind: 'estate' },
  { id: 'brackenfield', name: 'Brackenfield', x: 706, y: 628, kind: 'suburb' },
  { id: 'sundial-park', name: 'Sundial Park', x: 694, y: 494, kind: 'green' },
  { id: 'riverside', name: 'Riverside', x: 726, y: 306, kind: 'core' },
  { id: 'northgate', name: 'Northgate', x: 430, y: 128, kind: 'estate' },
  { id: 'rook-hill', name: 'Rook Hill', x: 300, y: 76, kind: 'green' },
  { id: 'calder-heights', name: 'Calder Heights', x: 570, y: 186, kind: 'suburb' },
  { id: 'glasshouse', name: 'Glasshouse', x: 704, y: 160, kind: 'core' },
  { id: 'pinewood', name: 'Pinewood', x: 850, y: 96, kind: 'green' },
  { id: 'eastwick', name: 'Eastwick', x: 884, y: 330, kind: 'estate' },
  { id: 'ashgrove', name: 'Ashgrove', x: 806, y: 430, kind: 'suburb' },
  { id: 'orchard-rise', name: 'Orchard Rise', x: 872, y: 548, kind: 'suburb' },
  { id: 'signal-hill', name: 'Signal Hill', x: 930, y: 664, kind: 'green' },
];

const KIND_PROFILE: Record<DistrictKind, { pop: [number, number]; imperv: [number, number]; canopy: [number, number]; vuln: [number, number]; noAc: [number, number] }> = {
  core: { pop: [52000, 68000], imperv: [0.82, 0.92], canopy: [0.06, 0.12], vuln: [0.13, 0.19], noAc: [0.22, 0.34] },
  port: { pop: [38000, 50000], imperv: [0.78, 0.88], canopy: [0.05, 0.1], vuln: [0.16, 0.22], noAc: [0.3, 0.42] },
  industrial: { pop: [26000, 36000], imperv: [0.8, 0.9], canopy: [0.04, 0.09], vuln: [0.15, 0.2], noAc: [0.32, 0.44] },
  estate: { pop: [56000, 74000], imperv: [0.7, 0.82], canopy: [0.08, 0.15], vuln: [0.17, 0.24], noAc: [0.34, 0.48] },
  suburb: { pop: [34000, 46000], imperv: [0.48, 0.62], canopy: [0.2, 0.3], vuln: [0.1, 0.15], noAc: [0.12, 0.22] },
  green: { pop: [18000, 28000], imperv: [0.3, 0.44], canopy: [0.34, 0.48], vuln: [0.09, 0.13], noAc: [0.1, 0.18] },
};

export const KIND_LABEL: Record<DistrictKind, string> = {
  core: 'Dense core',
  port: 'Port & waterfront',
  industrial: 'Post-industrial',
  estate: 'Housing estate',
  suburb: 'Suburban',
  green: 'Green / low density',
};

export interface District {
  id: string;
  name: string;
  kind: DistrictKind;
  x: number;
  y: number;
  /** SVG path of the Voronoi cell (clipped to the map frame; the land clip is applied when drawing). */
  path: string;
  population: number;
  /** Residents considered heat-vulnerable (65+ alone, no AC, outdoor workers, unhoused). */
  vulnerable: number;
  breakdown: { olderAlone: number; noAc: number; outdoorWorkers: number; unhoused: number };
  /** Share of homes without air conditioning. */
  noAcShare: number;
  impervious: number;
  canopy: number;
  /** Distance to the coast in map units. */
  coastDist: number;
  /** Urban-heat-island offset in °C applied to air temperature (day). */
  uhiDay: number;
  /** UHI offset at night — stronger because built mass releases heat. */
  uhiNight: number;
  neighbours: string[];
}

function distToSegment(px: number, py: number, [ax, ay]: [number, number], [bx, by]: [number, number]) {
  const dx = bx - ax, dy = by - ay;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy), 0, 1);
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export function coastDistance(x: number, y: number) {
  let d = Infinity;
  for (let i = 0; i < COAST.length - 1; i++) d = Math.min(d, distToSegment(x, y, COAST[i], COAST[i + 1]));
  return d;
}

function buildDistricts(): District[] {
  const rand = mulberry32(20260706);
  const pick = ([a, b]: [number, number]) => lerp(a, b, rand());
  const delaunay = Delaunay.from(SEEDS, (s) => s.x, (s) => s.y);
  const vor = delaunay.voronoi([0, 0, MAP_W, MAP_H]);

  return SEEDS.map((s, i) => {
    const p = KIND_PROFILE[s.kind];
    const population = Math.round(pick(p.pop) / 100) * 100;
    const impervious = pick(p.imperv);
    const canopy = pick(p.canopy);
    const vulnShare = pick(p.vuln);
    const noAcShare = pick(p.noAc);
    const vulnerable = Math.round((population * vulnShare) / 10) * 10;
    const olderAlone = Math.round(vulnerable * lerp(0.28, 0.4, rand()));
    const outdoorWorkers = Math.round(vulnerable * (s.kind === 'industrial' || s.kind === 'port' ? 0.24 : 0.12));
    const unhoused = Math.round(vulnerable * (s.kind === 'core' || s.kind === 'port' ? 0.07 : 0.015));
    const noAc = Math.max(0, vulnerable - olderAlone - outdoorWorkers - unhoused);
    const coastDist = coastDistance(s.x, s.y);
    const coastal = clamp(1 - coastDist / 260, 0, 1); // sea-breeze influence
    const uhiDay = 3.2 * impervious - 2.6 * canopy - 1.6 * coastal;
    const uhiNight = 4.4 * impervious - 2.2 * canopy - 0.9 * coastal;
    return {
      id: s.id,
      name: s.name,
      kind: s.kind,
      x: s.x,
      y: s.y,
      path: vor.renderCell(i),
      population,
      vulnerable,
      breakdown: { olderAlone, noAc, outdoorWorkers, unhoused },
      noAcShare,
      impervious,
      canopy,
      coastDist,
      uhiDay,
      uhiNight,
      neighbours: [...delaunay.neighbors(i)].map((j) => SEEDS[j].id),
    };
  });
}

export const DISTRICTS: District[] = buildDistricts();
export const DISTRICT_BY_ID: Record<string, District> = Object.fromEntries(DISTRICTS.map((d) => [d.id, d]));
export const CITY_POPULATION = DISTRICTS.reduce((a, d) => a + d.population, 0);
export const CITY_VULNERABLE = DISTRICTS.reduce((a, d) => a + d.vulnerable, 0);
