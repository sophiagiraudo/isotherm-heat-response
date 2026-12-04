import { Link } from 'react-router';
import { SECTIONS } from '../components/shell/Masthead';
import { useT } from '../i18n';

export function NotFound() {
  const t = useT();
  return (
    <div className="page view-enter" style={{ paddingTop: 'var(--s7)' }}>
      <p className="t-kicker">{t.notFound.kicker}</p>
      <h1 className="t-display" style={{ fontSize: 'var(--text-5xl)', maxWidth: '16ch', margin: 'var(--s2) 0 var(--s4)' }}>{t.notFound.title}</h1>
      <p className="t-muted" style={{ marginBottom: 'var(--s3)' }}>{t.notFound.body}</p>
      <ul style={{ display: 'grid', gap: 'var(--s1)' }}>
        {SECTIONS.map((s) => (
          <li key={s.to}><span className="t-data" style={{ color: 'var(--accent)' }}>{s.n}</span> <Link to={s.to}>{t.nav[s.key]}</Link></li>
        ))}
      </ul>
    </div>
  );
}
