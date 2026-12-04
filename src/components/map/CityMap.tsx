import { memo, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { COAST_PATH, DISTRICTS, DISTRICT_BY_ID, LAND_PATH, MAP_H, MAP_W, RIVER_PATH } from '../../data/city';
import { FORECAST } from '../../data/forecast';
import { reachRadius, type Site } from '../../data/sites';
import { HOURS } from '../../lib/time';
import { layerValue, rampVar, layerMeta, type MapLayer } from '../../model/layers';
import { useT } from '../../i18n';
import type { CoverageResult } from '../../model/coverage';
import { isotherms } from './field';
import './map.css';

export interface CityMapProps {
  layer: MapLayer;
  hour: number;
  coverage: CoverageResult | null;
  sites?: Site[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  contours?: boolean;
  labels?: 'all' | 'selected' | 'none';
  /** Site to emphasise (e.g. hovered row in the loom), drawn with its reach ring. */
  focusSiteId?: string | null;
  /** Accessible name of the map region. */
  title: string;
  className?: string;
}

const DIRS: Record<string, [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };

function CityMapImpl({ layer, hour, coverage, sites = [], selectedId, onSelect, contours = true, labels = 'all', focusSiteId, title, className = '' }: CityMapProps) {
  const t = useT();
  const uid = useId().replace(/:/g, '');
  const [hover, setHover] = useState<{ id: string; x: number; y: number } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const cellRefs = useRef<Record<string, SVGPathElement | null>>({});

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const values = useMemo(() => DISTRICTS.map((_, i) => layerValue(layer, i, hour, coverage)), [layer, hour, coverage, t]);
  const iso = useMemo(() => (contours ? isotherms(DISTRICTS.map((d) => FORECAST[d.id].hi[hour]), 2) : []), [contours, hour]);

  const selected = selectedId ? DISTRICT_BY_ID[selectedId] : null;
  const focusSite = sites.find((s) => s.id === focusSiteId) ?? null;
  const ringSites = focusSite ? [focusSite] : selected ? sites.filter((s) => Math.hypot(s.x - selected.x, s.y - selected.y) < reachRadius(s) * 1.6) : [];

  const siteState = (s: Site, j: number) => {
    if (s.status === 'unavailable') return 'unavailable';
    if (coverage) {
      const idx = coverage.sites.findIndex((x) => x.id === s.id);
      if (idx >= 0) return coverage.open[idx * HOURS + hour] ? 'open' : s.status === 'standby' ? 'standby' : 'closed';
    }
    return j >= 0 && s.status === 'open' ? 'open' : s.status;
  };

  const onKey = (e: KeyboardEvent<SVGPathElement>, id: string) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect?.(id);
      return;
    }
    const dir = DIRS[e.key];
    if (!dir) return;
    e.preventDefault();
    const from = DISTRICT_BY_ID[id];
    let best: string | null = null, bestScore = -Infinity;
    for (const n of from.neighbours) {
      const to = DISTRICT_BY_ID[n];
      const vx = to.x - from.x, vy = to.y - from.y;
      const len = Math.hypot(vx, vy);
      const cos = (vx * dir[0] + vy * dir[1]) / len;
      if (cos < 0.35) continue;
      const score = cos * 2 - len / 400;
      if (score > bestScore) { bestScore = score; best = n; }
    }
    if (best) cellRefs.current[best]?.focus();
  };

  const toLocal = (clientX: number, clientY: number) => {
    const r = svgRef.current?.getBoundingClientRect();
    if (!r) return { x: 0, y: 0 };
    return { x: clientX - r.left, y: clientY - r.top };
  };

  const hovered = hover ? DISTRICTS.findIndex((d) => d.id === hover.id) : -1;
  const meta = layerMeta(layer);

  return (
    <figure className={`citymap ${className}`} data-layer={layer}>
      <svg ref={svgRef} viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="citymap__svg" role="group" aria-label={title} onMouseLeave={() => setHover(null)}>
        <defs>
          <clipPath id={`land-${uid}`}>
            <path d={LAND_PATH} />
          </clipPath>
          <pattern id={`sea-${uid}`} width="10" height="7" patternUnits="userSpaceOnUse">
            <path d="M0 3.5H10" className="citymap__sea-line" />
          </pattern>
          <pattern id={`hatch-${uid}`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <path d="M0 0V7" className="citymap__hatch" />
          </pattern>
        </defs>

        <rect width={MAP_W} height={MAP_H} className="citymap__sea" />
        <rect width={MAP_W} height={MAP_H} fill={`url(#sea-${uid})`} />
        <text x={70} y={318} className="citymap__water-label" transform="rotate(-72 70 318)">{t.map.bay}</text>

        <g clipPath={`url(#land-${uid})`}>
          {DISTRICTS.map((d, i) => {
            const v = values[i];
            const isSel = d.id === selectedId;
            return (
              <path
                key={d.id}
                ref={(el) => { cellRefs.current[d.id] = el; }}
                d={d.path}
                className={`citymap__cell${isSel ? ' is-selected' : ''}`}
                style={{ fill: rampVar(layer, v.step) }}
                tabIndex={onSelect ? 0 : -1}
                role={onSelect ? 'button' : 'img'}
                aria-pressed={onSelect ? isSel : undefined}
                aria-label={`${d.name}: ${meta.label} ${v.text}`}
                onClick={() => onSelect?.(d.id)}
                onKeyDown={(e) => onKey(e, d.id)}
                onMouseMove={(e) => setHover({ id: d.id, ...toLocal(e.clientX, e.clientY) })}
                onFocus={() => {
                  const r = svgRef.current?.getBoundingClientRect();
                  if (r) setHover({ id: d.id, x: (d.x / MAP_W) * r.width, y: (d.y / MAP_H) * r.height });
                }}
                onBlur={() => setHover(null)}
              />
            );
          })}
          {layer === 'risk' &&
            DISTRICTS.map((d, i) => (values[i].step === 4 ? <path key={`h-${d.id}`} d={d.path} fill={`url(#hatch-${uid})`} className="citymap__noevents" /> : null))}
          <path d={RIVER_PATH} className="citymap__river" />
          {iso.map((c) => (
            <path key={c.value} d={c.d} className={`citymap__iso${c.value % 4 === 0 ? ' is-major' : ''}`} />
          ))}
        </g>

        {iso.map((c) =>
          c.label ? (
            <text key={`l-${c.value}`} x={c.label.x} y={c.label.y} transform={`rotate(${c.label.angle} ${c.label.x} ${c.label.y})`} className="citymap__iso-label" dy="0.35em">
              {c.value}°
            </text>
          ) : null,
        )}

        <path d={COAST_PATH} className="citymap__coast" />
        {selected && <path d={selected.path} className="citymap__sel-outline" clipPath={`url(#land-${uid})`} />}

        {ringSites.map((s) => (
          <circle key={`r-${s.id}`} cx={s.x} cy={s.y} r={reachRadius(s)} className="citymap__reach" />
        ))}

        {sites.map((s, j) => {
          const st = siteState(s, j);
          const emph = s.id === focusSiteId;
          return (
            <g key={s.id} transform={`translate(${s.x} ${s.y})`} className={`citymap__site is-${st}${emph ? ' is-focus' : ''}`} aria-hidden="true">
              {st === 'unavailable' ? <path d="M0,-8 L7,5 L-7,5Z" /> : s.type === 'transit' ? <rect x={-7} y={-7} width={14} height={14} /> : <circle r={st === 'open' ? 7 : 6} />}
            </g>
          );
        })}

        {labels !== 'none' &&
          DISTRICTS.map((d) =>
            labels === 'all' || d.id === selectedId ? (
              <text key={`n-${d.id}`} x={d.x} y={d.y + 22} className={`citymap__label${d.id === selectedId ? ' is-selected' : ''}`}>
                {d.name}
              </text>
            ) : null,
          )}
      </svg>

      {hover && hovered >= 0 && (
        <div className="citymap__tip" style={{ left: hover.x, top: hover.y }} role="presentation">
          <strong>{DISTRICTS[hovered].name}</strong>
          <span>
            {meta.label}: {values[hovered].text}
          </span>
          {layer !== 'hi' && <span>{t.atlas.feelsNow}: {Math.round(FORECAST[DISTRICTS[hovered].id].hi[hour])} °C</span>}
        </div>
      )}
    </figure>
  );
}

export const CityMap = memo(CityMapImpl);

export function MapLegend({ layer }: { layer: MapLayer }) {
  const t = useT();
  const m = layerMeta(layer);
  return (
    <div className="legend" aria-label={t.map.legend(m.label)} role="img">
      <span className="legend__title t-label">
        {m.label} {m.unit && <span className="t-subtle">({m.unit})</span>}
      </span>
      <ol className="legend__ramp">
        {m.legend.map((l, i) => (
          <li key={i} className={layer === 'risk' && i === 4 ? 'is-hatched' : ''}>
            <span className="legend__sw" style={{ background: rampVar(layer, i) }} />
            <span className="legend__l t-data">{l}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function SiteKey() {
  const t = useT();
  return (
    <ul className="sitekey" aria-label={t.map.symbols}>
      <li><svg viewBox="-9 -9 18 18" aria-hidden="true"><circle r="6" className="sk-open" /></svg>{t.map.open}</li>
      <li><svg viewBox="-9 -9 18 18" aria-hidden="true"><circle r="5.5" className="sk-closed" /></svg>{t.map.closed}</li>
      <li><svg viewBox="-9 -9 18 18" aria-hidden="true"><circle r="5.5" className="sk-standby" /></svg>{t.map.standby}</li>
      <li><svg viewBox="-9 -9 18 18" aria-hidden="true"><rect x="-6" y="-6" width="12" height="12" className="sk-open" /></svg>{t.map.transit}</li>
      <li><svg viewBox="-9 -9 18 18" aria-hidden="true"><path d="M0,-7 L6,5 L-6,5Z" className="sk-unavail" /></svg>{t.map.unavailable}</li>
    </ul>
  );
}
