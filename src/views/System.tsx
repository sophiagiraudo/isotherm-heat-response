import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button, RiskTag, Segmented, Stat, StatusDot, Bar } from '../components/ui/ui';
import { useT } from '../i18n';
import type { RiskLevel } from '../data/forecast';

const ramp = (name: string, n: number) => Array.from({ length: n }, (_, i) => `--${name}-${i}`);

export default function System() {
  const t = useT();
  const [seg, setSeg] = useState('a');
  const groups: [string, string[]][] = [
    [t.system.heat, ramp('heat', 8)],
    [t.system.risk, ramp('risk', 5)],
    [t.system.gap, ramp('gap', 7)],
    [t.system.vuln, ramp('vuln', 7)],
    ['Semantic', ['--bg', '--bg-raised', '--bg-sunken', '--fg', '--fg-muted', '--fg-subtle', '--rule', '--accent', '--cool', '--focus']],
  ];
  return (
    <div className="page view-enter" style={{ display: 'grid', gap: 'var(--s5)' }}>
      <header className="viewhead">
        <div>
          <h1 className="viewhead__title t-display">{t.system.title}</h1>
          <p className="viewhead__dek">{t.system.dek}</p>
        </div>
      </header>

      <section>
        <div className="section-head"><h2>{t.system.color}</h2></div>
        <div style={{ display: 'grid', gap: 'var(--s3)' }}>
          {groups.map(([label, vars]) => (
            <div key={label}>
              <p className="t-label" style={{ marginBottom: 4 }}>{label}</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {vars.map((v) => (
                  <div key={v} style={{ width: 96 }}>
                    <div style={{ height: 40, background: `var(${v})`, border: '1px solid var(--rule)' }} />
                    <code className="t-data" style={{ fontSize: 10 }}>{v}</code>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="section-head"><h2>{t.system.type}</h2></div>
        <p className="t-display" style={{ fontSize: 'var(--text-5xl)' }}>Newsreader — 68/40</p>
        <p className="t-display" style={{ fontSize: 'var(--text-3xl)' }}>Newsreader — 36</p>
        <p style={{ fontSize: 'var(--text-lg)' }}>Schibsted Grotesk — 18 / UI and reading</p>
        <p style={{ fontSize: 'var(--text-sm)' }}>Schibsted Grotesk — 13 / labels and tables</p>
        <p className="t-data">IBM Plex Mono — 12:00 · 41 °C · 3,700</p>
      </section>

      <section>
        <div className="section-head"><h2>{t.system.components}</h2></div>
        <div style={{ display: 'grid', gap: 'var(--s3)' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--s1)', alignItems: 'center' }}>
            <Button variant="primary" icon={<Plus />}>Primary</Button>
            <Button variant="accent">Accent</Button>
            <Button>Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">Danger</Button>
            <Button disabled>{t.system.disabled}</Button>
            <Button size="sm">Small</Button>
          </div>
          <Segmented label="Segmented" value={seg} onChange={setSeg} options={[{ value: 'a', label: 'One' }, { value: 'b', label: 'Two' }, { value: 'c', label: 'Three' }]} />
          <div style={{ display: 'flex', gap: 'var(--s3)', flexWrap: 'wrap' }}>
            {([0, 1, 2, 3, 4] as RiskLevel[]).map((l) => <RiskTag key={l} level={l} />)}
          </div>
          <div style={{ display: 'flex', gap: 'var(--s3)', alignItems: 'center' }}>
            <StatusDot status="open" /> open <StatusDot status="closed" /> closed <StatusDot status="standby" /> standby <StatusDot status="unavailable" /> unavailable
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--s4)' }}>
            <Stat size="lg" label="Stat · lg" value="3,700" unit="people" delta="−1,200 vs no plan" deltaTone="good" />
            <Stat label="Stat" value="82,404" delta="+120" deltaTone="bad" />
            <div style={{ display: 'grid', gap: 8 }}><Bar value={40} max={100} /><Bar value={70} max={100} tone="cool" /><Bar value={90} max={100} tone="ink" /></div>
          </div>
          <div style={{ display: 'flex', gap: 'var(--s2)', flexWrap: 'wrap' }}>
            <input className="input" style={{ width: 200 }} placeholder="Input" />
            <input className="input" style={{ width: 200 }} aria-invalid="true" defaultValue="Invalid" />
            <select className="select" style={{ width: 200 }}><option>Select</option></select>
          </div>
        </div>
      </section>
    </div>
  );
}
