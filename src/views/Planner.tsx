import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Copy, Pencil, Plus, Trash2, Check } from 'lucide-react';
import { DISTRICTS, DISTRICT_BY_ID } from '../data/city';
import { cityRisk } from '../data/forecast';
import { TEAMS, type Site } from '../data/sites';
import { DAYS, HOURS, dayLong, dayShort, stamp, windowLabel } from '../lib/time';
import { int, pct, signed } from '../lib/format';
import { useStore, getActiveScenario } from '../store/store';
import { useBaseline, useDraft, useScenarioCoverage } from '../store/derived';
import { PRESETS, baselinePreset, diffFromBaseline, effectivePreset, windowFor, type Preset } from '../model/scenario';
import { worstHour } from '../model/briefing';
import { CityMap, MapLegend } from '../components/map/CityMap';
import { HourTrack } from '../components/time/HourTrack';
import { Button, EmptyState, Stat } from '../components/ui/ui';
import { Modal } from '../components/ui/Dialog';
import { toast } from '../components/ui/Toast';
import { useT } from '../i18n';
import './planner.css';

export function Planner() {
  const t = useT();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const focus = params.get('focus');
  const sites = useStore((s) => s.sites);
  const scenarios = useStore((s) => s.scenarios);
  const cursor = useStore((s) => s.cursor);
  const active = useStore(getActiveScenario);
  const draft = useDraft();
  const st = useStore.getState();
  const baseline = useBaseline();
  const cov = useScenarioCoverage(draft);
  const [hoverSite, setHoverSite] = useState<string | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmActivate, setConfirmActivate] = useState(false);

  const changes = useMemo(() => (draft ? diffFromBaseline(sites, draft) : []), [sites, draft]);
  const baseWorst = useMemo(() => worstHour(baseline), [baseline]);
  const worst = useMemo(() => (cov ? worstHour(cov) : baseWorst), [cov, baseWorst]);

  // Neighbourhoods ranked by uncovered person-hours per day, for team pickers.
  const ranked = useMemo(() => {
    const r = cov ?? baseline;
    return Array.from({ length: DAYS }, (_, d) =>
      DISTRICTS.map((dist, i) => {
        let g = 0;
        for (let h = d * 24 + 9; h < d * 24 + 21; h++) g += r.gap[i * HOURS + h];
        return { id: dist.id, name: dist.name, g };
      }).sort((a, b) => b.g - a.g),
    );
  }, [cov, baseline]);

  if (!draft || !cov) {
    return (
      <div className="page view-enter">
        <Head />
        <EmptyState title={t.planner.emptyTitle} action={<Button variant="primary" icon={<Plus />} onClick={() => st.createScenario()}>{t.planner.create}</Button>}>
          {t.planner.emptyBody}
        </EmptyState>
      </div>
    );
  }

  const isActive = active?.id === draft.id;
  const sortedSites = [...sites].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
  function rank(s: Site) {
    return s.status === 'open' ? 0 : s.status === 'standby' ? 1 : 2;
  }

  const describe = (c: (typeof changes)[number]) => {
    if (c.kind === 'site') {
      const s = sites.find((x) => x.id === c.id)!;
      return t.planner.siteChange(s.name, dayShort(c.day), t.planner.presets[c.from as Preset], t.planner.presets[c.to as Preset]);
    }
    const team = TEAMS.find((x) => x.id === c.id)!;
    return t.planner.teamChange(team.name, dayShort(c.day), DISTRICT_BY_ID[c.to]?.name ?? c.to);
  };

  const doActivate = () => {
    st.activate(draft.id, {
      metrics: { gap: cov.totalGap, baselineGap: baseline.totalGap, staffHours: cov.staffHours, baselineStaffHours: baseline.staffHours, changes: changes.length },
    });
    setConfirmActivate(false);
    toast({ message: t.planner.activated(draft.name), detail: t.planner.activatedDetail, action: { label: t.planner.seeLog, run: () => nav('/log') } });
  };

  return (
    <div className="page planner view-enter">
      <Head />

      <div className="planbar">
        <label className="planbar__pick">
          <span className="t-label">{t.planner.plan}</span>
          {renaming ? (
            <form
              className="planbar__rename"
              onSubmit={(e) => {
                e.preventDefault();
                st.renameScenario(draft.id, name);
                setRenaming(false);
              }}
            >
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} aria-label={t.planner.nameLabel} autoFocus maxLength={60} />
              <Button type="submit" size="sm" variant="primary" icon={<Check />}>{t.planner.save}</Button>
            </form>
          ) : (
            <select className="select planbar__select" value={draft.id} onChange={(e) => st.openScenario(e.target.value)}>
              {scenarios.map((s) => (
                <option key={s.id} value={s.id}>{s.name}{s.id === active?.id ? ` · ${t.planner.active}` : ''}</option>
              ))}
            </select>
          )}
        </label>
        <div className="planbar__actions">
          <Button size="sm" variant="ghost" icon={<Pencil />} onClick={() => { setName(draft.name); setRenaming(true); }}>{t.planner.rename}</Button>
          <Button size="sm" variant="ghost" icon={<Copy />} onClick={() => st.createScenario(undefined, draft)}>{t.planner.duplicate}</Button>
          <Button size="sm" variant="ghost" icon={<Plus />} onClick={() => st.createScenario()}>{t.planner.newPlan}</Button>
          <Button size="sm" variant="ghost" icon={<Trash2 />} onClick={() => setConfirmDelete(true)}>{t.planner.delete}</Button>
        </div>
      </div>

      <section className="planner__metrics" aria-label={t.planner.title}>
        <Stat size="lg" label={t.planner.worst} value={int(worst.people)} unit={t.planner.worstUnit} delta={t.planner.vsNone(signed(worst.people - baseWorst.people, int))} deltaTone={worst.people < baseWorst.people - 0.5 ? 'good' : 'neutral'} />
        <Stat label={t.planner.hours} value={int(cov.totalGap)} delta={`${t.planner.vsNone(signed(cov.totalGap - baseline.totalGap, int))} (${pct((baseline.totalGap - cov.totalGap) / baseline.totalGap)})`} deltaTone={cov.totalGap < baseline.totalGap - 0.5 ? 'good' : 'neutral'} />
        <Stat label={t.planner.staff} value={int(cov.staffHours)} delta={t.planner.vsNone(signed(cov.staffHours - baseline.staffHours, int))} deltaTone={cov.staffHours > baseline.staffHours ? 'bad' : 'neutral'} />
        <p className="sr-only" aria-live="polite">{t.planner.live(int(worst.people), int(cov.totalGap))}</p>
      </section>

      <section className="planner__ribbon" aria-labelledby="ribbon-title">
        <div className="planner__ribbon-head">
          <h2 id="ribbon-title" className="planner__h2">{t.planner.ribbonTitle}</h2>
          <ul className="ribbon-key">
            <li><span className="ribbon-key__plan" />{t.planner.ribbonLegend[0]}</li>
            <li><span className="ribbon-key__none" />{t.planner.ribbonLegend[1]}</li>
          </ul>
        </div>
        <HourTrack
          series={[
            { id: 'plan', values: cov.gapByHour, kind: 'area', label: t.planner.ribbonLegend[0] },
            { id: 'none', values: baseline.gapByHour, kind: 'ghost', label: t.planner.ribbonLegend[1] },
          ]}
          yMax={Math.max(...baseline.gapByHour) * 1.05}
          label={t.planner.ribbonAria}
          valueText={(h) => `${stamp(h, true)}. ${t.planner.ribbonTip(int(cov.gapByHour[h]), int(baseline.gapByHour[h]))}`}
          tooltip={(h) => <span>{t.planner.ribbonTip(int(cov.gapByHour[h]), int(baseline.gapByHour[h]))}</span>}
          dayRisk={Array.from({ length: DAYS }, (_, d) => cityRisk(d))}
        />
      </section>

      <div className="planner__grid">
        <div className="planner__main">
          <section aria-labelledby="loom-title">
            <h2 id="loom-title" className="planner__h2">{t.planner.loomTitle}</h2>
            <p className="planner__help t-subtle">{t.planner.loomHelp}</p>
            <Loom
              sites={sortedSites}
              schedule={draft.schedule}
              onSet={(siteId, day, p) => st.setPreset(draft.id, siteId, day, p)}
              onHover={setHoverSite}
            />
          </section>

          <section aria-labelledby="teams-title" className="teams">
            <h2 id="teams-title" className="planner__h2">{t.planner.teamsTitle}</h2>
            <p className="planner__help t-subtle">{t.planner.teamsHelp}</p>
            <div className="loom-wrap">
              <table className="loom loom--teams">
                <thead>
                  <tr>
                    <th scope="col"><span className="sr-only">{t.planner.teamsTitle}</span></th>
                    {Array.from({ length: DAYS }, (_, d) => (
                      <th key={d} scope="col" className="loom__day"><span className="loom__risk" style={{ background: `var(--risk-${cityRisk(d)})` }} />{dayShort(d)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {TEAMS.map((team) => (
                    <tr key={team.id}>
                      <th scope="row" className="loom__site"><span className="loom__name">{team.name}</span></th>
                      {Array.from({ length: DAYS }, (_, d) => {
                        const v = draft.outreach[team.id]?.[d] ?? '';
                        return (
                          <td key={d}>
                            <select
                              className={`select teams__select${v ? ' is-set' : ''}`}
                              value={v}
                              aria-label={t.planner.teamAria(team.name, dayLong(d))}
                              onChange={(e) => st.assignTeam(draft.id, team.id, d, e.target.value || null)}
                            >
                              <option value="">{t.planner.unassigned}</option>
                              {ranked[d].map((r) => (
                                <option key={r.id} value={r.id}>{r.name}{r.g >= 1 ? ` (${int(r.g)})` : ''}</option>
                              ))}
                            </select>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <aside className="planner__side">
          <h2 className="planner__h2">{t.planner.mapTitle(stamp(cursor))}</h2>
          <CityMap layer="gap" hour={cursor} coverage={cov} sites={sites} selectedId={focus} focusSiteId={hoverSite} contours={false} labels={focus ? 'selected' : 'none'} title={t.planner.mapTitle(stamp(cursor, true))} />
          <MapLegend layer="gap" />
          <div className="changes">
            <h3 className="changes__title">{t.planner.changesTitle(changes.length)}</h3>
            {changes.length === 0 ? (
              <p className="t-subtle">{t.planner.noChanges}</p>
            ) : (
              <ul className="changes__list">
                {changes.slice(0, 12).map((c, i) => <li key={i}>{describe(c)}</li>)}
                {changes.length > 12 && <li className="t-subtle">+ {changes.length - 12}</li>}
              </ul>
            )}
            <Button variant={isActive ? 'secondary' : 'accent'} disabled={isActive || changes.length === 0} onClick={() => setConfirmActivate(true)}>
              {isActive ? t.planner.active : t.planner.activate}
            </Button>
          </div>
        </aside>
      </div>

      <Modal
        open={confirmActivate}
        onOpenChange={setConfirmActivate}
        title={t.planner.activateTitle(draft.name)}
        description={<>{t.planner.activateBody} {active && active.id !== draft.id && <b>{t.planner.replaces(active.name)}</b>}</>}
        footer={<><Button variant="ghost" onClick={() => setConfirmActivate(false)}>{t.shell.cancel}</Button><Button variant="accent" onClick={doActivate}>{t.planner.confirm}</Button></>}
      >
        <ul className="changes__list">{changes.slice(0, 10).map((c, i) => <li key={i}>{describe(c)}</li>)}</ul>
      </Modal>
      <Modal
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t.planner.deleteTitle(draft.name)}
        description={t.planner.deleteBody}
        footer={<><Button variant="ghost" onClick={() => setConfirmDelete(false)}>{t.shell.cancel}</Button><Button variant="accent" onClick={() => { st.deleteScenario(draft.id); setConfirmDelete(false); }}>{t.planner.delete}</Button></>}
      />
    </div>
  );
}

function Head() {
  const t = useT();
  return (
    <header className="viewhead">
      <div>
        <p className="t-kicker">03 · {t.planner.kicker}</p>
        <h1 className="viewhead__title t-display">{t.planner.title}</h1>
        <p className="viewhead__dek">{t.planner.dek}</p>
      </div>
    </header>
  );
}

/** Sites × days grid. Each cell cycles a preset; arrow keys move focus (roving tabindex). */
function Loom({ sites, schedule, onSet, onHover }: { sites: Site[]; schedule: Record<string, Preset[]>; onSet: (siteId: string, day: number, p: Preset) => void; onHover: (id: string | null) => void }) {
  const t = useT();
  const [pos, setPos] = useState({ r: 0, c: 0 });
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (r: number, c: number) => {
    const nr = Math.max(0, Math.min(sites.length - 1, r));
    const nc = Math.max(0, Math.min(DAYS - 1, c));
    setPos({ r: nr, c: nc });
    refs.current[nr * DAYS + nc]?.focus();
  };
  const onKey = (e: KeyboardEvent, r: number, c: number, s: Site, p: Preset) => {
    const k = e.key;
    if (k === 'ArrowRight') move(r, c + 1);
    else if (k === 'ArrowLeft') move(r, c - 1);
    else if (k === 'ArrowDown') move(r + 1, c);
    else if (k === 'ArrowUp') move(r - 1, c);
    else if (['0', '1', '2', '3'].includes(k) && s.status !== 'unavailable') onSet(s.id, c, PRESETS[+k]);
    else if ((k === 'Enter' || k === ' ') && s.status !== 'unavailable') onSet(s.id, c, PRESETS[(PRESETS.indexOf(p) + 1) % PRESETS.length]);
    else return;
    e.preventDefault();
  };
  return (
    <div className="loom-wrap">
      <table className="loom" role="grid" aria-label={t.planner.loomTitle}>
        <thead>
          <tr>
            <th scope="col"><span className="sr-only">{t.planner.loomTitle}</span></th>
            {Array.from({ length: DAYS }, (_, d) => (
              <th key={d} scope="col" className="loom__day"><span className="loom__risk" style={{ background: `var(--risk-${cityRisk(d)})` }} />{dayShort(d)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sites.map((s, r) => (
            <tr key={s.id} onMouseEnter={() => onHover(s.id)} onMouseLeave={() => onHover(null)} className={s.status === 'unavailable' ? 'is-off' : ''}>
              <th scope="row" className="loom__site">
                <span className="loom__name">{s.name}</span>
                <span className="loom__meta">{s.status === 'unavailable' ? t.planner.outOfService : `${t.siteType[s.type]} · ${t.planner.capacity(s.capacity)}`}</span>
              </th>
              {Array.from({ length: DAYS }, (_, c) => {
                const p = effectivePreset(s, { schedule } as never, c);
                const base = baselinePreset(s);
                const win = windowFor(s, p);
                const changed = s.status !== 'unavailable' && p !== base;
                return (
                  <td key={c}>
                    <button
                      ref={(el) => { refs.current[r * DAYS + c] = el; }}
                      className={`loom__cell is-${p}${changed ? ' is-changed' : ''}`}
                      tabIndex={pos.r === r && pos.c === c ? 0 : -1}
                      disabled={s.status === 'unavailable'}
                      aria-label={t.planner.cellAria(s.name, dayLong(c), t.planner.presets[p]) + (changed ? ` (${t.planner.changed})` : '')}
                      title={`${t.planner.presets[p]}${win ? ` · ${windowLabel(win[0], win[1])}` : ''}`}
                      onFocus={() => { setPos({ r, c }); onHover(s.id); }}
                      onClick={() => onSet(s.id, c, PRESETS[(PRESETS.indexOf(p) + 1) % PRESETS.length])}
                      onKeyDown={(e) => onKey(e, r, c, s, p)}
                    >
                      <span className="loom__bar" aria-hidden="true">
                        {win && <span style={{ left: `${(win[0] / 24) * 100}%`, width: `${((win[1] - win[0]) / 24) * 100}%` }} />}
                      </span>
                      <span className="loom__label">{t.planner.presetShort[p]}</span>
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
