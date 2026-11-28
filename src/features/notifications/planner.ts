/**
 * Pure scheduling logic (no Expo imports, unit-tested). Produces at most one message per day.
 */
import type { GapStatus, PlanState, PlanTask } from '@/state/types';

import { buildMessage, THREE_A_WEEK_DAYS, WEEK_THEMES, type NotificationKind, type NotificationMessage } from './library';

export interface PlannerInput {
  gapStatus: GapStatus;
  frequency: 'daily' | '3week';
  hour: number;
  minute: number;
  plan?: Partial<PlanState> | null;
  excerpts?: string[];
  direction?: string;
  /** Start from this moment (default: now). */
  from?: Date;
  /** How many days ahead to schedule (default 14; iOS allows 64 pending). */
  days?: number;
}

export interface PlannedNotification extends NotificationMessage {
  date: Date;
}

/** Which plan-task kinds count for each notification kind. */
const TASK_KINDS: Partial<Record<NotificationKind, string[]>> = {
  refresh: ['refresh'],
  gapStory: ['gapStory', 'gap-story', 'gap_story'],
  keepWarm: ['keepWarm', 'keep-warm', 'refresh'],
};

/** Her real task for Mon/Tue, looked up in plan.today, then the current week's tasks. */
export function findPlanTask(plan: Partial<PlanState> | null | undefined, kind: NotificationKind): PlanTask | undefined {
  const kinds = TASK_KINDS[kind];
  if (!plan || !kinds) return undefined;
  const week = plan.weeks?.find((w) => w.week === plan.currentWeek) ?? plan.weeks?.[0];
  const pool = [...(plan.today ?? []), ...(week?.tasks ?? [])];
  return pool.find((t) => !t.done && t.kind && kinds.includes(t.kind)) ?? pool.find((t) => t.kind && kinds.includes(t.kind));
}

/** Drops placeholder text so it never shows up as a quote. */
export function usableExcerpts(excerpts: unknown): string[] {
  const list = Array.isArray(excerpts)
    ? excerpts
    : excerpts && typeof excerpts === 'object' && Array.isArray((excerpts as { excerpts?: unknown }).excerpts)
      ? (excerpts as { excerpts: unknown[] }).excerpts
      : [];
  return list
    .map((e) => (typeof e === 'string' ? e : e && typeof e === 'object' && 'text' in e ? String((e as { text: unknown }).text) : ''))
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !/placeholder|todo|lorem|\[.*\]/i.test(s));
}

/** The message for one calendar date, or null if that day has none (3-a-week). */
export function messageForDate(date: Date, input: PlannerInput, index = 0): NotificationMessage | null {
  const weekday = date.getDay();
  if (input.frequency === '3week' && !THREE_A_WEEK_DAYS.includes(weekday)) return null;
  const kind = WEEK_THEMES[input.gapStatus][weekday];
  const excerpts = input.excerpts ?? [];
  return buildMessage(kind, {
    taskTitle: findPlanTask(input.plan, kind)?.title,
    excerpt: kind === 'herCircle' && excerpts.length ? excerpts[index % excerpts.length] : undefined,
    direction: input.direction,
  });
}

/** Upcoming notifications: one per eligible day at hour:minute, skipping a time that already passed today. */
export function planNotifications(input: PlannerInput): PlannedNotification[] {
  const from = input.from ?? new Date();
  const days = input.days ?? 14;
  const out: PlannedNotification[] = [];
  let circleIndex = 0;
  for (let d = 0; d < days; d++) {
    const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + d, input.hour, input.minute, 0, 0);
    if (date.getTime() <= from.getTime()) continue;
    const msg = messageForDate(date, input, circleIndex);
    if (!msg) continue;
    if (msg.kind === 'herCircle') circleIndex++;
    out.push({ ...msg, date });
  }
  return out;
}

/** 9, 0 → "9:00 AM" */
export function formatTime(hour: number, minute: number): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
}
