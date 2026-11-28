/** Local-calendar date helpers. Dates are 'YYYY-MM-DD' strings in the user's own time zone. */

const pad = (n: number) => String(n).padStart(2, '0');

export const toISODate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function parseISODate(s: string): Date {
  const [y, m, d] = s.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
}

export const todayISO = () => toISODate(new Date());

export function addDays(date: string, n: number): string {
  const d = parseISODate(date);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((parseISODate(to).getTime() - parseISODate(from).getTime()) / 86_400_000);
}

/** 'YYYY-MM' */
export const monthKey = (date: string) => date.slice(0, 7);

export function daysInMonth(date: string): number {
  const d = parseISODate(date);
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
}

/** 0 = Sunday ... 6 = Saturday */
export const weekday = (date: string) => parseISODate(date).getDay();

/** Week of the month, 1-based: days 1-7 = week 1, 8-14 = week 2, ... */
export const weekOfMonth = (date: string) => Math.ceil(parseISODate(date).getDate() / 7);

export const monthName = (date: string) =>
  ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][
    parseISODate(date).getMonth()
  ];
