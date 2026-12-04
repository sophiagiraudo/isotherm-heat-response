const nf0 = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1, minimumFractionDigits: 1 });

export const int = (n: number) => nf0.format(Math.round(n));
export const one = (n: number) => nf1.format(n);

/** Compact person-hours: 184,200 → "184.2k". */
export function compact(n: number) {
  const a = Math.abs(n);
  if (a >= 1_000_000) return `${nf1.format(n / 1_000_000)}M`;
  if (a >= 10_000) return `${nf1.format(n / 1000)}k`;
  return nf0.format(Math.round(n));
}

export const deg = (t: number) => `${Math.round(t)}°`;
export const degC = (t: number) => `${Math.round(t)} °C`;
export const pct = (f: number) => `${Math.round(f * 100)}%`;

export function signed(n: number, fmt: (n: number) => string = compact) {
  if (Math.round(n) === 0) return '±0';
  return `${n > 0 ? '+' : '−'}${fmt(Math.abs(n))}`;
}

export function plural(n: number, one: string, many = `${one}s`) {
  return `${int(n)} ${n === 1 ? one : many}`;
}
