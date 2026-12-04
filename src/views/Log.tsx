import { useNavigate } from 'react-router';
import { Download, Printer } from 'lucide-react';
import { useStore, getActiveScenario, type LogEntry } from '../store/store';
import { useOperating } from '../store/derived';
import { worstHour } from '../model/briefing';
import { int, pct } from '../lib/format';
import { Button, EmptyState } from '../components/ui/ui';
import { toast } from '../components/ui/Toast';
import { useT } from '../i18n';
import './log.css';

function download(entry: LogEntry) {
  const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), note: 'Isotherm demo — simulated data for the fictional city of Port Calder', entry }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `isotherm-${(entry.snapshot?.name ?? 'plan').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function Log() {
  const t = useT();
  const nav = useNavigate();
  const log = useStore((s) => s.log);
  const plan = useStore(getActiveScenario);
  const { deactivate, openScenario } = useStore.getState();
  const { result } = useOperating();
  const fmt = new Intl.DateTimeFormat(t.locale, { dateStyle: 'medium', timeStyle: 'short' });
  const activation = plan ? log.find((e) => e.kind === 'activated' && e.scenarioId === plan.id) : undefined;

  return (
    <div className="page log view-enter">
      <header className="viewhead">
        <div>
          <p className="t-kicker">05 · {t.log.kicker}</p>
          <h1 className="viewhead__title t-display">{t.log.title}</h1>
        </div>
      </header>

      {plan && (
        <section className="activeplan" aria-labelledby="active-title">
          <div>
            <p className="t-kicker" id="active-title">{t.log.activeTitle}</p>
            <h2 className="activeplan__name t-display">{plan.name}</h2>
            {activation && <p className="t-subtle">{t.log.since(fmt.format(activation.at))}</p>}
            <p className="activeplan__now">{t.log.metrics(int(worstHour(result).people), int(result.totalGap), activation?.metrics ? pct(1 - activation.metrics.gap / activation.metrics.baselineGap) : '—')}</p>
          </div>
          <div className="activeplan__actions">
            <Button size="sm" onClick={() => { openScenario(plan.id); nav('/planner'); }}>{t.log.openPlan}</Button>
            {activation && <Button size="sm" icon={<Download />} onClick={() => download(activation)}>{t.log.export}</Button>}
            <Button size="sm" icon={<Printer />} onClick={() => window.print()}>{t.log.print}</Button>
            <Button size="sm" variant="danger" onClick={() => { deactivate(); toast({ message: t.log.deactivated, detail: t.log.deactivatedDetail }); }}>{t.log.deactivate}</Button>
          </div>
        </section>
      )}

      {log.length === 0 ? (
        <EmptyState title={t.log.emptyTitle} action={<Button variant="primary" onClick={() => nav('/planner')}>{t.log.goPlan}</Button>}>
          {t.log.emptyBody}
        </EmptyState>
      ) : (
        <ol className="timeline">
          {log.map((e) => (
            <li key={e.id} className={`timeline__item is-${e.kind}`}>
              <time className="timeline__time t-num" dateTime={new Date(e.at).toISOString()}>{fmt.format(e.at)}</time>
              <div className="timeline__body">
                <span className="timeline__kind">{t.log.kinds[e.kind]}</span>
                <h3 className="timeline__title">{e.snapshot?.name ?? e.title.replace(/ (activated|deactivated|updated|change undone)$/, '')}</h3>
                {e.detail && <p className="t-subtle timeline__detail">{e.detail}</p>}
                {e.metrics && (
                  <p className="timeline__metrics">
                    {t.log.changes(e.metrics.changes)} · {t.log.metrics('', int(e.metrics.gap), pct(1 - e.metrics.gap / e.metrics.baselineGap)).replace(/^ ?[^·]*· /, '')}
                  </p>
                )}
                {e.kind === 'activated' && (
                  <Button size="sm" variant="ghost" icon={<Download />} onClick={() => download(e)}>{t.log.export}</Button>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
