import { Command } from 'cmdk';
import * as D from '@radix-ui/react-dialog';
import { useNavigate } from 'react-router';
import { DISTRICTS } from '../../data/city';
import { cityPeakHour, riskLevel } from '../../data/forecast';
import { useStore } from '../../store/store';
import { NOW_HOUR } from '../../lib/time';
import { useLang, useT } from '../../i18n';
import { SECTIONS } from './Masthead';
import './palette.css';

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const t = useT();
  const nav = useNavigate();
  const sites = useStore((s) => s.sites);
  const scenarios = useStore((s) => s.scenarios);
  const theme = useStore((s) => s.theme);
  const lang = useLang((s) => s.lang);
  const { setTheme, setCursor, createScenario, openScenario, selectDistrict } = useStore.getState();
  const isDark = theme === 'dark' || (theme === 'system' && document.documentElement.dataset.theme === 'dark');

  const run = (fn: () => void) => {
    onOpenChange(false);
    fn();
  };

  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="scrim" />
        <D.Content className="palette" aria-describedby={undefined}>
          <D.Title className="sr-only">{t.palette.title}</D.Title>
          <Command label={t.palette.title} loop>
            <Command.Input className="palette__input" placeholder={t.palette.placeholder} autoFocus />
            <Command.List className="palette__list">
              <Command.Empty className="palette__empty">{t.palette.empty}</Command.Empty>
              <Command.Group heading={t.palette.goTo}>
                {SECTIONS.map((s) => (
                  <Command.Item key={s.to} value={`go ${t.nav[s.key]} ${s.key}`} onSelect={() => run(() => nav(s.to))}>
                    <span className="palette__n t-data">{s.n}</span> {t.nav[s.key]}
                  </Command.Item>
                ))}
                <Command.Item value="go design system" onSelect={() => run(() => nav('/system'))}>
                  <span className="palette__n t-data">DS</span> {t.nav.system}
                </Command.Item>
              </Command.Group>
              <Command.Group heading={t.palette.actions}>
                <Command.Item value={`${t.palette.newPlan} new plan scenario`} onSelect={() => run(() => { createScenario(); nav('/planner'); })}>{t.palette.newPlan}</Command.Item>
                <Command.Item value={`${t.palette.hottest} peak`} onSelect={() => run(() => setCursor(cityPeakHour(4)))}>{t.palette.hottest}</Command.Item>
                <Command.Item value={`${t.palette.goNow} now`} onSelect={() => run(() => setCursor(NOW_HOUR))}>{t.palette.goNow}</Command.Item>
                <Command.Item value={`${isDark ? t.palette.toLight : t.palette.toDark} theme`} onSelect={() => run(() => setTheme(isDark ? 'light' : 'dark'))}>
                  {isDark ? t.palette.toLight : t.palette.toDark}
                </Command.Item>
                <Command.Item value={`${t.palette.toLang} language idioma english español`} onSelect={() => run(() => useLang.getState().setLang(lang === 'en' ? 'es' : 'en'))}>
                  {t.palette.toLang}
                </Command.Item>
              </Command.Group>
              {scenarios.length > 0 && (
                <Command.Group heading={t.palette.plans}>
                  {scenarios.map((s) => (
                    <Command.Item key={s.id} value={`plan ${s.name}`} onSelect={() => run(() => { openScenario(s.id); nav('/planner'); })}>
                      {s.name}
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
              <Command.Group heading={t.palette.places}>
                {DISTRICTS.map((d) => (
                  <Command.Item key={d.id} value={`${d.name} ${t.kind[d.kind]}`} onSelect={() => run(() => { selectDistrict(d.id); nav(`/atlas?d=${d.id}`); })}>
                    <span>{d.name}</span>
                    <span className="palette__meta">{t.kind[d.kind]} · {t.palette.friRisk(t.risk.levels[riskLevel(d.id, 4)])}</span>
                  </Command.Item>
                ))}
              </Command.Group>
              <Command.Group heading={t.palette.centres}>
                {sites.map((s) => (
                  <Command.Item key={s.id} value={`${s.name} ${t.siteType[s.type]}`} onSelect={() => run(() => nav(`/sites?site=${s.id}`))}>
                    <span>{s.name}</span>
                    <span className="palette__meta">{t.siteType[s.type]} · {t.siteStatus[s.status]}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            </Command.List>
            <div className="palette__foot">{t.palette.foot}</div>
          </Command>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
