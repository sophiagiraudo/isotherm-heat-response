import { NavLink, Link } from 'react-router';
import * as Popover from '@radix-ui/react-popover';
import { Menu, Search, Settings2, X } from 'lucide-react';
import { useState } from 'react';
import { useStore, getActiveScenario } from '../../store/store';
import { NOW_HOUR, stamp } from '../../lib/time';
import { useLang, useT, type Lang } from '../../i18n';
import { Segmented, Kbd, Button } from '../ui/ui';
import { Modal } from '../ui/Dialog';
import { toast } from '../ui/Toast';
import './shell.css';

export const SECTIONS = [
  { to: '/', n: '01', key: 'briefing', end: true },
  { to: '/atlas', n: '02', key: 'atlas' },
  { to: '/planner', n: '03', key: 'planner' },
  { to: '/sites', n: '04', key: 'sites' },
  { to: '/log', n: '05', key: 'log' },
] as const;

export function Wordmark() {
  const t = useT();
  return (
    <Link to="/" className="wordmark" aria-label={t.shell.home}>
      <svg viewBox="0 0 28 28" className="wordmark__glyph" aria-hidden="true">
        <path d="M3 21c4-9 9-12 13-8s7 3 9-4" />
        <path d="M3 15c3-6 7-8 10-5s6 2 8-3" opacity=".55" />
        <circle cx="16" cy="13" r="2.4" />
      </svg>
      <span className="wordmark__text">Isotherm</span>
    </Link>
  );
}

export function LangSwitch() {
  const lang = useLang((s) => s.lang);
  const setLang = useLang((s) => s.setLang);
  const t = useT();
  return (
    <div className="lang" role="group" aria-label={t.shell.language}>
      {(['en', 'es'] as Lang[]).map((l) => (
        <button key={l} className="lang__btn" aria-pressed={lang === l} lang={l} onClick={() => setLang(l)} title={l === 'en' ? 'English' : 'Español'}>
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

function SettingsPopover() {
  const t = useT();
  const theme = useStore((s) => s.theme);
  const motion = useStore((s) => s.motion);
  const setTheme = useStore((s) => s.setTheme);
  const setMotion = useStore((s) => s.setMotion);
  const resetDemo = useStore((s) => s.resetDemo);
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <Popover.Root>
        <Popover.Trigger asChild>
          <button className="mast__icon" aria-label={t.shell.settings}>
            <Settings2 size={18} aria-hidden="true" />
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content className="popover" align="end" sideOffset={8}>
            <div className="popover__grid">
              <Segmented label={t.shell.theme} value={theme} onChange={setTheme} size="sm" options={[{ value: 'system', label: t.shell.themeSystem }, { value: 'light', label: t.shell.themeLight }, { value: 'dark', label: t.shell.themeDark }]} />
              <Segmented label={t.shell.motion} value={motion} onChange={setMotion} size="sm" options={[{ value: 'system', label: t.shell.motionSystem }, { value: 'full', label: t.shell.motionFull }, { value: 'reduce', label: t.shell.motionReduce }]} />
              <div className="popover__sep" />
              <p className="t-subtle popover__note">{t.shell.localNote}</p>
              <Button variant="danger" size="sm" onClick={() => setConfirm(true)}>
                {t.shell.reset}
              </Button>
            </div>
            <Popover.Arrow className="popover__arrow" />
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      <Modal
        open={confirm}
        onOpenChange={setConfirm}
        title={t.shell.resetTitle}
        description={t.shell.resetBody}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(false)}>{t.shell.cancel}</Button>
            <Button
              variant="accent"
              onClick={() => {
                resetDemo();
                setConfirm(false);
                toast({ message: t.shell.resetDone, detail: t.shell.resetDoneDetail });
              }}
            >
              {t.shell.resetConfirm}
            </Button>
          </>
        }
      />
    </>
  );
}

export function Masthead({ onOpenPalette }: { onOpenPalette: () => void }) {
  const t = useT();
  const cursor = useStore((s) => s.cursor);
  const setCursor = useStore((s) => s.setCursor);
  const plan = useStore(getActiveScenario);
  const [menu, setMenu] = useState(false);

  return (
    <header className="masthead">
      <div className="masthead__bar">
        <Wordmark />
        <nav aria-label={t.nav.sections} className={`mast__nav${menu ? ' is-open' : ''}`} id="primary-nav">
          <ul>
            {SECTIONS.map((s) => (
              <li key={s.to}>
                <NavLink to={s.to} end={'end' in s ? s.end : false} className="mast__link" onClick={() => setMenu(false)}>
                  <span className="mast__n t-data" aria-hidden="true">{s.n}</span>
                  {t.nav[s.key]}
                </NavLink>
              </li>
            ))}
          </ul>
          <Link to="/log" className="mast__plan">
            <span className={`mast__plan-dot${plan ? ' is-on' : ''}`} aria-hidden="true" />
            {plan ? t.shell.planActive(plan.name) : t.shell.noPlan}
          </Link>
        </nav>
        <div className="mast__tools">
          <div className="mast__time" role="group" aria-label={t.shell.viewing}>
            <span className="mast__time-l">{t.shell.viewing}</span>
            <span className="mast__time-stamp t-data">{stamp(cursor)}</span>
            {cursor !== NOW_HOUR && (
              <button className="mast__now" onClick={() => setCursor(NOW_HOUR)} title={t.shell.nowHint}>
                {t.shell.now}
              </button>
            )}
          </div>
          <LangSwitch />
          <button className="mast__search" onClick={onOpenPalette} aria-label={t.shell.searchAria} aria-keyshortcuts="Control+K Meta+K">
            <Search size={16} aria-hidden="true" />
            <span className="mast__search-l">{t.shell.search}</span>
            <Kbd>Ctrl K</Kbd>
          </button>
          <SettingsPopover />
          <button className="mast__icon mast__menu" aria-label={menu ? t.shell.menuClose : t.shell.menuOpen} aria-expanded={menu} aria-controls="primary-nav" onClick={() => setMenu((m) => !m)}>
            {menu ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>
        </div>
      </div>
    </header>
  );
}
