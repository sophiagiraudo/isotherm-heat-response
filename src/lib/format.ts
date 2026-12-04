import { dict } from '../i18n';

const cache = new Map<string, Intl.NumberFormat>();
function nf(min: number, max: number) {
  const loc = dict().locale;
  const key = `${loc}:${min}:${max}`;
  let f = cache.get(key);
  if (!f) {
    f = new Intl.NumberFormat(loc, { minimumFractionDigits: min, maximumFractionDigits: max });
    cache.set(key, f);
  }
  return f;
}

export const int = (n: number) => nf(0, 0).format(Math.round(n));
export const one = (n: number) => nf(1, 1).format(n);

/** Compact numbers: 184,200 → "184.2k" (en) / "184,2 mil" (es). */
export function compact(n: number) {
  const a = Math.abs(n);
  const es = dict().locale.startsWith('es');
  if (a >= 1_000_000) return `${nf(1, 1).format(n / 1_000_000)}${es ? ' M' : 'M'}`;
  if (a >= 10_000) return `${nf(1, 1).format(n / 1000)}${es ? ' mil' : 'k'}`;
  return int(n);
}

/** Round to a friendly figure for prose: 3,487 → 3,500. */
export function friendly(n: number) {
  const a = Math.abs(n);
  const step = a >= 10_000 ? 1000 : a >= 1000 ? 100 : a >= 100 ? 10 : 1;
  return int(Math.round(n / step) * step);
}

export const pct = (f: number) => `${Math.round(f * 100)}%`;

export function signed(n: number, fmt: (n: number) => string = compact) {
  if (Math.round(n) === 0) return '±0';
  return `${n > 0 ? '+' : '−'}${fmt(Math.abs(n))}`;
}
