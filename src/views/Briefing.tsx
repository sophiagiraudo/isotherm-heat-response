import { useMemo } from 'react';
import { useNavigate } from 'react-router';
import { ArrowRight, ArrowUpRight, Info } from 'lucide-react';
import { DISTRICTS } from '../data/city';
import { dayMaxHI, nightMinHI, riskLevel, NO_RELIEF_HI, type RiskLevel } from '../data/forecast';
import { TEAMS } from '../data/sites';
import { FIRST_DATE, dayList, dayLong, dayOf, dayShort, shortStamp } from '../lib/time';
import { friendly, int, pct } from '../lib/format';
import { useStore } from '../store/store';
import { useBaseline, useOperating } from '../store/derived';
import { HOURS } from '../lib/time';
import { headline, hottestDistrict, nightShare, outreachUnassigned, standbyOpportunities, weekSummary, worstHour } from '../model/briefing';
import { CityMap, MapLegend } from '../components/map/CityMap';
import { Button, RiskTag, Bar, Tip } from '../components/ui/ui';
import { toast } from '../components/ui/Toast';
import { useLang, useT } from '../i18n';
import './briefing.css';

function Intro() {
  const t = useT();
  const nav = useNavigate();
  const setIntroSeen = useLang((s) => s.setIntroSeen);
  const links = ['/atlas', '/planner', '/log'];
  return (
    <section className="intro" aria-labelledby="intro-title">
      <div className="intro__main">
        <h2 id="intro-title" className="intro__title t-display">{t.intro.title}</h2>
        <p className="intro__body">{t.intro.body}</p>
      </div>
      <ol className="intro__steps">
        {t.intro.steps.map((s, i) => (
          <li key={s.title}>
            <span className="intro__n t-display">{i + 1}</span>
            <div>
              <button className="intro__step-title" onClick={() => nav(links[i])}>{s.title}</button>
              <p>{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="intro__foot">
        <span className="t-subtle">{t.intro.demo}</span>
        <div className="intro__actions">
          <Button variant="ghost" onClick={() => setIntroSeen(true)}>{t.intro.ok}</Button>
          <Button variant="primary" iconAfter={<ArrowRight />} onClick={() => { setIntroSeen(true); nav('/atlas'); }}>
            {t.intro.start}
          </Button>
        </div>
      </div>
    </section>
  );
}

export function Briefing() {
  const t = useT();
  const nav = useNavigate();
  const introSeen = useLang((s) => s.introSeen);
  const setIntroSeen = useLang((s) => s.setIntroSeen);
  const cursor = useStore((s) => s.cursor);
  const sites = useStore((s) => s.sites);
  const { setCursor, selectDistrict, createScenario, setPresetRange, openScenario } = useStore.getState();
  const { result: op, plan } = useOperating();
  const baseline = useBaseline();
  const week = useMemo(() => weekSummary(op), [op]);
  const head = useMemo(() => headline(week), [week]);
  const worst = useMemo(() => worstHour(op), [op]);
  const day = dayOf(cursor);
  const hot = hottestDistrict(head.peak.day);

  const watch = useMemo(() => {
    return DISTRICTS.map((d, i) => {
      let gap = 0, peak = 0;
      for (let h = day * 24; h < day * 24 + 24; h++) {
        const g = op.gap[i * HOURS + h];
        gap += g;
        peak = Math.max(peak, g);
      }
      return { d, i, gap, peak, risk: riskLevel(d.id, day), max: dayMaxHI(d.id, day), night: nightMinHI(d.id, day) };
    })
      .sort((a, b) => b.gap - a.gap || b.max - a.max)
      .slice(0, 8);
  }, [op, day]);
  const maxPeak = Math.max(1, ...watch.map((w) => w.peak));

  const opportunities = useMemo(() => standbyOpportunities(sites, plan, op).slice(0, 2), [sites, plan, op]);
  const nightPct = nightShare(op);
  const unassigned = outreachUnassigned(plan);
  const unavailable = sites.filter((s) => s.status === 'unavailable');
  const reduction = baseline.totalGap - op.totalGap;

  const startPlan = (name: string, apply?: (id: string) => void) => {
    const id = plan ? createScenario(t.briefing.planNames.revised(plan.name), plan) : createScenario(name);
    apply?.(id);
    openScenario(id);
    nav('/planner');
    toast({ message: t.briefing.created(useStore.getState().scenarios.find((s) => s.id === id)?.name ?? name), detail: t.briefing.createdDetail });
  };

  return (
    <div className="page briefing view-enter">
      {!introSeen && <Intro />}

      <section className="lede" aria-labelledby="lede-title">
        <p className="t-kicker lede__kicker">
          {t.briefing.kicker}
          {introSeen && (
            <button className="lede__what" onClick={() => setIntroSeen(false)}>
              <Info size={14} aria-hidden="true" /> {t.intro.show}
            </button>
          )}
        </p>
        <h1 id="lede-title" className="lede__title t-display">{t.briefing.headline(dayLong(head.peak.day), head.hotNights, DISTRICTS.length)}</h1>
        <p className="lede__dek">{t.briefing.dek(Math.round(head.peak.maxHI), hot.name, dayLong(head.peak.day))}</p>

        <div className="keyfig" aria-labelledby="keyfig-label">
          <p className="keyfig__context">{plan ? t.briefing.withPlan(plan.name) : t.briefing.withoutPlan}</p>
          <div className="keyfig__num t-display t-num">{friendly(worst.people)}</div>
          <p id="keyfig-label" className="keyfig__label">{t.metric.peakPeople}</p>
          <p className="keyfig__when t-subtle">{t.metric.peakPeopleLong} · {shortStamp(worst.hour)}</p>
          <div className="keyfig__hours">
            <span>
              <b className="t-num">{int(op.totalGap)}</b> {t.metric.hours}
            </span>
            <Tip content={t.metric.hoursExplain}>
              <button className="keyfig__info" aria-label={t.metric.hoursExplain}>
                <Info size={14} aria-hidden="true" />
              </button>
            </Tip>
            {plan && reduction > 0 && <span className="keyfig__delta">{t.briefing.vsBaseline(pct(reduction / baseline.totalGap))}</span>}
          </div>
          <Button variant="primary" iconAfter={<ArrowRight />} onClick={() => nav('/planner')}>
            {plan ? t.briefing.ctaReview : t.briefing.cta}
          </Button>
        </div>
      </section>

      <section aria-labelledby="week-title" className="week">
        <h2 id="week-title" className="week__title">{t.briefing.weekTitle}</h2>
        <ol className="week__strip">
          {week.map((w) => {
            const sel = w.day === day;
            return (
              <li key={w.day}>
                <button
                  className={`week__day${sel ? ' is-selected' : ''}`}
                  aria-pressed={sel}
                  onClick={() => setCursor(w.peakHour)}
                  aria-label={t.briefing.dayAria(dayLong(w.day), t.risk.levels[w.risk], Math.round(w.maxHI), w.noRelief)}
                >
                  <span className="week__band" style={{ background: `var(--risk-${w.risk})` }} data-level={w.risk} />
                  <span className="week__date">
                    {dayShort(w.day)} {FIRST_DATE + w.day}
                    {w.day === 0 && <em> · {t.today}</em>}
                  </span>
                  <span className="week__temp t-display t-num">{Math.round(w.maxHI)}°</span>
                  <RiskTag level={w.risk} />
                  <span className="week__meta">{w.noRelief ? t.briefing.hotNights(w.noRelief) : t.briefing.coolNights}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      <div className="briefing__grid">
        <section aria-labelledby="day-title" className="briefing__map">
          <div className="section-head">
            <h2 id="day-title">{t.briefing.mapTitle(dayLong(day))}</h2>
            <span className="t-subtle section-head__hint">{t.briefing.mapHint}</span>
          </div>
          <CityMap
            layer="risk"
            hour={cursor}
            coverage={op}
            sites={sites}
            contours={false}
            labels="none"
            title={t.briefing.mapAria(dayLong(day))}
            onSelect={(id) => {
              selectDistrict(id);
              nav(`/atlas?d=${id}`);
            }}
          />
          <div className="briefing__legend">
            <MapLegend layer="risk" />
            <Button size="sm" variant="ghost" iconAfter={<ArrowUpRight />} onClick={() => nav('/atlas')}>
              {t.briefing.openMap}
            </Button>
          </div>
        </section>

        <section aria-labelledby="watch-title" className="briefing__watch">
          <div className="section-head">
            <h2 id="watch-title">{t.briefing.watchTitle}</h2>
          </div>
          <p className="t-subtle briefing__sub">{t.briefing.watchHint(dayLong(day))}</p>
          <table className="watch">
            <caption className="sr-only">{t.briefing.watchCaption(dayLong(day))}</caption>
            <thead>
              <tr>
                <th scope="col">{t.briefing.colPlace}</th>
                <th scope="col">{t.briefing.colDanger}</th>
                <th scope="col" className="num">{t.briefing.colPeak}</th>
                <th scope="col" className="num">{t.briefing.colNight}</th>
                <th scope="col" className="num">{t.briefing.colWithout}</th>
              </tr>
            </thead>
            <tbody>
              {watch.map((w) => (
                <tr key={w.d.id}>
                  <th scope="row">
                    <button className="watch__link" onClick={() => { selectDistrict(w.d.id); nav(`/atlas?d=${w.d.id}`); }}>
                      {w.d.name}
                    </button>
                  </th>
                  <td><RiskTag level={w.risk as RiskLevel} compact /></td>
                  <td className="num t-num">{Math.round(w.max)}°</td>
                  <td className={`num t-num${w.night >= NO_RELIEF_HI ? ' is-hot' : ''}`}>{Math.round(w.night)}°</td>
                  <td className="num">
                    <span className="watch__gap">
                      <Bar value={w.peak} max={maxPeak} />
                      <span className="t-num">{w.peak < 1 ? '—' : int(w.peak)}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="t-subtle briefing__fine">{t.briefing.watchNote(NO_RELIEF_HI)}</p>
        </section>
      </div>

      <section aria-labelledby="decisions-title" className="decisions">
        <div className="section-head">
          <h2 id="decisions-title">{t.briefing.decisionsTitle}</h2>
          <span className="t-subtle section-head__hint">{t.briefing.decisionsHint}</span>
        </div>
        <ol className="decisions__list">
          {nightPct > 0.2 && (
            <li>
              <p>{t.briefing.dNight(pct(nightPct))}</p>
              <Button size="sm" variant="secondary" onClick={() => startPlan(t.briefing.planNames.night)}>
                {t.briefing.dNightAction}
              </Button>
            </li>
          )}
          {opportunities.map((o) => (
            <li key={o.site.id}>
              <p>{t.briefing.dStandby(o.site.name, dayList(o.days, true).toLowerCase(), friendly(o.reduction))}</p>
              <Button size="sm" variant="secondary" onClick={() => startPlan(t.briefing.planNames.open(o.site.name), (id) => setPresetRange(id, o.site.id, o.days, o.preset))}>
                {t.briefing.dStandbyAction}
              </Button>
            </li>
          ))}
          {unassigned.length > 0 && (
            <li>
              <p>{t.briefing.dTeams(dayList(unassigned, true).toLowerCase(), TEAMS.length)}</p>
              <Button size="sm" variant="secondary" onClick={() => startPlan(t.briefing.planNames.teams)}>
                {t.briefing.dTeamsAction}
              </Button>
            </li>
          )}
          {unavailable.map((s) => (
            <li key={s.id}>
              <p>{t.briefing.dUnavailable(s.name, s.note ? (t.seedNotes[s.note] ?? s.note).toLowerCase() : '')}</p>
              <Button size="sm" variant="ghost" onClick={() => nav(`/sites?site=${s.id}`)}>
                {t.briefing.dUnavailableAction}
              </Button>
            </li>
          ))}
        </ol>
      </section>

      <p className="briefing__method t-subtle">{t.briefing.method}</p>
    </div>
  );
}
