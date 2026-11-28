/**
 * Owner: Ishika. The progress loop's memory, as plain data + pure functions.
 * No React / AsyncStorage here, so the plan engine and the dev script can use it anywhere.
 * The persisted zustand wrapper lives in progressStore.ts.
 */
import { meeraProfile, meeraSkills } from '@/data/meera';
import type { ProfileState } from '@/state/types';

import { addDays, daysBetween } from './dates';

export type SessionType = 'gapStory' | 'behavioral' | 'technical' | 'sprint' | 'refresh';

export interface Skill {
  id: string;
  name: string;
  /** 0-100. Practice only ever moves it up: a hard session is still progress. */
  level: number;
  /** She has refreshed this already, so a return plan can skip its refresh tasks. */
  alreadyRefreshed: boolean;
  source: 'career' | 'addOn';
}

export interface Session {
  /** 'YYYY-MM-DD' */
  date: string;
  type: SessionType;
  /** 0-100 */
  score: number;
  weakSpots: string[];
  /** 1-5 self-rating, or null if she skipped it */
  confidenceBefore: number | null;
  confidenceAfter: number | null;
  /** Skills this session practised (refresh sessions always name one). */
  skillIds?: string[];
  /** Daily refresh question answered in this session, if any. */
  quizId?: string;
  /** The Today/plan task kind that was ticked, if it came from a task. */
  taskKind?: string;
  /** Groups the questions of one practice session with Grace (for the confidence trend). */
  practiceId?: string;
}

export interface WeakSpot {
  label: string;
  type: SessionType;
  /** 'YYYY-MM-DD' */
  lastSeen: string;
}

export interface Streak {
  current: number;
  best: number;
  /** 'YYYY-MM-DD', sorted, unique */
  activeDays: string[];
  /** Days she chose to rest. Rest counts too: they keep the streak alive. */
  restDays: string[];
}

export interface Sprint {
  /** Interview date, 'YYYY-MM-DD' */
  date: string;
  role: string;
  /** Optional, typed by her. The app never states facts about it. */
  company?: string;
  /** The day she set it up: the day-by-day plan runs from here (at most 7 days). */
  startDate: string;
}

export interface ProgressState {
  /** Which profile the skills were seeded from (so a demo reset can re-seed). */
  seededFor: string | null;
  skills: Skill[];
  sessions: Session[];
  /** Most recent first, at most MAX_WEAK_SPOTS. */
  weakSpots: WeakSpot[];
  streak: Streak;
  gapStoryDraft: string;
  bestGapStory: string | null;
  sprint: Sprint | null;
  /** How many unfinished tasks have quietly moved forward to a later day, in total. */
  rolledOver: number;
  /** The latest roll-forward, so Today can mention it quietly on that day. */
  lastRollover: { date: string; count: number } | null;
  /** What Grace said she would focus on next time. */
  graceNextFocus: string | null;
}

export const MAX_WEAK_SPOTS = 6;
/** A skill at or above this level counts as refreshed. */
export const REFRESHED_LEVEL = 70;

export const emptyProgress = (): ProgressState => ({
  seededFor: null,
  skills: [],
  sessions: [],
  weakSpots: [],
  streak: { current: 0, best: 0, activeDays: [], restDays: [] },
  gapStoryDraft: '',
  bestGapStory: null,
  sprint: null,
  rolledOver: 0,
  lastRollover: null,
  graceNextFocus: null,
});

export const skillId = (name: string) =>
  name
    .toLowerCase()
    .replace(/\//g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** Short key that changes whenever a different persona/profile is loaded. */
export const profileKey = (p: ProfileState) =>
  [p.gapStatus, p.breakLength, p.timeline, p.stayReadyPace, p.targetRoleId, p.experienceText.length].join('|');

/** Starting levels are a simple rule, not a measurement: skills she used before = 40, new tools = 15. */
const CAREER_START = 40;
const NEW_TOOL_START = 15;

/** Skills the QA Automation path adds on top of her career skills (from the resume add-ons). */
const QA_ADD_ON_SKILLS = ['Playwright', 'CI/CD', 'Test design'];

export function seedProgress(profile: ProfileState): ProgressState {
  const isMeera = profile.experienceText === meeraProfile.experienceText;
  const career: string[] = isMeera ? [...meeraSkills.career] : [];
  const addOns: string[] =
    profile.targetRoleId === 'qa-automation' || isMeera ? QA_ADD_ON_SKILLS : [];

  const skills: Skill[] = [];
  for (const name of career) skills.push({ id: skillId(name), name, level: CAREER_START, alreadyRefreshed: false, source: 'career' });
  for (const name of addOns) {
    if (skills.some((s) => s.id === skillId(name))) continue; // "Test design" is already a career skill
    skills.push({ id: skillId(name), name, level: NEW_TOOL_START, alreadyRefreshed: false, source: 'addOn' });
  }
  return { ...emptyProgress(), seededFor: profileKey(profile), skills };
}

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
const uniqSorted = (xs: string[]) => [...new Set(xs)].sort();

/**
 * Consecutive days, ending today (or yesterday, so the streak isn't "lost" before the day is
 * over), on which she either practised or chose to rest.
 */
export function computeStreak(activeDays: string[], restDays: string[], today: string): number {
  const days = new Set([...activeDays, ...restDays]);
  let cursor = days.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (days.has(cursor)) {
    n++;
    cursor = addDays(cursor, -1);
  }
  return n;
}

function withStreak(state: ProgressState, streak: Pick<Streak, 'activeDays' | 'restDays'>, today: string): Streak {
  const current = computeStreak(streak.activeDays, streak.restDays, today);
  return { ...streak, current, best: Math.max(state.streak.best, current) };
}

/** Practice nudges a skill up by 2-7 points depending on how it went. Never down. */
export const levelGain = (score: number) => 2 + Math.round(clamp(score) / 20);

export function applySession(state: ProgressState, session: Session): ProgressState {
  const s: Session = { ...session, score: clamp(session.score) };
  const targets = new Set(s.skillIds ?? []);

  const skills = state.skills.map((sk) => {
    if (!targets.has(sk.id)) return sk;
    const level = clamp(sk.level + levelGain(s.score));
    return { ...sk, level, alreadyRefreshed: sk.alreadyRefreshed || level >= REFRESHED_LEVEL };
  });

  // A good session (75+) of the same type clears that type's old weak spots it no longer shows.
  const cleared = (w: WeakSpot) => w.type === s.type && s.score >= 75 && !s.weakSpots.includes(w.label);
  const fresh: WeakSpot[] = s.weakSpots.map((label) => ({ label, type: s.type, lastSeen: s.date }));
  const weakSpots = [
    ...fresh,
    ...state.weakSpots.filter((w) => !cleared(w) && !s.weakSpots.includes(w.label)),
  ].slice(0, MAX_WEAK_SPOTS);

  const activeDays = uniqSorted([...state.streak.activeDays, s.date]);
  return {
    ...state,
    skills,
    weakSpots,
    sessions: [...state.sessions, s],
    streak: withStreak(state, { activeDays, restDays: state.streak.restDays }, s.date),
  };
}

export function applyRestDay(state: ProgressState, date: string): ProgressState {
  const restDays = uniqSorted([...state.streak.restDays, date]);
  return { ...state, streak: withStreak(state, { activeDays: state.streak.activeDays, restDays }, date) };
}

/** Weak spots seen in the last `days` days, most recent first. */
export function recentWeakSpots(state: ProgressState, today: string, days = 14): WeakSpot[] {
  return state.weakSpots.filter((w) => daysBetween(w.lastSeen, today) <= days);
}

/** Keep-warm sessions in a month = distinct days she practised (three ticks on one day = one session). */
export const sessionsInMonth = (state: ProgressState, month: string) =>
  new Set(state.sessions.filter((s) => s.date.startsWith(month)).map((s) => s.date)).size;

/** Distinct practice days between two dates, inclusive. */
export const practiceDaysBetween = (state: ProgressState, from: string, to: string) =>
  new Set(state.sessions.filter((s) => s.date >= from && s.date <= to).map((s) => s.date)).size;

export const isActiveDay = (state: ProgressState, date: string) => state.streak.activeDays.includes(date);
export const isRestDay = (state: ProgressState, date: string) => state.streak.restDays.includes(date);

/** Set confidence-after on every question of one practice session. */
export function applyPracticeConfidence(state: ProgressState, practiceId: string, after: number): ProgressState {
  return { ...state, sessions: state.sessions.map((s) => (s.practiceId === practiceId ? { ...s, confidenceAfter: after } : s)) };
}

export interface ConfidencePoint {
  practiceId: string;
  date: string;
  type: SessionType;
  before: number;
  after: number;
}

/** One point per finished practice session (before and after both given), oldest first. */
export function confidenceTrend(state: ProgressState, limit = 6): ConfidencePoint[] {
  const seen = new Map<string, ConfidencePoint>();
  for (const s of state.sessions) {
    if (!s.practiceId || s.confidenceBefore == null || s.confidenceAfter == null || seen.has(s.practiceId)) continue;
    seen.set(s.practiceId, { practiceId: s.practiceId, date: s.date, type: s.type, before: s.confidenceBefore, after: s.confidenceAfter });
  }
  return [...seen.values()].slice(-limit);
}
