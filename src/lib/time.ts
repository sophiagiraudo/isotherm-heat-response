import { dict } from '../i18n';

/**
 * The simulation covers one fictional heat event: Monday 6 July → Sunday 12 July 2026,
 * 168 hourly steps. Hour index h ∈ [0, 167]; day = floor(h / 24).
 */
export const HOURS = 168;
export const DAYS = 7;
export const FIRST_DATE = 6; // 6 July
/** "Now" in the simulation: Monday 07:00, the morning briefing. */
export const NOW_HOUR = 7;

export const dayShort = (d: number) => dict().daysShort[d];
export const dayLong = (d: number) => dict().days[d];

export const dayOf = (h: number) => Math.floor(h / 24);
export const hourOf = (h: number) => h % 24;
export const toIndex = (day: number, hour: number) => day * 24 + hour;

export const isNight = (hour: number) => hour >= 22 || hour < 6;

export const pad2 = (n: number) => String(n).padStart(2, '0');
export const clock = (hour: number) => `${pad2(hour % 24)}:00`;

export function dateLabel(day: number, long = false) {
  const t = dict();
  return `${long ? t.days[day] : t.daysShort[day]} ${FIRST_DATE + day} ${t.month}`;
}

export function stamp(h: number, long = false) {
  return `${dateLabel(dayOf(h), long)} · ${clock(hourOf(h))}`;
}

/** Short "Fri 19:00". */
export const shortStamp = (h: number) => `${dayShort(dayOf(h))} ${clock(hourOf(h))}`;

/** Formats a site opening window. close may be 24 (midnight). */
export function windowLabel(open: number, close: number) {
  if (open === 0 && close === 24) return '24 h';
  return `${pad2(open)}–${pad2(close)}`;
}

/** "Thu, Fri" / "jue, vie" */
export function dayList(days: number[], long = false) {
  const names = days.map((d) => (long ? dayLong(d) : dayShort(d)));
  if (names.length < 2) return names.join('');
  const and = dict().locale.startsWith('es') ? ' y ' : ' and ';
  return `${names.slice(0, -1).join(', ')}${and}${names[names.length - 1]}`;
}
