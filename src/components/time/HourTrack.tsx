import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { DAYS, FIRST_DATE, HOURS, NOW_HOUR, clock, dayOf, dayShort, hourOf, shortStamp } from '../../lib/time';
import { useT } from '../../i18n';
import { useStore } from '../../store/store';
import './time.css';

export interface Series {
  id: string;
  values: ArrayLike<number>;
  kind: 'area' | 'line' | 'ghost';
  label: string;
}

const W = 1680; // 10 units per hour
const PX_PER_H = W / HOURS;

function pathFor(values: ArrayLike<number>, yMax: number, h: number, close: boolean) {
  const pts: string[] = [];
  for (let i = 0; i < HOURS; i++) {
    const x = i * PX_PER_H + PX_PER_H / 2;
    const y = h - (Math.min(values[i], yMax) / yMax) * (h - 6);
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  const line = 'M' + pts.join('L');
  return close ? `${line}L${W - PX_PER_H / 2},${h}L${PX_PER_H / 2},${h}Z` : line;
}

/**
 * A 168-hour track that doubles as the global time slider.
 * Keyboard: ←/→ one hour · Shift+←/→ one day · Home/End · PageUp/PageDown one day.
 */
export function HourTrack({
  series,
  yMax,
  height = 88,
  threshold,
  label,
  valueText,
  tooltip,
  dayRisk,
  compact = false,
}: {
  series: Series[];
  yMax: number;
  height?: number;
  threshold?: { value: number; label: string };
  label: string;
  valueText: (h: number) => string;
  tooltip?: (h: number) => ReactNode;
  dayRisk?: number[];
  compact?: boolean;
}) {
  useT(); // re-render on language change
  const cursor = useStore((s) => s.cursor);
  const setCursor = useStore((s) => s.setCursor);
  const ref = useRef<HTMLDivElement>(null);
  const [hoverH, setHoverH] = useState<number | null>(null);
  const dragging = useRef(false);
  const [isDragging, setIsDragging] = useState(false);

  const paths = useMemo(() => series.map((s) => ({ ...s, d: pathFor(s.values, Math.max(1, yMax), height, s.kind !== 'line') })), [series, yMax, height]);

  const hourFromX = (clientX: number) => {
    const r = ref.current!.getBoundingClientRect();
    return Math.max(0, Math.min(HOURS - 1, Math.floor(((clientX - r.left) / r.width) * HOURS)));
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    dragging.current = true;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    setCursor(hourFromX(e.clientX));
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const h = hourFromX(e.clientX);
    setHoverH(h);
    if (dragging.current) setCursor(h);
  };
  const onPointerUp = () => { dragging.current = false; setIsDragging(false); };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 24 : 1;
    let next: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = cursor + step;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = cursor - step;
    if (e.key === 'PageUp') next = cursor + 24;
    if (e.key === 'PageDown') next = cursor - 24;
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = HOURS - 1;
    if (next !== null) {
      e.preventDefault();
      setCursor(next);
    }
  };

  const cx = cursor * PX_PER_H + PX_PER_H / 2;
  const tipH = hoverH ?? null;

  return (
    <div className={`htrack${compact ? ' htrack--compact' : ''}`}>
      <div
        ref={ref}
        className="htrack__plot"
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={HOURS - 1}
        aria-valuenow={cursor}
        aria-valuetext={valueText(cursor)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={() => setHoverH(null)}
        onKeyDown={onKeyDown}
      >
        <svg viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="none" className="htrack__svg" aria-hidden="true">
          {Array.from({ length: DAYS }, (_, d) => (
            <g key={d}>
              <rect x={(d * 24 - 2) * PX_PER_H} y={0} width={8 * PX_PER_H} height={height} className="htrack__night" />
              {dayRisk && <rect x={d * 24 * PX_PER_H} y={0} width={24 * PX_PER_H} height={3} style={{ fill: `var(--risk-${dayRisk[d]})` }} />}
              <line x1={d * 24 * PX_PER_H} x2={d * 24 * PX_PER_H} y1={0} y2={height} className="htrack__day-rule" />
            </g>
          ))}
          <rect x={(DAYS * 24 - 2) * PX_PER_H} y={0} width={2 * PX_PER_H} height={height} className="htrack__night" />
          {paths.map((p) => (
            <path key={p.id} d={p.d} className={`htrack__series htrack__series--${p.kind}`} vectorEffect="non-scaling-stroke" />
          ))}
          {threshold && (
            <line x1={0} x2={W} y1={height - (threshold.value / yMax) * (height - 6)} y2={height - (threshold.value / yMax) * (height - 6)} className="htrack__threshold" vectorEffect="non-scaling-stroke" />
          )}
          <line x1={NOW_HOUR * PX_PER_H + PX_PER_H / 2} x2={NOW_HOUR * PX_PER_H + PX_PER_H / 2} y1={0} y2={height} className="htrack__now" vectorEffect="non-scaling-stroke" />
          {tipH !== null && <line x1={tipH * PX_PER_H + PX_PER_H / 2} x2={tipH * PX_PER_H + PX_PER_H / 2} y1={0} y2={height} className="htrack__hover" vectorEffect="non-scaling-stroke" />}
        </svg>
        <div className="htrack__cursor" style={{ left: `${(cx / W) * 100}%` }}>
          <span className="htrack__cursor-flag t-data">{shortStamp(cursor)}</span>
        </div>
        {tooltip && tipH !== null && !isDragging && (
          <div className="htrack__tip" style={{ left: `${((tipH + 0.5) / HOURS) * 100}%` }} role="presentation">
            <span className="t-data">{dayShort(dayOf(tipH))} {clock(hourOf(tipH))}</span>
            {tooltip(tipH)}
          </div>
        )}
      </div>
      {!compact && (
        <ol className="htrack__days" aria-hidden="true">
          {Array.from({ length: DAYS }, (_, d) => (
            <li key={d} className={dayOf(cursor) === d ? 'is-current' : ''}>
              <span className="t-data">{dayShort(d)}</span> <span className="t-subtle t-data">{FIRST_DATE + d}</span>
            </li>
          ))}
        </ol>
      )}
      {threshold && !compact && <span className="htrack__thr-label t-data">{threshold.label}</span>}
    </div>
  );
}
