import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Pause, Play, ArrowRight, Table2, Map as MapIcon, X } from 'lucide-react';
import { DISTRICTS, DISTRICT_BY_ID, METRES_PER_UNIT } from '../data/city';
import { DANGER_HI, FORECAST, NO_RELIEF_HI, cityMaxHI, dayMaxHI, nightMinHI, riskLevel, cityRisk } from '../data/forecast';
import type { Site } from '../data/sites';
import { DAYS, HOURS, dayLong, stamp, windowLabel } from '../lib/time';
import { int, one, pct } from '../lib/format';
import { useStore, type AtlasLayer } from '../store/store';
import { useOperating } from '../store/derived';
import { coverageAt, districtGap, DEMAND, type CoverageResult } from '../model/coverage';
import { effectivePreset, windowFor, type Scenario } from '../model/scenario';
import { CityMap, MapLegend, SiteKey } from '../components/map/CityMap';
import { HourTrack } from '../components/time/HourTrack';
import { Button, Segmented, RiskTag, StatusDot, Tip, Bar } from '../components/ui/ui';
import { toast } from '../components/ui/Toast';
import { useT } from '../i18n';
import './atlas.css';

const LAYERS: AtlasLayer[] = ['hi', 'night', 'vulnerable', 'gap'];
const OFFSET = 18;

function useReducedMotion() {
  const motion = useStore((s) => s.motion);
  const [sys, setSys] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setSys(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return motion === 'reduce' || (motion === 'system' && sys);
}

export function Atlas() {
  const t = useT();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const cursor = useStore((s) => s.cursor);
  const layer = useStore((s) => s.layer);
  const selectedId = useStore((s) => s.selectedDistrict);
  const sites = useStore((s) => s.sites);
  const { setLayer, selectDistrict, setCursor, createScenario, openScenario } = useStore.getState();
  const { result: op, plan } = useOperating();
  const [contours, setContours] = useState(true);
  const [view, setView] = useState<'map' | 'table'>('map');
  const [playing, setPlaying] = useState(false);
  const reduced = useReducedMotion();
  const isPlaying = playing && !reduced;
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const d = params.get('d');
    if (d && DISTRICT_BY_ID[d] && d !== useStore.getState().selectedDistrict) selectDistrict(d);
  }, [params, selectDistrict]);
  const select = (id: string | null) => {
    selectDistrict(id);
    setParams(id ? { d: id } : {}, { replace: true });
  };

  useEffect(() => {
    if (!isPlaying) return;
    timer.current = window.setInterval(() => {
      const c = useStore.getState().cursor;
      if (c >= HOURS - 1) setPlaying(false);
      else setCursor(c + 1);
    }, 220);
    return () => window.clearInterval(timer.current);
  }, [isPlaying, setCursor]);

  const sel = selectedId ? DISTRICT_BY_ID[selectedId] : null;

  const trackSeries = useMemo(() => {
    const city = Float32Array.from({ length: HOURS }, (_, h) => cityMaxHI(h) - OFFSET);
    if (!sel) return [{ id: 'city', values: city, kind: 'area' as const, label: t.atlas.cityMax }];
    const d = Float32Array.from(FORECAST[sel.id].hi, (v) => v - OFFSET);
    return [
      { id: 'sel', values: d, kind: 'area' as const, label: sel.name },
      { id: 'city', values: city, kind: 'ghost' as const, label: t.atlas.cityMax },
    ];
  }, [sel, t]);

  const openNow = sites.filter((_, j) => op.open[j * HOURS + cursor]).length;
  let uncoveredNow = 0;
  for (let i = 0; i < DISTRICTS.length; i++) uncoveredNow += op.gap[i * HOURS + cursor];

  const planFor = (id: string) => {
    const name = DISTRICT_BY_ID[id].name;
    const scId = plan ? createScenario(t.briefing.planNames.revised(plan.name), plan) : createScenario(t.atlas.planName(name));
    openScenario(scId);
    nav(`/planner?focus=${id}`);
    toast({ message: t.atlas.created, detail: t.atlas.createdFor(name) });
  };

  const who = sel ? sel.name : t.atlas.cityMax;
  const hiAt = (h: number) => Math.round(sel ? FORECAST[sel.id].hi[h] : cityMaxHI(h));

  return (
    <div className="page atlas view-enter">
      <header className="viewhead">
        <div>
          <p className="t-kicker">02 · {t.atlas.kicker}</p>
          <h1 className="viewhead__title t-display">{t.atlas.title}</h1>
        </div>
        <div className="atlas__controls">
          <Segmented
            label={t.atlas.layerLabel}
            value={layer}
            onChange={setLayer}
            options={LAYERS.map((l) => ({ value: l, label: t.atlas.layers[l as 'hi'][0], hint: t.atlas.layers[l as 'hi'][1] }))}
          />
          <label className="check" title={t.atlas.isoHint}>
            <input type="checkbox" checked={contours} onChange={(e) => setContours(e.target.checked)} /> {t.atlas.isotherms}
          </label>
          <Segmented
            label={t.atlas.display}
            hideLabel
            size="sm"
            value={view}
            onChange={setView}
            options={[
              { value: 'map', label: <><MapIcon size={14} aria-hidden="true" /> {t.atlas.viewMap}</> },
              { value: 'table', label: <><Table2 size={14} aria-hidden="true" /> {t.atlas.viewTable}</> },
            ]}
          />
        </div>
      </header>
      <p className="atlas__layer-hint t-subtle">{t.atlas.layers[layer as 'hi'][1]}.</p>

      <div className="atlas__grid">
        <section className="atlas__stage" aria-label={t.atlas.title}>
          {view === 'map' ? (
            <CityMap
              layer={layer}
              hour={cursor}
              coverage={op}
              sites={sites}
              selectedId={selectedId}
              onSelect={(id) => select(id === selectedId ? null : id)}
              contours={contours}
              labels="all"
              title={t.atlas.mapAria(t.atlas.layers[layer as 'hi'][0].toLowerCase(), stamp(cursor, true))}
            />
          ) : (
            <DistrictTable hour={cursor} op={op} onSelect={select} selectedId={selectedId} />
          )}
          <div className="atlas__keys">
            <MapLegend layer={layer} />
            <SiteKey />
          </div>
          <div className="timebar">
            <div className="timebar__head">
              <div>
                <span className="t-label">{t.atlas.timeLabel}</span>
                <strong className="timebar__stamp">{stamp(cursor, true)}</strong>
              </div>
              <div className="timebar__actions">
                <Tip content={reduced ? t.atlas.playOff : t.atlas.playHint}>
                  <span>
                    <Button size="sm" variant="secondary" disabled={reduced} icon={isPlaying ? <Pause /> : <Play />} onClick={() => setPlaying((p) => !p)} aria-pressed={isPlaying}>
                      {isPlaying ? t.atlas.pause : t.atlas.play}
                    </Button>
                  </span>
                </Tip>
                <span className="t-subtle timebar__hint">{t.atlas.keysHint}</span>
              </div>
            </div>
            <HourTrack
              series={trackSeries}
              yMax={46 - OFFSET}
              threshold={{ value: DANGER_HI - OFFSET, label: t.atlas.danger(DANGER_HI) }}
              label={t.atlas.sliderLabel}
              valueText={(h) => t.atlas.sliderValue(stamp(h, true), who, hiAt(h))}
              tooltip={(h) => <span>{who}: {hiAt(h)} °C</span>}
              dayRisk={Array.from({ length: DAYS }, (_, d) => (sel ? riskLevel(sel.id, d) : cityRisk(d)))}
            />
          </div>
        </section>

        <aside className="inspector" aria-label={sel ? sel.name : t.atlas.selectTitle}>
          {!sel ? (
            <div className="inspector__empty">
              <p className="t-kicker">{t.atlas.cityAt(stamp(cursor))}</p>
              <div className="inspector__stats">
                <div><span className="t-label">{t.atlas.hottest}</span><b className="t-display t-num">{Math.round(cityMaxHI(cursor))}°</b></div>
                <div><span className="t-label">{t.atlas.open}</span><b className="t-display t-num">{openNow}</b></div>
                <div><span className="t-label">{t.atlas.without}</span><b className="t-display t-num">{int(uncoveredNow)}</b></div>
              </div>
              <h2 className="inspector__h">{t.atlas.selectTitle}</h2>
              <p className="t-muted">{t.atlas.selectBody}</p>
              <ol className="inspector__quick">
                {DISTRICTS.map((d, i) => ({ d, g: op.gap[i * HOURS + cursor], hi: FORECAST[d.id].hi[cursor] }))
                  .sort((a, b) => b.g - a.g || b.hi - a.hi)
                  .slice(0, 5)
                  .map(({ d, g, hi }) => (
                    <li key={d.id}>
                      <button onClick={() => select(d.id)}>
                        <span>{d.name}</span>
                        <span className="t-num">{g < 1 ? `${Math.round(hi)} °C` : t.atlas.withoutN(int(g))}</span>
                      </button>
                    </li>
                  ))}
              </ol>
            </div>
          ) : (
            <DistrictInspector key={sel.id} id={sel.id} cursor={cursor} op={op} plan={plan} sites={sites} onPlan={() => planFor(sel.id)} onClear={() => select(null)} onSite={(id) => nav(`/sites?site=${id}`)} />
          )}
        </aside>
      </div>
    </div>
  );
}

function DistrictInspector({ id, cursor, op, plan, sites, onPlan, onClear, onSite }: { id: string; cursor: number; op: CoverageResult; plan: Scenario | null; sites: Site[]; onPlan: () => void; onClear: () => void; onSite: (id: string) => void }) {
  const t = useT();
  const d = DISTRICT_BY_ID[id];
  const idx = DISTRICTS.indexOf(d);
  const day = Math.floor(cursor / 24);
  const hiNow = FORECAST[id].hi[cursor];
  const night = nightMinHI(id, day);
  const cov = coverageAt(op, idx, cursor);
  const demandNow = DEMAND[idx * HOURS + cursor];
  const weekGap = districtGap(op, idx);
  const b = d.breakdown;
  const level = riskLevel(id, day);
  const parts = [
    { k: t.atlas.who[0], v: b.olderAlone, c: 'var(--vuln-5)' },
    { k: t.atlas.who[1], v: b.noAc, c: 'var(--vuln-3)' },
    { k: t.atlas.who[2], v: b.outdoorWorkers, c: 'var(--heat-3)' },
    { k: t.atlas.who[3], v: b.unhoused, c: 'var(--accent)' },
  ];
  const nearby = sites
    .map((s, j) => ({ s, j, dist: Math.hypot(s.x - d.x, s.y - d.y) * METRES_PER_UNIT }))
    .sort((a, b2) => a.dist - b2.dist)
    .slice(0, 4);
  return (
    <div className="inspector__body">
      <div className="inspector__top">
        <div>
          <p className="t-kicker">{t.kind[d.kind]} · {t.atlas.residents(int(d.population))}</p>
          <h2 className="inspector__name t-display">{d.name}</h2>
        </div>
        <button className="icon-close" onClick={onClear} aria-label={t.atlas.clear}>
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      <dl className="inspector__grid">
        <div><dt className="t-label">{t.atlas.feelsNow}</dt><dd className="t-display t-num">{Math.round(hiNow)}°</dd></div>
        <div><dt className="t-label">{t.atlas.dayPeak(dayLong(day))}</dt><dd className="t-display t-num">{Math.round(dayMaxHI(id, day))}°</dd></div>
        <div>
          <dt className="t-label">{t.atlas.tonight}</dt>
          <dd className={`t-display t-num${night >= NO_RELIEF_HI ? ' is-hot' : ''}`}>{Math.round(night)}°</dd>
          <dd className="inspector__note">{night >= NO_RELIEF_HI ? t.atlas.noRelief : t.atlas.relief}</dd>
        </div>
        <div>
          <dt className="t-label">{t.atlas.coveredNow}</dt>
          <dd className="t-display t-num">{demandNow < 1 ? '—' : pct(cov)}</dd>
          <dd className="inspector__note">{demandNow < 1 ? t.atlas.belowDanger : t.atlas.needN(int(demandNow * (1 - cov)), int(demandNow))}</dd>
        </div>
      </dl>
      <div className="inspector__risk">
        <RiskTag level={level} compact />
        <span>{t.atlas.dangerOn(t.risk.levels[level], dayLong(day))}</span>
      </div>
      <p className="t-subtle inspector__fine">{t.risk.desc[level]}</p>

      <section>
        <h3 className="inspector__h3">{t.atlas.whoTitle(int(d.vulnerable))}</h3>
        <div className="stack" role="img" aria-label={parts.map((p) => `${p.k} ${int(p.v)}`).join(', ')}>
          {parts.map((p) => (
            <span key={p.k} style={{ flexGrow: p.v, background: p.c }} />
          ))}
        </div>
        <ul className="stack__legend">
          {parts.map((p) => (
            <li key={p.k}><span style={{ background: p.c }} />{p.k} <b className="t-num">{int(p.v)}</b></li>
          ))}
        </ul>
        <p className="t-subtle inspector__fine">{t.atlas.whoFine(pct(d.noAcShare), pct(d.canopy), pct(d.impervious))}</p>
      </section>

      <section>
        <h3 className="inspector__h3">{t.atlas.nearbyTitle}</h3>
        <ul className="nearby">
          {nearby.map(({ s, j, dist }) => {
            const win = windowFor(s, effectivePreset(s, plan, day));
            const isOpen = !!op.open[j * HOURS + cursor];
            const st = s.status === 'unavailable' ? 'unavailable' : isOpen ? 'open' : s.status === 'standby' && !win ? 'standby' : 'closed';
            return (
              <li key={s.id}>
                <StatusDot status={st} />
                <button className="nearby__name" onClick={() => onSite(s.id)}>{s.name}</button>
                <span className="t-num t-subtle">{one(dist / 1000)} km</span>
                <span className="nearby__meta">
                  {t.siteType[s.type]} · {s.status === 'unavailable' ? t.atlas.unavailable : win ? `${dayLong(day).slice(0, 3)} ${windowLabel(win[0], win[1])}` : t.atlas.closedToday}
                  {isOpen && <> · <Bar value={op.load[j * HOURS + cursor]} max={s.capacity} tone="cool" label={t.atlas.occupancy(int(op.load[j * HOURS + cursor]), s.capacity)} /></>}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="inspector__foot">
        <div>
          <span className="t-label">{t.atlas.weekWithout}</span>
          <b className="t-display t-num inspector__gap">{int(weekGap)}</b>
        </div>
        <Button variant="primary" iconAfter={<ArrowRight />} onClick={onPlan}>
          {t.atlas.planFor(d.name)}
        </Button>
      </div>
    </div>
  );
}

function DistrictTable({ hour, op, onSelect, selectedId }: { hour: number; op: CoverageResult; onSelect: (id: string) => void; selectedId: string | null }) {
  const t = useT();
  const [sort, setSort] = useState<{ key: 'name' | 'hi' | 'night' | 'vuln' | 'gap'; dir: 1 | -1 }>({ key: 'hi', dir: -1 });
  const dayN = Math.floor(hour / 24);
  const rows = DISTRICTS.map((d, i) => ({ d, hi: FORECAST[d.id].hi[hour], night: nightMinHI(d.id, dayN), vuln: d.vulnerable, gap: op.gap[i * HOURS + hour] })).sort((a, b) => {
    const k = sort.key;
    const va = k === 'name' ? a.d.name : a[k];
    const vb = k === 'name' ? b.d.name : b[k];
    return (va < vb ? -1 : va > vb ? 1 : 0) * sort.dir;
  });
  const th = (key: typeof sort.key, label: string, num = true) => (
    <th scope="col" className={num ? 'num' : ''} aria-sort={sort.key === key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button onClick={() => setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : key === 'name' ? 1 : -1 }))}>
        {label} <span aria-hidden="true">{sort.key === key ? (sort.dir === 1 ? '↑' : '↓') : ''}</span>
      </button>
    </th>
  );
  return (
    <div className="dtable-wrap">
      <table className="dtable">
        <caption className="sr-only">{t.atlas.tableCaption(stamp(hour, true))}</caption>
        <thead>
          <tr>
            {th('name', t.briefing.colPlace, false)}
            {th('hi', t.atlas.colFeels)}
            {th('night', t.atlas.colNight)}
            {th('vuln', t.atlas.colRisk)}
            {th('gap', t.atlas.colWithout)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.d.id} className={r.d.id === selectedId ? 'is-selected' : ''}>
              <th scope="row"><button className="watch__link" onClick={() => onSelect(r.d.id)}>{r.d.name}</button></th>
              <td className="num t-num">{one(r.hi)} °C</td>
              <td className={`num t-num${r.night >= NO_RELIEF_HI ? ' is-hot' : ''}`}>{one(r.night)} °C</td>
              <td className="num t-num">{int(r.vuln)}</td>
              <td className="num t-num">{r.gap < 1 ? '—' : int(r.gap)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
