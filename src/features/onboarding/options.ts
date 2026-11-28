/** Onboarding option lists and small pure helpers. No UI here, so it's easy to test. */
import type { ExpectedReturn, StayReadyPace, Timeline } from '@/state/store';

export const REASONS = ['Caregiving', 'Health', 'Relocation', 'Other'] as const;

export const EXPECTED_RETURN: { value: ExpectedReturn; label: string }[] = [
  { value: 'notSure', label: 'Not sure' },
  { value: 'within3', label: 'Within 3 months' },
  { value: '3to12', label: '3-12 months' },
  { value: '1yearPlus', label: '1 year+' },
];

export const TIMELINES: { value: Timeline; title: string; subtitle: string }[] = [
  { value: 'asap', title: 'As soon as possible', subtitle: 'A focused 4-week plan' },
  { value: 'upskill3', title: 'Upskill ~3 months', subtitle: 'A 12-week plan' },
  { value: 'retrain6', title: 'Retrain 6+ months', subtitle: 'A 24-week plan' },
];

export const PACES: { value: StayReadyPace; title: string; subtitle: string }[] = [
  { value: 'light', title: 'Light: 15 min, 3 times a week', subtitle: 'About 45 minutes a week' },
  { value: 'steady', title: 'Steady: 15 min a day', subtitle: 'About 15 minutes a day' },
];

/**
 * Directions she might want to return to. The first three mirror the MarketBridge roles (screen 5);
 * the rest cover common paths back after a break. "Not sure yet" stays last. Anything else she types
 * in with "Other" (see addCustomDirection).
 */
export const DIRECTIONS = [
  'QA Automation',
  'Business analysis',
  'Project coordination',
  'Software development',
  'Web development',
  'Data analysis',
  'Data science',
  'Product management',
  'Project management',
  'UX / UI design',
  'Cloud & DevOps',
  'Cybersecurity',
  'IT support',
  'Technical writing',
  'Operations',
  'Marketing',
  'Digital marketing',
  'Content & communications',
  'Sales',
  'Customer success',
  'HR & people',
  'Recruiting',
  'Finance & accounting',
  'Bookkeeping',
  'Administration',
  'Teaching & education',
  'Healthcare',
  'Research & academia',
  'Non-profit',
  'Consulting',
  'Starting my own business',
  'Not sure yet',
] as const;

/** How many direction chips show before "Show more". */
export const DIRECTIONS_PREVIEW = 11;

export const CUSTOM_DIRECTION_MAX = 40;

/** Directions she typed herself (anything not in DIRECTIONS). */
export function customDirections(selected: readonly string[]): string[] {
  return selected.filter((d) => !(DIRECTIONS as readonly string[]).includes(d));
}

/**
 * Adds a direction she typed under "Other". Trims it, caps the length, and skips blanks and
 * duplicates (case-insensitive, including the built-in options, which get selected instead).
 */
export function addCustomDirection(selected: readonly string[], text: string): string[] {
  const value = text.trim().replace(/\s+/g, ' ').slice(0, CUSTOM_DIRECTION_MAX);
  if (!value) return [...selected];
  const builtIn = (DIRECTIONS as readonly string[]).find((d) => d.toLowerCase() === value.toLowerCase());
  const item = builtIn ?? value;
  return selected.some((d) => d.toLowerCase() === item.toLowerCase()) ? [...selected] : [...selected, item];
}

export const WORK_STYLES = ['Hybrid', 'Remote', 'Part-time to start', 'Full-time'] as const;

// ---------- Break length (stored as free text, e.g. "5 years") ----------

export const BREAK_MAX_YEARS = 15;

export function formatBreakYears(years: number): string {
  if (years <= 0) return 'Less than a year';
  return years === 1 ? '1 year' : `${years} years`;
}

/** "5 years" -> 5, "Less than a year" -> 0, unknown -> fallback. */
export function parseBreakYears(text: string | null, fallback = 1): number {
  if (!text) return fallback;
  if (/less than/i.test(text)) return 0;
  const n = parseInt(text, 10);
  return Number.isFinite(n) ? Math.min(Math.max(n, 0), BREAK_MAX_YEARS) : fallback;
}

// ---------- Plan preview (matches the coach's planEngine lengths: 4 / 12 / 24 weeks) ----------

/** Same numbers as TIMELINE_WEEKS in src/features/coach/planEngine.ts (Ishika). Kept local on purpose. */
export const TIMELINE_WEEKS: Record<Timeline, number> = { asap: 4, upskill3: 12, retrain6: 24 };

/** Refresh / Build portfolio / Launch week counts, same rule as the coach's phaseLengths(). */
export function phaseLengths(total: number): [number, number, number] {
  const refresh = Math.max(1, Math.round(total / 3));
  const build = Math.max(1, Math.round(total / 3));
  return [refresh, build, Math.max(1, total - refresh - build)];
}

export interface PlanPhase {
  name: string;
  weeks: number;
  range: string;
}

export function planPhases(timeline: Timeline): PlanPhase[] {
  const [a, b, c] = phaseLengths(TIMELINE_WEEKS[timeline]);
  const range = (from: number, len: number) => (len === 1 ? `week ${from}` : `weeks ${from}-${from + len - 1}`);
  return [
    { name: 'Refresh', weeks: a, range: range(1, a) },
    { name: 'Build a portfolio project', weeks: b, range: range(a + 1, b) },
    { name: 'Launch', weeks: c, range: range(a + b + 1, c) },
  ];
}

// ---------- Target month ("I know when I'm returning") ----------

export interface MonthOption {
  /** ISO YYYY-MM */
  value: string;
  label: string;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The next `count` months, starting next month. */
export function nextMonths(count = 12, from = new Date()): MonthOption[] {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(from.getFullYear(), from.getMonth() + 1 + i, 1);
    const m = d.getMonth();
    return {
      value: `${d.getFullYear()}-${String(m + 1).padStart(2, '0')}`,
      label: `${MONTHS[m]} ${d.getFullYear()}`,
    };
  });
}

export function toggle<T>(list: readonly T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}
