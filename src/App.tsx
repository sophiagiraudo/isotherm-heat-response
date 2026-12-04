import { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router';
import * as RTooltip from '@radix-ui/react-tooltip';
import { Masthead } from './components/shell/Masthead';
import { CommandPalette } from './components/shell/CommandPalette';
import { ToastViewport } from './components/ui/Toast';
import { useStore } from './store/store';
import { useLang, useT } from './i18n';
import { Briefing } from './views/Briefing';
import { Atlas } from './views/Atlas';
import { Planner } from './views/Planner';
import { Sites } from './views/Sites';
import { Log } from './views/Log';
import { NotFound } from './views/NotFound';

const System = lazy(() => import('./views/System'));

function useThemeAndMotion() {
  const theme = useStore((s) => s.theme);
  const motion = useStore((s) => s.motion);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      document.documentElement.dataset.theme = theme === 'system' ? (mq.matches ? 'dark' : 'light') : theme;
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => {
      document.documentElement.dataset.motion = motion === 'system' ? (mq.matches ? 'reduce' : 'full') : motion;
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [motion]);
}

function RecoveredBanner() {
  const t = useT();
  const recovered = useStore((s) => s.recovered);
  const dismiss = useStore((s) => s.dismissRecovered);
  if (!recovered) return null;
  return (
    <div className="page" style={{ paddingBottom: 0 }}>
      <div className="banner" role="status">
        <span>{t.shell.recovered}</span>
        <button className="btn btn--ghost btn--sm" onClick={dismiss}>{t.shell.dismiss}</button>
      </div>
    </div>
  );
}

function RouteFocus() {
  const { pathname } = useLocation();
  useEffect(() => {
    // Move focus to the main landmark on navigation so screen readers announce the new view.
    const main = document.getElementById('main');
    if (main && document.activeElement !== document.body) main.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [pathname]);
  return null;
}

function Shell() {
  const t = useT();
  const lang = useLang((s) => s.lang);
  const [palette, setPalette] = useState(false);
  useThemeAndMotion();
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <RTooltip.Provider>
      <a href="#main" className="skip-link">{t.shell.skip}</a>
      <Masthead onOpenPalette={() => setPalette(true)} />
      <RecoveredBanner />
      <RouteFocus />
      <main id="main" tabIndex={-1} style={{ outline: 'none' }}>
        <Suspense fallback={<div className="page" aria-busy="true" />} key={lang}>
          <Routes>
            <Route path="/" element={<Briefing />} />
            <Route path="/atlas" element={<Atlas />} />
            <Route path="/planner" element={<Planner />} />
            <Route path="/sites" element={<Sites />} />
            <Route path="/log" element={<Log />} />
            <Route path="/system" element={<System />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      <footer className="footer no-print">
        <span>{t.shell.footer}</span>
        <nav aria-label="Footer">
          <Link to="/system">{t.nav.system}</Link>
          <button className="btn btn--ghost btn--sm" onClick={() => setPalette(true)}>{t.shell.commands}</button>
        </nav>
      </footer>
      <CommandPalette open={palette} onOpenChange={setPalette} />
      <ToastViewport />
    </RTooltip.Provider>
  );
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <Shell />
    </BrowserRouter>
  );
}
