/**
 * Owner: Ishika. Gap Coach plan engine. Deterministic: same inputs, same plan. No AI.
 *
 *   RETURNING  buildReturnPlan  : 4 / 12 / 24 weeks, Refresh -> Build portfolio -> Launch.
 *   ON BREAK   buildStayReadyPlan: no end date, paced light (3x a week) or steady (daily), 15 min.
 *   THE LOOP   buildToday       : 3 tasks a day, steered by low skills + recent weak spots;
 *                                 unfinished tasks quietly move forward. No guilt language.
 *
 * PlanWeek / PlanTask (shared types) are extended here with CoachWeek / CoachTask. The extra
 * fields are persisted by setPlan as-is; read them back with asCoachWeeks / asCoachTasks.
 */
import { meeraOffers, meeraResumeAddOns, meeraRoles } from '@/data/meera';
import type { AppActions } from '@/state/store';
import type { PlanState, PlanTask, PlanWeek, ProfileState, StayReadyPace, Timeline } from '@/state/types';

import { addDays, daysBetween, daysInMonth, monthKey, weekday, weekOfMonth } from './dates';
import { hasDemand, skillPriority, type DemandMap } from './demand';
import { recentWeakSpots, sessionsInMonth, type ProgressState, type Session, type SessionType, type Skill, type Sprint } from './progress';

// ---------- Types ----------

export type PhaseName = 'Refresh' | 'Build portfolio' | 'Launch' | 'Stay ready';
export type CoachTaskKind =
  | 'course'
  | 'refresh'
  | 'portfolio'
  | 'gapStory'
  | 'behavioral'
  | 'technical'
  | 'sprint'
  | 'resume'
  | 'roles'
  | 'terms'
  | 'offers'
  | 'keepWarm'
  | 'logActivity'
  | 'review'
  | 'research'
  | 'rest';

export interface CoachTask extends PlanTask {
  kind: CoachTaskKind;
  minutes: number;
  skillId?: string;
  /** Today tasks only: the day they were picked for, and the plan task they point at. */
  date?: string;
  slot?: 'refresh' | 'rep' | 'plan' | 'sprint';
  ref?: string;
}

export interface CoachWeek extends PlanWeek {
  phase: PhaseName;
  milestone: string;
  tasks: CoachTask[];
}

export const asCoachWeeks = (weeks: PlanWeek[]) => weeks as CoachWeek[];
export const asCoachTasks = (tasks: PlanTask[]) => tasks as CoachTask[];

// ---------- Return plan ----------

export const TIMELINE_WEEKS: Record<Timeline, number> = { asap: 4, upskill3: 12, retrain6: 24 };
export const RETURN_PHASES: PhaseName[] = ['Refresh', 'Build portfolio', 'Launch'];

/** Refresh / Build / Launch lengths. 12 -> 4/4/4, 4 -> 1/1/2, 24 -> 8/8/8. */
export function phaseLengths(total: number): [number, number, number] {
  const refresh = Math.max(1, Math.round(total / 3));
  const build = Math.max(1, Math.round(total / 3));
  return [refresh, build, Math.max(1, total - refresh - build)];
}

type TaskSeed = Omit<CoachTask, 'id' | 'done'>;
interface WeekTemplate {
  milestone: string;
  tasks: TaskSeed[];
}

const addOn = (id: (typeof meeraResumeAddOns)[number]['id']) => meeraResumeAddOns.find((a) => a.id === id)!.title;
const COURSE = addOn('playwright'); // "Playwright course"
const PROJECT = addOn('portfolio'); // "Portfolio project"
const CICD = addOn('cicd'); // "CI/CD refresher"
const TARGET_ROLE = meeraRoles[0].title; // "QA Automation Engineer"
const WATCH_ROLE = meeraRoles[1].title; // "Technical Business Analyst"
const EMPLOYERS = meeraOffers.map((o) => o.employer).join(', ').replace(/, ([^,]*)$/, ' and $1'); // "Employer A, Employer B and Employer C"

/** The 12-week plan, 4 template weeks per phase. Other timelines are scaled from these. */
const TEMPLATES: Record<'Refresh' | 'Build portfolio' | 'Launch', WeekTemplate[]> = {
  Refresh: [
    {
      milestone: 'Set up Playwright and run your first test',
      tasks: [
        { title: `${COURSE}: setup and your first test`, kind: 'course', minutes: 30, skillId: 'playwright' },
        { title: 'Refresh: Java basics', kind: 'refresh', minutes: 15, skillId: 'java' },
        { title: 'Refresh: the test pyramid', kind: 'refresh', minutes: 15, skillId: 'test-design' },
        { title: 'Write the first line of your gap story', kind: 'gapStory', minutes: 10 },
      ],
    },
    {
      milestone: 'Write tests for a simple login page',
      tasks: [
        { title: `${COURSE}: locators and assertions`, kind: 'course', minutes: 30, skillId: 'playwright' },
        { title: 'Refresh: SQL joins', kind: 'refresh', minutes: 15, skillId: 'sql' },
        { title: 'Refresh: REST API basics', kind: 'refresh', minutes: 15, skillId: 'rest-apis' },
        { title: 'Say your gap story out loud once', kind: 'gapStory', minutes: 10 },
      ],
    },
    {
      milestone: 'Organise your tests with page objects',
      tasks: [
        { title: `${COURSE}: page objects and fixtures`, kind: 'course', minutes: 30, skillId: 'playwright' },
        { title: 'Write 3 API tests with Playwright', kind: 'course', minutes: 20, skillId: 'rest-apis' },
        { title: 'Refresh: test design for edge cases', kind: 'refresh', minutes: 15, skillId: 'test-design' },
        { title: 'One gap story rep', kind: 'gapStory', minutes: 10 },
      ],
    },
    {
      milestone: `Finish the ${COURSE}`,
      tasks: [
        { title: `${COURSE}: final module`, kind: 'course', minutes: 30, skillId: 'playwright' },
        { title: 'Run your tests in two browsers', kind: 'course', minutes: 20, skillId: 'playwright' },
        { title: 'Note 3 things you learned, for your resume', kind: 'resume', minutes: 10 },
        { title: 'One gap story rep', kind: 'gapStory', minutes: 10 },
      ],
    },
  ],
  'Build portfolio': [
    {
      milestone: `Choose and scope your ${PROJECT.toLowerCase()}`,
      tasks: [
        { title: 'Pick a demo site to test and write a short test plan', kind: 'portfolio', minutes: 20, skillId: 'test-design' },
        { title: `${PROJECT}: set up the repo with Playwright`, kind: 'portfolio', minutes: 30, skillId: 'playwright' },
        { title: 'Answer 1 behavioural question with STAR', kind: 'behavioral', minutes: 15 },
      ],
    },
    {
      milestone: 'Cover the main user journeys',
      tasks: [
        { title: `${PROJECT}: tests for 3 key journeys`, kind: 'portfolio', minutes: 30, skillId: 'playwright' },
        { title: `${PROJECT}: add API checks`, kind: 'portfolio', minutes: 20, skillId: 'rest-apis' },
        { title: 'Answer 1 behavioural question with STAR', kind: 'behavioral', minutes: 15 },
      ],
    },
    {
      milestone: 'Run your tests in CI',
      tasks: [
        { title: `${CICD}: pipeline basics`, kind: 'course', minutes: 30, skillId: 'cicd' },
        { title: `${PROJECT}: add a CI workflow`, kind: 'portfolio', minutes: 30, skillId: 'cicd' },
        { title: 'One gap story rep', kind: 'gapStory', minutes: 10 },
      ],
    },
    {
      milestone: `Polish and publish your ${PROJECT.toLowerCase()}`,
      tasks: [
        { title: `${CICD}: test reports and failures`, kind: 'course', minutes: 20, skillId: 'cicd' },
        { title: `${PROJECT}: write the README`, kind: 'portfolio', minutes: 20 },
        { title: 'Ask a former colleague to look it over', kind: 'review', minutes: 10, skillId: 'mentoring' },
      ],
    },
  ],
  Launch: [
    {
      milestone: 'Relaunch your resume',
      tasks: [
        { title: `Add Playwright, CI/CD and your ${PROJECT.toLowerCase()} to your resume`, kind: 'resume', minutes: 30 },
        { title: 'Record a full answer to "Tell me about the gap"', kind: 'gapStory', minutes: 15 },
        { title: `Read 2 ${TARGET_ROLE} postings`, kind: 'roles', minutes: 15 },
      ],
    },
    {
      milestone: 'Interview practice: your gap story and STAR',
      tasks: [
        { title: 'Gap story mock interview', kind: 'gapStory', minutes: 15 },
        { title: 'Answer 2 behavioural questions using your break experience', kind: 'behavioral', minutes: 20 },
        { title: 'Answer 1 technical QA question', kind: 'technical', minutes: 15, skillId: 'test-design' },
      ],
    },
    {
      milestone: 'Interview practice: technical',
      tasks: [
        { title: 'Answer 2 technical QA questions', kind: 'technical', minutes: 20, skillId: 'playwright' },
        { title: `Walk through your ${PROJECT.toLowerCase()} out loud`, kind: 'technical', minutes: 15, skillId: 'playwright' },
        { title: `Look at a role to watch: ${WATCH_ROLE}`, kind: 'roles', minutes: 10 },
      ],
    },
    {
      milestone: 'Launch: publish your terms and review offers',
      tasks: [
        { title: 'Publish your terms to HerTerms', kind: 'terms', minutes: 15 },
        { title: `Review pitches from ${EMPLOYERS}`, kind: 'offers', minutes: 20 },
        { title: 'Save the best version of your gap story', kind: 'gapStory', minutes: 15 },
      ],
    },
  ],
};

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** Stretch or compress a phase's 4 template weeks to `length` weeks. */
function scalePhase(templates: WeekTemplate[], length: number): WeekTemplate[] {
  const K = templates.length;
  const out: WeekTemplate[] = [];
  for (let j = 0; j < length; j++) {
    const from = Math.floor((j * K) / length);
    const to = Math.max(from + 1, Math.floor(((j + 1) * K) / length));
    const group = templates.slice(from, to);
    if (group.length === 1) {
      // Stretching: one template spans several weeks.
      const span = templates.length < length ? Math.round(length / K) : 1;
      const part = span > 1 ? (j % span) + 1 : 0;
      out.push({
        milestone: part ? `${group[0].milestone} (part ${part} of ${span})` : group[0].milestone,
        tasks: part > 1 ? group[0].tasks.map((t) => ({ ...t, title: `${t.title} (continued)` })) : group[0].tasks,
      });
    } else {
      // Compressing: several templates share one week; keep each one's top 2 tasks, max 5.
      const seen = new Set<string>();
      const tasks = group
        .flatMap((g) => g.tasks.slice(0, 2))
        .filter((t) => (seen.has(t.title) ? false : (seen.add(t.title), true)))
        .slice(0, 5);
      out.push({ milestone: `${group[0].milestone}, then ${lowerFirst(group[group.length - 1].milestone)}`, tasks });
    }
  }
  return out;
}

export interface ReturnPlanOptions {
  timeline?: Timeline | null;
  /** Keep the week she's on (Meera is in week 3). Defaults to 1. */
  currentWeek?: number;
  /** Market demand per skill (from free market signals): orders the Refresh tasks. */
  demand?: DemandMap;
}

/**
 * Order each Refresh-phase week by skill priority (demand x growth x room to grow), highest first.
 * Tasks without a skill keep their order after them. Deterministic; ids don't change, so done
 * flags are kept.
 */
export function orderRefreshTasks(weeks: CoachWeek[], progress: ProgressState, demand: DemandMap | undefined): CoachWeek[] {
  if (!hasDemand(demand)) return weeks;
  const level = (id: string) => progress.skills.find((s) => s.id === id)?.level ?? 50;
  const prio = (t: CoachTask) => (t.skillId ? skillPriority({ id: t.skillId, level: level(t.skillId) }, demand) : -1);
  return weeks.map((w) =>
    w.phase !== 'Refresh'
      ? w
      : { ...w, tasks: w.tasks.map((t, i) => ({ t, i })).sort((a, b) => prio(b.t) - prio(a.t) || a.i - b.i).map((x) => x.t) },
  );
}

/**
 * Return plan. Skips refresh/course tasks for skills already marked refreshed, and if she drafted
 * a gap story on her break, week 1 polishes that draft instead of starting from a blank page.
 */
export function buildReturnPlan(progress: ProgressState, opts: ReturnPlanOptions = {}): Pick<PlanState, 'mode' | 'weeks' | 'currentWeek'> {
  const total = TIMELINE_WEEKS[opts.timeline ?? 'upskill3'];
  const lengths = phaseLengths(total);
  const refreshed = new Set(progress.skills.filter((s) => s.alreadyRefreshed).map((s) => s.id));
  const currentWeek = Math.min(Math.max(opts.currentWeek ?? 1, 1), total);
  const hasDraft = progress.gapStoryDraft.trim().length > 0;

  const weeks: CoachWeek[] = [];
  RETURN_PHASES.forEach((phase, p) => {
    for (const tpl of scalePhase(TEMPLATES[phase as keyof typeof TEMPLATES], lengths[p])) {
      const week = weeks.length + 1;
      let seeds = tpl.tasks.filter((t) => !((t.kind === 'refresh' || t.kind === 'course') && t.skillId && refreshed.has(t.skillId)));
      if (hasDraft && week === 1) {
        seeds = seeds.map((t) => (t.kind === 'gapStory' ? { ...t, title: 'Polish the gap story you drafted on your break' } : t));
      }
      if (seeds.length < 3) {
        seeds = [...seeds, { title: 'Look back at what you did this week', kind: 'review', minutes: 10 }];
      }
      weeks.push({
        week,
        phase,
        milestone: tpl.milestone,
        tasks: seeds.map((t, i) => ({ ...t, id: `w${week}-t${i + 1}`, done: week < currentWeek })),
      });
    }
  });
  return { mode: 'return', weeks: orderRefreshTasks(weeks, progress, opts.demand), currentWeek };
}

// ---------- Stay-ready plan (on break) ----------

export const SESSION_MINUTES = 15;
export const sessionsPerWeek = (pace: StayReadyPace | null) => (pace === 'steady' ? 7 : 3);
/** Light pace keeps Mon / Wed / Fri; steady is every day. */
export const isSessionDay = (pace: StayReadyPace | null, date: string) =>
  pace === 'steady' || [1, 3, 5].includes(weekday(date));

const byLevel = (skills: Skill[]) => [...skills].sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));

/** The current month as weeks (no end date: next month is simply built next month). */
export function buildStayReadyPlan(
  progress: ProgressState,
  pace: StayReadyPace | null,
  date: string,
): Pick<PlanState, 'mode' | 'weeks' | 'currentWeek'> {
  const month = monthKey(date);
  const weekCount = Math.ceil(daysInMonth(date) / 7);
  const perWeek = sessionsPerWeek(pace);
  const skills = byLevel(progress.skills);
  const hasDraft = progress.gapStoryDraft.trim().length > 0;

  const weeks: CoachWeek[] = [];
  for (let w = 1; w <= weekCount; w++) {
    const focus = skills.length ? [skills[(w - 1) % skills.length], skills[w % skills.length]] : [];
    const tasks: CoachTask[] = [];
    for (let i = 0; i < perWeek; i++) {
      const sk = focus[i % Math.max(focus.length, 1)];
      tasks.push({
        id: `${month}-w${w}-k${i + 1}`,
        title: sk ? `Keep-warm: ${sk.name}` : 'Keep-warm session',
        kind: 'keepWarm',
        minutes: SESSION_MINUTES,
        skillId: sk?.id,
        done: false,
      });
    }
    tasks.push({ id: `${month}-w${w}-log`, title: 'Log a break activity', kind: 'logActivity', minutes: 5, done: false });
    if (w === 2) {
      tasks.push({
        id: `${month}-w${w}-story`,
        title: hasDraft ? 'Add one line to your gap story draft' : 'Draft your gap story: one line is enough',
        kind: 'gapStory',
        minutes: 10,
        done: false,
      });
    }
    const names = [...new Set(focus.map((f) => f.name))];
    weeks.push({
      week: w,
      phase: 'Stay ready',
      milestone: w === 2 ? 'Start your gap story draft, early and unhurried' : names.length ? `Keep ${names.join(' and ')} warm` : 'Keep your skills warm',
      tasks,
    });
  }
  return { mode: 'stayReady', weeks, currentWeek: weekOfMonth(date) };
}

/** Soft countdown from "When might you return?". Ranges stay ranges: no made-up precision. */
export function returnCountdown(expectedReturn: ProfileState['expectedReturn']): string | null {
  switch (expectedReturn) {
    case 'within3':
      return 'About 3 months or less to go';
    case '3to12':
      return 'About 3 to 12 months to go';
    case '1yearPlus':
      return 'About a year or more to go';
    default:
      return null;
  }
}

// ---------- The loop: Today ----------

export interface TodayResult {
  today: CoachTask[];
  /** Unfinished tasks from an earlier day that moved forward. */
  rolledOver: number;
  /** Gentle, never guilt: e.g. "We moved 2 tasks to today." */
  notice: string | null;
}

const REP_TITLES: Record<'gapStory' | 'behavioral' | 'technical', string> = {
  gapStory: 'Practise your gap story (1 rep)',
  behavioral: 'Answer 1 behavioural question with STAR',
  technical: 'Answer 1 technical QA question',
};

/** Phase of a week in the plan. */
const phaseOf = (plan: PlanState, week: number) => asCoachWeeks(plan.weeks).find((w) => w.week === week)?.phase;

function lastPractised(progress: ProgressState, type: SessionType): string {
  for (let i = progress.sessions.length - 1; i >= 0; i--) if (progress.sessions[i].type === type) return progress.sessions[i].date;
  return '';
}

function pickRefreshSkill(progress: ProgressState, date: string, demand?: DemandMap): Skill | null {
  const weak = recentWeakSpots(progress, date).map((w) => w.label.toLowerCase());
  const pool = progress.skills.filter((s) => !s.alreadyRefreshed);
  const candidates = pool.length ? pool : progress.skills;
  if (!candidates.length) return null;
  const isWeak = (s: Skill) => weak.some((w) => w.includes(s.name.toLowerCase()));
  if (hasDemand(demand)) {
    // Market-aware: highest priority first; a recent weak spot counts 1.5x.
    const score = (s: Skill) => skillPriority(s, demand) * (isWeak(s) ? 1.5 : 1);
    return [...candidates].sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name))[0];
  }
  const priority = (s: Skill) => s.level - (weak.some((w) => w.includes(s.name.toLowerCase())) ? 20 : 0);
  return [...candidates].sort((a, b) => priority(a) - priority(b) || a.name.localeCompare(b.name))[0];
}

/**
 * Pick today's 3 tasks: a 10-minute refresh, a gap-story or question rep, and one plan task.
 * On break a session day is 3 x 5 minutes (one 15-min session); off-pace days ask only for an optional log.
 */
export function buildToday(
  plan: PlanState,
  progress: ProgressState,
  date: string,
  pace: StayReadyPace | null = null,
  demand?: DemandMap,
): TodayResult {
  const prev = asCoachTasks(plan.today);
  const prevDate = prev[0]?.date;
  if (prevDate === date) return { today: prev, rolledOver: 0, notice: null };

  const unfinished = prevDate && prevDate < date ? prev.filter((t) => !t.done) : [];
  const onBreak = plan.mode === 'stayReady';
  const weak = recentWeakSpots(progress, date);
  const today: CoachTask[] = [];
  const n = unfinished.length;
  const notice = n ? `We moved ${n} task${n === 1 ? '' : 's'} to today.` : null;

  // Interview Sprint takes over Today for its days.
  const sprintDay = progress.sprint ? sprintDays(progress.sprint).find((d) => d.date === date) : undefined;
  if (sprintDay) {
    const tasks = sprintDay.tasks.map((t, i) => ({ ...t, id: `${date}:sprint:${i + 1}`, slot: 'sprint' as const, date, done: false }));
    return { today: tasks, rolledOver: n, notice };
  }

  // On break, a day off her pace (light = Mon/Wed/Fri) gets one small, optional task.
  if (onBreak && !isSessionDay(pace, date)) {
    today.push({ id: `${date}:plan`, title: 'Log a break activity (optional)', kind: 'logActivity', minutes: 5, slot: 'plan', date, done: false });
    return { today, rolledOver: n, notice };
  }

  // 1. Refresh: lowest skill, pulled forward by recent weak spots.
  const sk = pickRefreshSkill(progress, date, demand);
  const refreshMinutes = onBreak ? 5 : 10;
  today.push({
    id: `${date}:refresh`,
    title: sk ? `${refreshMinutes}-min refresh: ${sk.name}` : `${refreshMinutes}-min refresh`,
    kind: 'refresh',
    minutes: refreshMinutes,
    skillId: sk?.id,
    slot: 'refresh',
    date,
    done: false,
  });

  // 2. Rep: sprint countdown (before its 7 days start) > gap story draft (on break) > latest weak spot's type > least recently practised.
  if (progress.sprint && progress.sprint.date >= date) {
    const days = daysBetween(date, progress.sprint.date);
    today.push({
      id: `${date}:rep`,
      title: `Interview Sprint: ${progress.sprint.role}, ${days === 0 ? 'today' : `${days} day${days === 1 ? '' : 's'} to go`}`,
      kind: 'sprint',
      minutes: 15,
      slot: 'rep',
      date,
      done: false,
    });
  } else if (onBreak) {
    today.push({
      id: `${date}:rep`,
      title: progress.gapStoryDraft.trim() ? 'Add one line to your gap story draft' : 'Draft your gap story: one line is enough',
      kind: 'gapStory',
      minutes: 5,
      slot: 'rep',
      date,
      done: false,
    });
  } else {
    const phase = phaseOf(plan, plan.currentWeek);
    const allowed: ('gapStory' | 'behavioral' | 'technical')[] =
      phase === 'Refresh' ? ['gapStory'] : phase === 'Build portfolio' ? ['gapStory', 'behavioral'] : ['gapStory', 'behavioral', 'technical'];
    const weakRep = weak.find((w) => w.type === 'gapStory' || w.type === 'behavioral' || w.type === 'technical');
    const type =
      (weakRep?.type as 'gapStory' | 'behavioral' | 'technical' | undefined) ??
      [...allowed].sort((a, b) => lastPractised(progress, a).localeCompare(lastPractised(progress, b)))[0];
    const focus = weak.find((w) => w.type === type)?.label;
    today.push({
      id: `${date}:rep`,
      title: focus ? `${REP_TITLES[type]} · focus: ${focus}` : REP_TITLES[type],
      kind: type,
      minutes: type === 'gapStory' ? 10 : 15,
      slot: 'rep',
      date,
      done: false,
    });
  }

  // 3. Plan task: the next unfinished task of her plan (a missed one simply stays first in line).
  const weeks = asCoachWeeks(plan.weeks);
  const ordered = [
    ...weeks.filter((w) => w.week === plan.currentWeek),
    ...weeks.filter((w) => w.week > plan.currentWeek),
  ].flatMap((w) => w.tasks);
  let next: CoachTask | undefined;
  if (onBreak) {
    next = ordered.find((t) => !t.done && t.kind === 'keepWarm');
  } else {
    next = ordered.find((t) => !t.done);
  }
  today.push(
    next
      ? { ...next, id: `${date}:plan:${next.id}`, ref: next.id, minutes: onBreak ? 5 : next.minutes, slot: 'plan', date, done: false }
      : { id: `${date}:plan`, title: 'Look back at what you did this week', kind: 'review', minutes: 5, slot: 'plan', date, done: false },
  );

  return { today, rolledOver: n, notice };
}

/** Mark a Today task done; a plan-slot task also ticks off the plan task it points at. */
export function completeTask(plan: PlanState, taskId: string): Pick<PlanState, 'today' | 'weeks'> {
  const today = asCoachTasks(plan.today).map((t) => (t.id === taskId ? { ...t, done: true } : t));
  const ref = today.find((t) => t.id === taskId)?.ref;
  const weeks = ref
    ? asCoachWeeks(plan.weeks).map((w) => ({ ...w, tasks: w.tasks.map((t) => (t.id === ref ? { ...t, done: true } : t)) }))
    : plan.weeks;
  return { today, weeks };
}

// ---------- Interview Sprint ----------

export interface SprintDay {
  date: string;
  /** 'prep' | 'rest' (the day before) | 'interview' */
  type: 'prep' | 'rest' | 'interview';
  tasks: TaskSeed[];
}

export const SPRINT_MAX_DAYS = 7;

/** First day of the sprint plan: the day she set it up, but never more than 7 days before. */
export const sprintStart = (sprint: Sprint) =>
  sprint.startDate > addDays(sprint.date, -SPRINT_MAX_DAYS) ? sprint.startDate : addDays(sprint.date, -SPRINT_MAX_DAYS);

/** Is the sprint running on this date (its plan days, up to and including the interview)? */
export const sprintActiveOn = (sprint: Sprint | null, date: string) => !!sprint && date >= sprintStart(sprint) && date <= sprint.date;

/**
 * Day-by-day plan up to 7 days: a gap story rep, 2 behavioural, 2 technical and a company research
 * task spread over the prep days, a rest day the day before, then the interview day.
 * The research task is hers to do: the app never states facts about the company.
 */
export function sprintDays(sprint: Sprint): SprintDay[] {
  const start = sprintStart(sprint);
  const prepDays: string[] = [];
  for (let d = start; d < sprint.date; d = addDays(d, 1)) prepDays.push(d);

  const company = sprint.company?.trim();
  const work: TaskSeed[] = [
    { title: 'Gap story: one full rep, out loud', kind: 'gapStory', minutes: 10 },
    { title: 'Behavioural question 1 with STAR, using your break experience', kind: 'behavioral', minutes: 15 },
    { title: `Technical question 1 for a ${sprint.role}`, kind: 'technical', minutes: 15, skillId: 'test-design' },
    {
      title: company
        ? `Company research (your notes): ${company}. What they make, the team, and 2 questions to ask`
        : 'Company research (your notes): what they make, the team, and 2 questions to ask',
      kind: 'research',
      minutes: 20,
    },
    { title: 'Behavioural question 2 with STAR', kind: 'behavioral', minutes: 15 },
    { title: `Technical question 2 for a ${sprint.role}`, kind: 'technical', minutes: 15, skillId: 'playwright' },
    { title: 'Gap story: your final run-through', kind: 'gapStory', minutes: 10 },
  ];
  const rest: TaskSeed = { title: 'Rest day. Rest counts too: maybe one calm read of your gap story', kind: 'rest', minutes: 0 };

  const days: SprintDay[] = [];
  if (prepDays.length) {
    // Everything except the last prep day is for work; the last one (the day before) is rest.
    const workDays = prepDays.length > 1 ? prepDays.slice(0, -1) : [];
    workDays.forEach((date, i) => {
      const from = Math.floor((i * work.length) / workDays.length);
      const to = Math.floor(((i + 1) * work.length) / workDays.length);
      days.push({ date, type: 'prep', tasks: work.slice(from, to) });
    });
    days.push({ date: prepDays[prepDays.length - 1], type: 'rest', tasks: workDays.length ? [rest] : [work[0], rest] });
  }
  days.push({
    date: sprint.date,
    type: 'interview',
    tasks: [{ title: `Interview day for ${sprint.role}. One slow breath, then your gap story once`, kind: 'gapStory', minutes: 5 }],
  });
  return days;
}

// ---------- Ticking a task ----------

/** What ticking a task logs. 'rest' means mark a rest day instead of a practice session. */
export function sessionForTask(task: CoachTask): Omit<Session, 'date'> | 'rest' {
  if (task.kind === 'rest') return 'rest';
  const base = { score: 70, weakSpots: [], confidenceBefore: null, confidenceAfter: null, taskKind: task.kind };
  if (task.slot === 'sprint') return { ...base, type: 'sprint', skillIds: task.skillId ? [task.skillId] : undefined };
  const type: SessionType =
    task.kind === 'gapStory' || task.kind === 'behavioral' || task.kind === 'technical' || task.kind === 'sprint' ? task.kind : 'refresh';
  return { ...base, type, skillIds: task.skillId ? [task.skillId] : undefined };
}

/** Today needs rebuilding: a new day, or a sprint started / ended since it was picked. */
export function todayNeedsRefresh(plan: PlanState, progress: ProgressState, date: string): boolean {
  const today = asCoachTasks(plan.today);
  if (today[0]?.date !== date) return true;
  return sprintActiveOn(progress.sprint, date) !== (today[0]?.slot === 'sprint');
}

/**
 * Re-pick today's unfinished tasks after practice (weak spots may have changed), keeping what
 * she already ticked. Optionally marks the practice-rep slot done when the session covered it.
 */
export function refreshToday(
  plan: PlanState,
  progress: ProgressState,
  date: string,
  pace: StayReadyPace | null,
  practised?: SessionType,
  demand?: DemandMap,
): CoachTask[] {
  const prev = asCoachTasks(plan.today).filter((t) => t.date === date);
  const fresh = buildToday({ ...plan, today: [] }, progress, date, pace, demand).today;
  return fresh.map((t) => {
    const kept = prev.find((p) => p.done && (p.id === t.id || (p.slot === t.slot && p.slot !== 'sprint')));
    if (kept) return kept;
    const repCovered = practised && t.slot === 'rep' && (t.kind === practised || (practised === 'sprint' && t.kind === 'sprint'));
    return repCovered ? { ...t, done: true } : t;
  });
}

// ---------- Whole plan ----------

/** Does the stored plan still fit the profile, or does it need (re)building? */
export function planNeedsRebuild(plan: PlanState, profile: ProfileState, date: string): boolean {
  const weeks = asCoachWeeks(plan.weeks);
  if (!weeks.length || !weeks[0].milestone) return true;
  if (profile.gapStatus === 'onBreak') return weeks[0].phase !== 'Stay ready' || !weeks[0].tasks[0]?.id.startsWith(monthKey(date));
  return weeks[0].phase === 'Stay ready' || weeks.length !== TIMELINE_WEEKS[profile.timeline ?? 'upskill3'];
}

/** Build the right plan for her gap status, plus Today and this month's keep-warm count. */
export function buildPlan(
  profile: ProfileState,
  progress: ProgressState,
  existing: PlanState,
  date: string,
  demand?: DemandMap,
): PlanState & { notice: string | null; rolledOver: number } {
  const base =
    profile.gapStatus === 'onBreak'
      ? buildStayReadyPlan(progress, profile.stayReadyPace, date)
      : buildReturnPlan(progress, {
          timeline: profile.timeline,
          // Keep her week (Meera: week 3) unless she is just coming over from a stay-ready plan.
          currentWeek: asCoachWeeks(existing.weeks)[0]?.phase === 'Stay ready' ? 1 : existing.currentWeek || 1,
          demand,
        });
  const plan: PlanState = {
    ...base,
    today: [],
    keepWarmSessionsThisMonth: profile.gapStatus === 'onBreak' ? sessionsInMonth(progress, monthKey(date)) : existing.keepWarmSessionsThisMonth,
  };
  // A rebuild on the same day replaces that day's tasks; tasks from an earlier day can roll forward.
  const prior = asCoachTasks(existing.today)[0]?.date === date ? [] : existing.today;
  const t = buildToday({ ...plan, today: prior }, progress, date, profile.stayReadyPace, demand);
  return { ...plan, today: t.today, notice: t.notice, rolledOver: t.rolledOver };
}

/**
 * onBreak -> returning. Flips gapStatus (keeping break activities and keep-warm progress), then
 * writes a return plan that skips skills she already refreshed and carries over her gap story draft.
 */
export function switchToReturning(
  actions: Pick<AppActions, 'switchToReturning' | 'setPlan' | 'updateProfile'>,
  progress: ProgressState,
  date: string,
  timeline: Timeline,
): void {
  actions.switchToReturning();
  actions.updateProfile({ timeline });
  const plan = buildReturnPlan(progress, { timeline, currentWeek: 1 });
  const t = buildToday({ ...plan, today: [], keepWarmSessionsThisMonth: 0 }, progress, date);
  // keepWarmSessionsThisMonth is left out of the patch, so it carries over untouched.
  actions.setPlan({ ...plan, today: t.today });
}

/** Done / total per phase, for the progress bars. */
export function phaseProgress(plan: PlanState): { phase: PhaseName; done: number; total: number }[] {
  const weeks = asCoachWeeks(plan.weeks);
  const phases = [...new Set(weeks.map((w) => w.phase))];
  return phases.map((phase) => {
    const tasks = weeks.filter((w) => w.phase === phase).flatMap((w) => w.tasks);
    return { phase, done: tasks.filter((t) => t.done).length, total: tasks.length };
  });
}
