/** Home fallbacks and pure helpers (unit-tested). */
import type { PlanState, PlanTask, StayReadyPace, Timeline } from '@/state/types';

/** The context's 3 Today items (returning). */
export const RETURNING_TODAY_FALLBACK: PlanTask[] = [
  { id: 'refresh', title: '10-minute refresh', done: false, kind: 'refresh' },
  { id: 'gap-story', title: 'Practise your gap story', done: false, kind: 'gapStory' },
  { id: 'offer', title: 'Review a new offer', done: false, kind: 'offer' },
];

/** Lighter Today while on a break. */
export const ON_BREAK_TODAY_FALLBACK: PlanTask[] = [
  { id: 'keep-warm', title: '15-minute keep-warm task (only if today feels right)', done: false, kind: 'keepWarm' },
  { id: 'log', title: 'Note one thing you did this week', done: false, kind: 'logActivity' },
];

export const FALLBACK_WEEK = 3;

/** Plan length: 'asap' compresses to 4 weeks, 'retrain6' extends to 24, otherwise 12. */
export function totalWeeks(plan: Partial<PlanState> | null | undefined, timeline: Timeline | null | undefined): number {
  if (plan?.weeks && plan.weeks.length > 0) return plan.weeks.length;
  if (timeline === 'asap') return 4;
  if (timeline === 'retrain6') return 24;
  return 12;
}

export function currentWeek(plan: Partial<PlanState> | null | undefined): number {
  return plan?.currentWeek && plan.currentWeek > 0 ? plan.currentWeek : FALLBACK_WEEK;
}

/** Rough monthly rhythm for the Stay-ready ring (Light: 3× a week ≈ 12; Steady: daily ≈ 30). */
export function keepWarmMonthlyTarget(pace: StayReadyPace | null | undefined): number {
  return pace === 'steady' ? 30 : 12;
}

export function greeting(date = new Date()): string {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}
