import { useT } from '../i18n';

export function Sites() {
  const t = useT();
  return (
    <div className="page view-enter">
      <header className="viewhead">
        <h1 className="viewhead__title t-display">{t.nav.sites}</h1>
      </header>
      <p className="t-muted" style={{ paddingTop: 'var(--s3)' }}>{t.wip}</p>
    </div>
  );
}
