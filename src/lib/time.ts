/**
 * The simulation covers one fictional heat event: Monday 6 July → Sunday 12 July 2026,
 * 168 hourly steps. Hour index h ∈ [0, 167]; day = floor(h / 24).
 */
export const HOURS = 168;
export const DAYS = 7;
export const DAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export const DAY_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
export const FIRST_DATE = 6; // 6 July
export const MONTH = 'Jul';
/** "Now" in the simulation: Monday 07:00, the morning briefing. */
export const NOW_HOUR = 7;

export const dayOf = (h: number) => Math.floor(h / 24);
export const hourOf = (h: number) => h % 24;
export const toIndex = (day: number, hour: number) => day * 24 + hour;

export const isNight = (hour: number) => hour >= 22 || hour < 6;

export const pad2 = (n: number) => String(n).padStart(2, '0');
export const clock = (hour: number) => `${pad2(hour % 24)}:00`;

export function dateLabel(day: number, long = false) {
  return `${long ? DAY_LONG[day] : DAY_SHORT[day]} ${FIRST_DATE + day} ${MONTH}`;
}

export function stamp(h: number, long = false) {
  return `${dateLabel(dayOf(h), long)} · ${clock(hourOf(h))}`;
}

/** Formats a site opening window. close may be 24 (midnight). */
export function windowLabel(open: number, close: number) {
  if (open === 0 && close === 24) return '24 h';
  return `${pad2(open)}–${pad2(close)}`;
}
