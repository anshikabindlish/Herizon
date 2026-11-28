/**
 * Notification copy library. Tone: warm, no guilt, no streak-shaming, rest counts.
 * At most ONE notification per day. Content depends on gapStatus and weekday.
 *
 * HerCircle lines may ONLY use real excerpts from GET {API_BASE_URL}/api/companion/neha/excerpts.
 * If there are none, use HERCIRCLE_FALLBACK. Never invent quotes.
 */
import type { GapStatus } from '@/state/types';

export type NotificationKind =
  // returning
  | 'refresh'
  | 'gapStory'
  | 'offer'
  | 'moneyTip'
  // on break
  | 'keepWarm'
  | 'logActivity'
  | 'roleToWatch'
  | 'runwayTip'
  // both
  | 'herCircle'
  | 'rest';

/** Weekday (0 = Sunday … 6 = Saturday) → what that day's notification is about. */
export const WEEK_THEMES: Record<GapStatus, Record<number, NotificationKind>> = {
  returning: { 1: 'refresh', 2: 'gapStory', 3: 'herCircle', 4: 'offer', 5: 'moneyTip', 6: 'rest', 0: 'rest' },
  onBreak: { 1: 'keepWarm', 2: 'logActivity', 3: 'herCircle', 4: 'roleToWatch', 5: 'runwayTip', 6: 'rest', 0: 'rest' },
};

/** "3 a week" keeps only Mon / Wed / Fri. */
export const THREE_A_WEEK_DAYS = [1, 3, 5];

/** Where tapping each notification lands. */
export const DEEP_LINKS: Record<NotificationKind, string> = {
  refresh: '/grow',
  gapStory: '/grow',
  offer: '/terms/offers',
  moneyTip: '/wealth/benefits',
  keepWarm: '/grow',
  logActivity: '/home?log=1',
  roleToWatch: '/worth/roles',
  runwayTip: '/wealth',
  herCircle: '/circle',
  rest: '/home',
};

export const HERCIRCLE_FALLBACK = "Neha's story is waiting in HerCircle";

export interface MessageContext {
  /** Title of her real plan task for this kind, if the plan has one. */
  taskTitle?: string;
  /** A real, consented excerpt from Neha's conversation, verbatim. */
  excerpt?: string;
  /** e.g. "QA Automation" */
  direction?: string;
}

export interface NotificationMessage {
  kind: NotificationKind;
  title: string;
  body: string;
  url: string;
}

export function buildMessage(kind: NotificationKind, ctx: MessageContext = {}): NotificationMessage {
  const m = (title: string, body: string): NotificationMessage => ({ kind, title, body, url: DEEP_LINKS[kind] });
  switch (kind) {
    case 'refresh':
      return ctx.taskTitle
        ? m('Your 10-minute refresh', `Today's plan: ${ctx.taskTitle}. Ready whenever you are.`)
        : m('Your 10-minute refresh', 'A short refresh is ready whenever you are. Ten minutes, at your pace.');
    case 'gapStory':
      return ctx.taskTitle
        ? m('One gap-story rep', `Today's plan: ${ctx.taskTitle}. Say it out loud once; it gets easier.`)
        : m('One gap-story rep', 'Say your career-break story out loud once today. It gets easier every time.');
    case 'offer':
      return m('Something new for you', 'Have a look at your offers and opportunities when you have a moment.');
    case 'moneyTip':
      return m('A money tip', 'Benefit deadlines can sneak up. A quick look at "Money you might be missing" could help.');
    case 'keepWarm':
      return ctx.taskTitle
        ? m('A small keep-warm', `If today feels right: ${ctx.taskTitle}. Fifteen minutes is plenty.`)
        : m('A small keep-warm', 'One 15-minute task to keep your skills warm, only if today feels right.');
    case 'logActivity':
      return m('It all counts', 'Log something you did this week, it counts.');
    case 'roleToWatch':
      return m(
        'A role to watch',
        `See what's changing in ${ctx.direction ?? 'your field'} and what's worth keeping warm.`,
      );
    case 'runwayTip':
      return m('A gentle money check-in', 'Your break runway and benefits you might be missing are in HerWealth, whenever you want them.');
    case 'herCircle':
      return ctx.excerpt
        ? m('From HerCircle', `"${ctx.excerpt}" (from Neha's story)`)
        : m('From HerCircle', HERCIRCLE_FALLBACK);
    case 'rest':
    default:
      return m('Rest counts too', 'Nothing to do today. Rest is part of the plan.');
  }
}
