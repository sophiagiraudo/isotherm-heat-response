import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Search } from 'lucide-react';
import { DISTRICT_BY_ID } from '../data/city';
import type { Site, SiteStatus, SiteType } from '../data/sites';
import { DAYS, HOURS, dayShort, shortStamp, windowLabel, pad2 } from '../lib/time';
import { int, pct } from '../lib/format';
import { useStore } from '../store/store';
import { useOperating } from '../store/derived';
import { baselinePreset, effectivePreset } from '../model/scenario';
import { Button, EmptyState, Segmented, StatusDot, Bar } from '../components/ui/ui';
import { Sheet } from '../components/ui/Dialog';
import { toast } from '../components/ui/Toast';
import { useT } from '../i18n';
import './sites.css';

type SortKey = 'name' | 'capacity' | 'peak' | 'district';

export function Sites() {
  const t = useT();
  const [params, setParams] = useSearchParams();
  const sites = useStore((s) => s.sites);
  const { result: op, plan } = useOperating();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'all' | SiteStatus>('all');
  const [type, setType] = useState<'all' | SiteType>('all');
  const [stepFree, setStepFree] = useState(false);
  const [sort, setSort] = useState<SortKey>('peak');
  const openId = params.get('site');

  const peaks = useMemo(
    () =>
      Object.fromEntries(
        op.sites.map((s, j) => {
          let best = 0, at = 0;
          for (let h = 0; h < HOURS; h++) if (op.load[j * HOURS + h] > best) { best = op.load[j * HOURS + h]; at = h; }
          return [s.id, { load: best, at, share: best / s.capacity }];
        }),
      ),
    [op],
  );

  const rows = sites
    .filter((s) => (status === 'all' || s.status === status) && (type === 'all' || s.type === type) && (!stepFree || s.accessible))
    .filter((s) => !q.trim() || `${s.name} ${DISTRICT_BY_ID[s.districtId].name} ${t.siteType[s.type]}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name);
      if (sort === 'capacity') return b.capacity - a.capacity;
      if (sort === 'district') return DISTRICT_BY_ID[a.districtId].name.localeCompare(DISTRICT_BY_ID[b.districtId].name);
      return (peaks[b.id]?.share ?? 0) - (peaks[a.id]?.share ?? 0);
    });

  const clear = () => { setQ(''); setStatus('all'); setType('all'); setStepFree(false); };
  const open = (id: string | null) => setParams(id ? { site: id } : {}, { replace: true });
  const current = sites.find((s) => s.id === openId) ?? null;

  return (
    <div className="page sites view-enter">
      <header className="viewhead">
        <div>
          <p className="t-kicker">04 · {t.sites.kicker}</p>
          <h1 className="viewhead__title t-display">{t.sites.title}</h1>
        </div>
      </header>

      <div className="filters" role="search">
        <label className="filters__search">
          <Search size={16} aria-hidden="true" />
          <input className="input" type="search" placeholder={t.sites.search} aria-label={t.sites.search} value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <Segmented label={t.sites.status} hideLabel size="sm" value={status} onChange={setStatus} options={[{ value: 'all', label: t.sites.all }, { value: 'open', label: t.siteStatus.open }, { value: 'standby', label: t.siteStatus.standby }, { value: 'unavailable', label: t.siteStatus.unavailable }]} />
        <select className="select filters__sel" aria-label={t.sites.type} value={type} onChange={(e) => setType(e.target.value as SiteType | 'all')}>
          <option value="all">{t.sites.allTypes}</option>
          {(Object.keys(t.siteType) as SiteType[]).map((k) => <option key={k} value={k}>{t.siteType[k]}</option>)}
        </select>
        <label className="check"><input type="checkbox" checked={stepFree} onChange={(e) => setStepFree(e.target.checked)} /> {t.sites.accessible}</label>
        <label className="filters__sort">
          <span className="t-label">{t.sites.sort}</span>
          <select className="select filters__sel" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
            {(Object.keys(t.sites.sorts) as SortKey[]).map((k) => <option key={k} value={k}>{t.sites.sorts[k]}</option>)}
          </select>
        </label>
      </div>
      <p className="t-subtle sites__count" aria-live="polite">{t.sites.count(rows.length, sites.length)}</p>

      {rows.length === 0 ? (
        <EmptyState title={t.sites.none} action={<Button onClick={clear}>{t.sites.clear}</Button>} />
      ) : (
        <div className="dtable-wrap">
          <table className="stable">
            <thead>
              <tr>
                <th scope="col">{t.sites.colName}</th>
                <th scope="col">{t.sites.colPlace}</th>
                <th scope="col">{t.sites.colHours}</th>
                <th scope="col" className="num">{t.sites.colCap}</th>
                <th scope="col">{t.sites.colPeak}</th>
                <th scope="col">{t.sites.colStatus}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => {
                const pk = peaks[s.id];
                return (
                  <tr key={s.id}>
                    <th scope="row">
                      <button className="stable__name" onClick={() => open(s.id)}>{s.name}</button>
                      <span className="stable__type">{t.siteType[s.type]}</span>
                    </th>
                    <td>{DISTRICT_BY_ID[s.districtId].name}</td>
                    <td className="t-num">{windowLabel(s.open, s.close)}</td>
                    <td className="num t-num">{int(s.capacity)}</td>
                    <td>
                      {pk && pk.load > 0 ? (
                        <span className="stable__peak">
                          <Bar value={pk.load} max={s.capacity} tone={pk.share >= 0.99 ? 'heat' : 'cool'} />
                          <span className="t-num">{pk.share >= 0.99 ? t.sites.full : pct(pk.share)}</span>
                          <span className="t-subtle">{shortStamp(pk.at)}</span>
                        </span>
                      ) : '—'}
                    </td>
                    <td><span className="stable__status"><StatusDot status={s.status} />{t.siteStatus[s.status]}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {current && <SiteSheet key={current.id} site={current} onClose={() => open(null)} plan={plan} load={op.load.subarray(op.sites.findIndex((x) => x.id === current.id) * HOURS, (op.sites.findIndex((x) => x.id === current.id) + 1) * HOURS)} />}
    </div>
  );
}

function SiteSheet({ site, onClose, plan, load }: { site: Site; onClose: () => void; plan: ReturnType<typeof useOperating>['plan']; load: Float32Array }) {
  const t = useT();
  const { updateSite, restoreSite } = useStore.getState();
  const [form, setForm] = useState({ status: site.status, note: site.note ?? '', open: site.open, close: site.close, capacity: String(site.capacity), accessible: site.accessible });
  const hoursBad = form.close <= form.open;
  const cap = Number(form.capacity);
  const capBad = !Number.isFinite(cap) || cap < 10 || cap > 2000;
  const extra = Array.from({ length: DAYS }, (_, d) => d).filter((d) => effectivePreset(site, plan, d) !== baselinePreset(site));
  const maxLoad = Math.max(site.capacity, ...load);

  const save = () => {
    if (hoursBad || capBad) return;
    const prev = updateSite(site.id, { status: form.status, note: form.status === 'unavailable' ? form.note.trim() || undefined : undefined, open: form.open, close: form.close, capacity: Math.round(cap), accessible: form.accessible });
    onClose();
    if (prev) toast({ message: t.sites.saved(site.name), detail: t.sites.savedDetail, action: { label: t.sites.undo, run: () => { restoreSite(prev); toast({ message: t.sites.undone }); } } });
  };

  return (
    <Sheet
      open
      onOpenChange={(o) => !o && onClose()}
      title={site.name}
      kicker={t.sites.detailKicker(t.siteType[site.type], DISTRICT_BY_ID[site.districtId].name)}
      footer={<><Button variant="ghost" onClick={onClose}>{t.sites.close}</Button><Button variant="primary" onClick={save} disabled={hoursBad || capBad}>{t.sites.save}</Button></>}
    >
      <Segmented label={t.sites.statusLabel} value={form.status} onChange={(v) => setForm({ ...form, status: v })} options={[{ value: 'open', label: t.siteStatus.open }, { value: 'standby', label: t.siteStatus.standby }, { value: 'unavailable', label: t.siteStatus.unavailable }]} />
      {form.status === 'unavailable' && (
        <label className="field">
          <span className="field__label">{t.sites.note}</span>
          <input className="input" value={t.seedNotes[form.note] ?? form.note} placeholder={t.sites.notePlaceholder} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        </label>
      )}
      <div className="sheet__row">
        <label className="field">
          <span className="field__label">{t.sites.opens}</span>
          <select className="select" value={form.open} onChange={(e) => setForm({ ...form, open: +e.target.value })} aria-invalid={hoursBad}>
            {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{pad2(h)}:00</option>)}
          </select>
        </label>
        <label className="field">
          <span className="field__label">{t.sites.closes}</span>
          <select className="select" value={form.close} onChange={(e) => setForm({ ...form, close: +e.target.value })} aria-invalid={hoursBad} aria-describedby={hoursBad ? 'hours-err' : undefined}>
            {Array.from({ length: 24 }, (_, h) => h + 1).map((h) => <option key={h} value={h}>{pad2(h % 24)}:00</option>)}
          </select>
        </label>
        <label className="field">
          <span className="field__label">{t.sites.capLabel}</span>
          <input className="input" inputMode="numeric" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value.replace(/[^\d]/g, '') })} aria-invalid={capBad} aria-describedby={capBad ? 'cap-err' : undefined} />
        </label>
      </div>
      {hoursBad && <p id="hours-err" className="field__error" role="alert">{t.sites.hoursError}</p>}
      {capBad && <p id="cap-err" className="field__error" role="alert">{t.sites.capError}</p>}
      <label className="check"><input type="checkbox" checked={form.accessible} onChange={(e) => setForm({ ...form, accessible: e.target.checked })} /> {t.sites.stepFree}</label>

      <section>
        <h3 className="sheet__h3">{t.sites.planDays}</h3>
        <p className="t-subtle">{extra.length ? extra.map((d) => `${dayShort(d)}: ${t.planner.presets[effectivePreset(site, plan, d)]}`).join(' · ') : t.sites.noPlanDays}</p>
      </section>
      <section>
        <h3 className="sheet__h3">{t.sites.loadTitle}</h3>
        <svg className="loadchart" viewBox={`0 0 ${HOURS} 40`} preserveAspectRatio="none" role="img" aria-label={t.sites.loadTitle}>
          <line x1="0" x2={HOURS} y1={40 - (site.capacity / maxLoad) * 38} y2={40 - (site.capacity / maxLoad) * 38} className="loadchart__cap" vectorEffect="non-scaling-stroke" />
          {Array.from(load, (v, h) => (v > 0 ? <rect key={h} x={h} width={0.85} y={40 - (v / maxLoad) * 38} height={(v / maxLoad) * 38} className={v >= site.capacity - 0.5 ? 'is-full' : ''} /> : null))}
        </svg>
        <div className="loadchart__days">{Array.from({ length: DAYS }, (_, d) => <span key={d}>{dayShort(d)}</span>)}</div>
      </section>
    </Sheet>
  );
}
