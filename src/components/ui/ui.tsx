import { forwardRef, useId, type ButtonHTMLAttributes, type ReactNode } from 'react';
import * as RTooltip from '@radix-ui/react-tooltip';
import type { RiskLevel } from '../../data/forecast';
import { useT } from '../../i18n';
import './ui.css';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent';
type Size = 'sm' | 'md';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  iconAfter?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', icon, iconAfter, className = '', children, type = 'button', ...rest },
  ref,
) {
  return (
    <button ref={ref} type={type} className={`btn btn--${variant} btn--${size} ${className}`} {...rest}>
      {icon && <span className="btn__icon" aria-hidden="true">{icon}</span>}
      {children && <span className="btn__label">{children}</span>}
      {iconAfter && <span className="btn__icon" aria-hidden="true">{iconAfter}</span>}
    </button>
  );
});

export interface SegmentedOption<T extends string> {
  value: T;
  label: ReactNode;
  hint?: string;
}

/** Single-choice segmented control built on native radio inputs (arrow keys work natively). */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  size = 'md',
  hideLabel = false,
}: {
  label: string;
  options: SegmentedOption<T>[];
  value: T;
  onChange: (v: T) => void;
  size?: Size;
  hideLabel?: boolean;
}) {
  const name = useId();
  return (
    <fieldset className={`seg seg--${size}`}>
      <legend className={hideLabel ? 'sr-only' : 'seg__legend t-label'}>{label}</legend>
      <div className="seg__track">
        {options.map((o) => (
          <label key={o.value} className="seg__opt" title={o.hint}>
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function RiskTag({ level, compact = false }: { level: RiskLevel; compact?: boolean }) {
  const t = useT();
  return (
    <span className={`risk-tag risk-tag--${level}`} data-level={level}>
      <span className="risk-tag__n t-data">{level}</span>
      {compact ? <span className="sr-only">{t.risk.levels[level]}</span> : <span className="risk-tag__l">{t.risk.levels[level]}</span>}
    </span>
  );
}

export function StatusDot({ status }: { status: 'open' | 'standby' | 'unavailable' | 'closed' }) {
  return <span className={`status-dot status-dot--${status}`} aria-hidden="true" />;
}

export function Stat({
  label,
  value,
  unit,
  delta,
  deltaTone,
  hint,
  size = 'md',
}: {
  label: string;
  value: ReactNode;
  unit?: string;
  delta?: ReactNode;
  deltaTone?: 'good' | 'bad' | 'neutral';
  hint?: ReactNode;
  size?: 'md' | 'lg';
}) {
  return (
    <div className={`stat stat--${size}`}>
      <div className="stat__label t-label">{label}</div>
      <div className="stat__value">
        <span className="t-display t-num">{value}</span>
        {unit && <span className="stat__unit">{unit}</span>}
      </div>
      {delta !== undefined && <div className={`stat__delta t-data stat__delta--${deltaTone ?? 'neutral'}`}>{delta}</div>}
      {hint && <div className="stat__hint">{hint}</div>}
    </div>
  );
}

export function Tip({ content, children, side = 'top' }: { content: ReactNode; children: ReactNode; side?: 'top' | 'bottom' | 'left' | 'right' }) {
  return (
    <RTooltip.Root delayDuration={250}>
      <RTooltip.Trigger asChild>{children}</RTooltip.Trigger>
      <RTooltip.Portal>
        <RTooltip.Content side={side} sideOffset={6} className="tip" collisionPadding={12}>
          {content}
          <RTooltip.Arrow className="tip__arrow" width={10} height={5} />
        </RTooltip.Content>
      </RTooltip.Portal>
    </RTooltip.Root>
  );
}

export function Bar({ value, max, tone = 'heat', label }: { value: number; max: number; tone?: 'heat' | 'cool' | 'ink'; label?: string }) {
  const w = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  return (
    <span className={`bar bar--${tone}`} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <span className="bar__fill" style={{ width: `${w * 100}%` }} />
    </span>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      <svg className="empty__glyph" viewBox="0 0 64 40" aria-hidden="true">
        <path d="M2 30 C14 10, 26 10, 32 22 S 50 36, 62 12" />
        <path d="M2 36 C16 20, 28 22, 34 30 S 52 40, 62 24" opacity=".5" />
      </svg>
      <h3 className="empty__title t-display">{title}</h3>
      {children && <div className="empty__body">{children}</div>}
      {action && <div className="empty__action">{action}</div>}
    </div>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="kbd">{children}</kbd>;
}
