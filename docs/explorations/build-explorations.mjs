// Generates three static art-direction explorations (A, B, C) as standalone HTML.
// Run: node docs/explorations/build-explorations.mjs  — then screenshot with Playwright.
import { Delaunay } from 'd3-delaunay';
import { contours } from 'd3-contour';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
let s = 7;
const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);

const W = 560, H = 420;
const pts = [];
while (pts.length < 26) {
  const x = 40 + rnd() * (W - 80), y = 30 + rnd() * (H - 60);
  if (x + y * 0.6 < 150) continue; // bay in the top-left
  pts.push([x, y]);
}
const vor = Delaunay.from(pts).voronoi([20, 20, W - 20, H - 20]);
const field = (x, y) => 30 + 11 * Math.exp(-(((x - 330) / 170) ** 2 + ((y - 230) / 120) ** 2)) - (x + y * 0.6 < 260 ? 3 : 0);
const cells = pts.map((p, i) => ({ d: vor.renderCell(i), t: field(p[0], p[1]), p }));

const gw = 56, gh = 42, vals = new Float64Array(gw * gh);
for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) vals[j * gw + i] = field((i / (gw - 1)) * W, (j / (gh - 1)) * H);
const iso = contours().size([gw, gh]).thresholds([32, 34, 36, 38, 40])(vals);
const sx = W / (gw - 1), sy = H / (gh - 1);
const path = (mp) => mp.coordinates.map((poly) => poly.map((ring) => 'M' + ring.map(([x, y]) => `${(x * sx).toFixed(1)},${(y * sy).toFixed(1)}`).join('L') + 'Z').join('')).join('');
const isoPaths = iso.map((c) => ({ v: c.value, d: path(c) }));

const days = [['Mon', 1], ['Tue', 1], ['Wed', 2], ['Thu', 3], ['Fri', 4], ['Sat', 3], ['Sun', 2]];
const ribbon = Array.from({ length: 168 }, (_, h) => {
  const day = Math.floor(h / 24), hr = h % 24;
  const base = [0.2, 0.3, 0.55, 0.8, 1, 0.85, 0.5][day];
  return Math.max(0, base * (0.55 + 0.45 * Math.sin(((hr - 9) / 24) * Math.PI * 2)));
});

function render(dir) {
  const ramp = dir.ramp;
  const col = (t) => ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor((t - 30) / 2.4)))];
  const map = `<svg viewBox="0 0 ${W} ${H}" class="map" role="img" aria-label="Exploration map">
    <rect width="${W}" height="${H}" fill="${dir.water}"/>
    ${cells.map((c) => `<path d="${c.d}" fill="${col(c.t)}" stroke="${dir.cellStroke}" stroke-width="${dir.cellStrokeW}"/>`).join('')}
    ${dir.contours ? isoPaths.map((c) => `<path d="${c.d}" fill="none" stroke="${dir.isoStroke}" stroke-width="1" ${dir.isoDash ? 'stroke-dasharray="3 3"' : ''}/>`).join('') : ''}
    ${[[200, 150], [360, 260], [450, 120], [280, 330]].map(([x, y]) => `<g transform="translate(${x},${y})"><circle r="${dir.siteR}" fill="${dir.siteFill}" stroke="${dir.siteStroke}" stroke-width="2"/></g>`).join('')}
  </svg>`;
  const max = Math.max(...ribbon);
  const rib = `<svg viewBox="0 0 672 80" class="ribbon" preserveAspectRatio="none">
    ${days.map((_, i) => `<rect x="${i * 96 + 0}" y="0" width="40" height="80" fill="${dir.night}"/>`).join('')}
    <path d="M0,80 ${ribbon.map((v, i) => `L${i * 4},${80 - (v / max) * 70}`).join(' ')} L672,80Z" fill="${dir.ribbonFill}"/>
    <line x1="${3 * 96 + 60}" x2="${3 * 96 + 60}" y1="0" y2="80" stroke="${dir.cursor}" stroke-width="2"/>
  </svg>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${dir.name}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="${dir.fonts}" rel="stylesheet">
<style>${dir.css}</style></head><body>
<header class="mast"><div class="mark">${dir.mark}</div><nav>${['Briefing', 'Atlas', 'Planner', 'Sites', 'Log'].map((n, i) => `<a class="${i === 0 ? 'on' : ''}">${dir.numbered ? `<i>0${i + 1}</i>` : ''}${n}</a>`).join('')}</nav><div class="time">Thu 9 Jul · 15:00</div></header>
<main>
  <section class="lede"><p class="kicker">${dir.kicker}</p><h1>${dir.headline}</h1><p class="dek">Overnight lows stay above 27&nbsp;°C in seven districts from Wednesday. Exposure gap with current sites: <b>184,200 person-hours</b>.</p></section>
  <section class="days">${days.map(([d, l], i) => `<div class="day l${l} ${i === 3 ? 'sel' : ''}"><span>${d}</span><b>${[33, 34, 37, 40, 42, 39, 35][i]}°</b><em>${['', 'Minor', 'Moderate', 'Major', 'Extreme'][l]}</em></div>`).join('')}</section>
  <section class="grid"><figure class="fmap">${map}<figcaption>Heat index, 15:00 Thu — isotherms every 2 °C</figcaption></figure>
  <aside class="side"><h2>Districts to watch</h2><ol>${['Harbourside', 'Foundry Row', 'Kestrel Flats', 'Old Mill', 'Saltmarsh'].map((n, i) => `<li><span>${n}</span><b>${[41, 40, 40, 39, 38][i]}°</b><small>${[22.1, 18.4, 15.9, 12.0, 9.7][i]}k ph</small></li>`).join('')}</ol></aside></section>
  <section class="rib"><h2>Exposure gap · 7 days</h2>${rib}</section>
</main></body></html>`;
}

const directions = [
  {
    file: 'a-almanac.html', name: 'A — Almanac', mark: 'Isotherm', numbered: true,
    kicker: 'Port Calder · Heat outlook · Simulated', headline: 'Heat peaks Thursday; seven districts get no overnight relief.',
    fonts: 'https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,400;6..72,600&family=Schibsted+Grotesk:wght@400;500;700&family=IBM+Plex+Mono:wght@400;500&display=swap',
    ramp: ['#F1E3C4', '#EBC98F', '#E3A15E', '#D46A3A', '#B23A26', '#7A1F1A'], water: '#E6E1D6', cellStroke: '#F7F3EA', cellStrokeW: 1.5,
    contours: true, isoStroke: '#1B1A17', isoDash: false, siteR: 5, siteFill: '#F7F3EA', siteStroke: '#1B1A17',
    night: '#ECE6DA', ribbonFill: '#B23A26', cursor: '#1B1A17',
    css: `*{box-sizing:border-box;margin:0}body{background:#F7F3EA;color:#1B1A17;font:15px/1.45 'Schibsted Grotesk',sans-serif;padding:0 48px 48px}
.mast{display:flex;align-items:center;gap:40px;border-bottom:2px solid #1B1A17;padding:18px 0}.mark{font:600 26px 'Newsreader',serif;letter-spacing:-.02em}
nav{display:flex;gap:26px;flex:1}nav a{font-size:14px;color:#5A554C}nav a.on{color:#1B1A17;font-weight:700}nav i{font:500 11px 'IBM Plex Mono';margin-right:6px;font-style:normal;color:#B23A26}
.time{font:500 13px 'IBM Plex Mono';border:1px solid #1B1A17;padding:6px 10px}
.lede{display:grid;grid-template-columns:1fr 1.4fr;gap:48px;padding:48px 0 32px;align-items:end;border-bottom:1px solid #CFC7B8}
.kicker{font:500 12px 'IBM Plex Mono';text-transform:uppercase;letter-spacing:.08em;color:#B23A26;grid-column:1/-1}
h1{font:400 56px/1.02 'Newsreader',serif;letter-spacing:-.025em}.dek{font-size:18px;color:#3D3932;max-width:44ch}
.days{display:grid;grid-template-columns:repeat(7,1fr);border-bottom:1px solid #CFC7B8}.day{padding:14px 12px;border-right:1px solid #CFC7B8;display:grid;gap:2px}
.day span{font:500 12px 'IBM Plex Mono';color:#5A554C}.day b{font:400 34px 'Newsreader'}.day em{font-style:normal;font-size:12px}
.l3 b,.l4 b{color:#B23A26}.sel{background:#1B1A17;color:#F7F3EA}.sel b{color:#EBC98F!important}.sel span{color:#CFC7B8}
.grid{display:grid;grid-template-columns:1.6fr 1fr;gap:48px;padding:32px 0}.map{width:100%;display:block}figcaption{font:500 12px 'IBM Plex Mono';color:#5A554C;margin-top:8px}
h2{font:600 22px 'Newsreader';margin-bottom:12px}ol{list-style:none;padding:0}li{display:grid;grid-template-columns:1fr auto 80px;gap:12px;padding:12px 0;border-top:1px solid #CFC7B8;align-items:baseline}li b{font:400 24px 'Newsreader';color:#B23A26}li small{font:500 12px 'IBM Plex Mono';text-align:right}
.ribbon{width:100%;height:90px;display:block}`,
  },
  {
    file: 'b-night-shift.html', name: 'B — Night Shift', mark: '▲ ISOTHERM/OPS', numbered: false,
    kicker: 'SITREP 0700 · SIMULATED', headline: 'THU 09 JUL — PEAK HI 42 °C — 7 DISTRICTS NO RELIEF',
    fonts: 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&family=Space+Grotesk:wght@400;600&display=swap',
    ramp: ['#2A2622', '#4A3A22', '#7A5520', '#B5761A', '#E59A1C', '#FFC53D'], water: '#0E1012', cellStroke: '#0E1012', cellStrokeW: 2,
    contours: true, isoStroke: '#FFC53D', isoDash: true, siteR: 4, siteFill: '#0E1012', siteStroke: '#7CE3C2',
    night: '#16191C', ribbonFill: '#E59A1C', cursor: '#7CE3C2',
    css: `*{box-sizing:border-box;margin:0}body{background:#0E1012;color:#D9DEE3;font:13px/1.5 'JetBrains Mono',monospace;padding:0 24px 24px}
.mast{display:flex;align-items:center;gap:24px;border-bottom:1px solid #2A2F35;padding:12px 0}.mark{font-weight:600;color:#FFC53D;letter-spacing:.1em}
nav{display:flex;gap:4px;flex:1}nav a{padding:4px 10px;border:1px solid #2A2F35;color:#8A949E;text-transform:uppercase;font-size:11px}nav a.on{border-color:#FFC53D;color:#FFC53D}
.time{color:#7CE3C2}.lede{padding:24px 0;border-bottom:1px solid #2A2F35}.kicker{color:#8A949E;font-size:11px;letter-spacing:.15em}
h1{font:600 28px 'Space Grotesk';letter-spacing:.02em;color:#fff;margin:6px 0}.dek{color:#8A949E;max-width:80ch}.dek b{color:#FFC53D}
.days{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;padding:12px 0}.day{border:1px solid #2A2F35;padding:8px;display:grid}.day span{color:#8A949E;font-size:11px}.day b{font-size:22px;color:#fff}.day em{font-style:normal;font-size:10px;text-transform:uppercase;color:#8A949E}
.l3,.l4{border-color:#B5761A}.l4 b{color:#FFC53D}.sel{outline:1px solid #7CE3C2}
.grid{display:grid;grid-template-columns:1.6fr 1fr;gap:12px}.fmap{border:1px solid #2A2F35;padding:8px}.map{width:100%;display:block}figcaption{color:#8A949E;font-size:11px;margin-top:6px}
.side{border:1px solid #2A2F35;padding:12px}h2{font-size:11px;letter-spacing:.15em;text-transform:uppercase;color:#8A949E;margin-bottom:8px}ol{list-style:none;padding:0}li{display:grid;grid-template-columns:1fr 50px 70px;padding:6px 0;border-top:1px dashed #2A2F35}li b{color:#FFC53D}li small{color:#8A949E;text-align:right}
.rib{border:1px solid #2A2F35;padding:12px;margin-top:12px}.ribbon{width:100%;height:80px;display:block}`,
  },
  {
    file: 'c-civic-signal.html', name: 'C — Civic Signal', mark: 'ISOTHERM', numbered: true,
    kicker: 'Port Calder Heat Response — Simulated data', headline: 'Thursday is the hardest day.',
    fonts: 'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400;62..125,800&display=swap',
    ramp: ['#FFF1C2', '#FFD166', '#FF9F1C', '#FF5A1F', '#D7261E', '#8C0F14'], water: '#FFFFFF', cellStroke: '#111', cellStrokeW: 1,
    contours: false, siteR: 7, siteFill: '#111', siteStroke: '#fff',
    night: '#F0F0F0', ribbonFill: '#111', cursor: '#FF5A1F',
    css: `*{box-sizing:border-box;margin:0}body{background:#fff;color:#111;font:16px/1.4 'Archivo',sans-serif;padding:0 32px 32px}
.mast{display:flex;align-items:stretch;border-bottom:6px solid #111}.mark{font:800 22px 'Archivo';font-stretch:125%;padding:18px 24px 18px 0}
nav{display:flex;flex:1}nav a{padding:20px 18px;font-weight:700;font-stretch:80%;font-size:15px;text-transform:uppercase;border-left:1px solid #111}nav a.on{background:#111;color:#fff}nav i{font-style:normal;margin-right:6px;color:#FF5A1F}
.time{padding:20px;background:#FF5A1F;font-weight:800;font-stretch:80%}
.lede{padding:40px 0}.kicker{font-weight:700;font-size:13px;text-transform:uppercase}h1{font:800 96px/.92 'Archivo';font-stretch:62%;text-transform:uppercase;letter-spacing:-.01em;margin:8px 0}.dek{font-size:20px;max-width:50ch}
.days{display:grid;grid-template-columns:repeat(7,1fr);border:2px solid #111}.day{padding:12px;border-right:2px solid #111;display:grid}.day b{font:800 44px 'Archivo';font-stretch:62%}.day em{font-style:normal;font-weight:700;font-size:12px;text-transform:uppercase}
.l2{background:#FFD166}.l3{background:#FF5A1F}.l4{background:#D7261E;color:#fff}.sel{outline:6px solid #111;outline-offset:-6px}
.grid{display:grid;grid-template-columns:1.6fr 1fr;gap:32px;padding:32px 0}.map{width:100%;display:block;border:2px solid #111}figcaption{font-weight:700;font-size:12px;text-transform:uppercase;margin-top:6px}
h2{font:800 28px 'Archivo';font-stretch:62%;text-transform:uppercase}ol{padding:0;list-style:none}li{display:grid;grid-template-columns:1fr auto 80px;gap:8px;padding:10px 0;border-bottom:2px solid #111}li b{font-weight:800}li small{text-align:right}
.ribbon{width:100%;height:90px;display:block;border:2px solid #111}`,
  },
];

for (const d of directions) writeFileSync(join(here, d.file), render(d));
console.log('wrote', directions.map((d) => d.file).join(', '));
