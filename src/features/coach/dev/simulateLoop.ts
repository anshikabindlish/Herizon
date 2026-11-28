/**
 * Dev only (not bundled: nothing imports it). Proves the coach loop without the app:
 * logs 5 sessions for Meera over 6 days and prints how Today's tasks change.
 *
 *   npx tsx src/features/coach/dev/simulateLoop.ts
 */
import { meeraOnBreakProfile, meeraPlan, meeraProfile } from '@/data/meera';
import type { PlanState } from '@/state/types';

import { addDays } from '../dates';
import { type CoachTask, asCoachTasks, asCoachWeeks, buildPlan, buildToday, completeTask, sprintDays, switchToReturning } from '../planEngine';
import { applyRestDay, applySession, seedProgress, type ProgressState, type Session } from '../progress';

const START = '2026-11-30'; // a Monday

const show = (label: string, plan: PlanState, notice: string | null) => {
  console.log(`\n${label}${notice ? `   (${notice})` : ''}`);
  for (const t of asCoachTasks(plan.today)) console.log(`   [${t.slot}] ${t.title}  · ${t.minutes} min`);
};
const skillLine = (p: ProgressState) =>
  '   skills: ' + p.skills.map((s) => `${s.name} ${s.level}${s.alreadyRefreshed ? '✓' : ''}`).join(', ');

// ---------- Returning: Meera, week 3 of 12 ----------
let progress = seedProgress(meeraProfile);
let plan: PlanState = (({ notice, rolledOver, ...p }) => p)(buildPlan(meeraProfile, progress, meeraPlan, START));
console.log(`MEERA (returning) · week ${plan.currentWeek} of ${plan.weeks.length} · ${asCoachWeeks(plan.weeks)[plan.currentWeek - 1].phase}`);
console.log(skillLine(progress));
show(`Day 1 ${START}`, plan, null);

/** One simulated day: do some of Today, log a session, move to the next day. */
const days: { doSlots: CoachTask['slot'][]; session?: Omit<Session, 'date'>; rest?: boolean; what: string }[] = [
  { what: 'did all 3; CI/CD refresh went well', doSlots: ['refresh', 'rep', 'plan'], session: { type: 'refresh', score: 80, weakSpots: [], confidenceBefore: 2, confidenceAfter: 3, skillIds: ['cicd'] } },
  { what: 'did only the refresh (Playwright, great session)', doSlots: ['refresh'], session: { type: 'refresh', score: 90, weakSpots: [], confidenceBefore: 2, confidenceAfter: 4, skillIds: ['playwright'] } },
  { what: 'did all 3; a behavioural answer left out its Result', doSlots: ['refresh', 'rep', 'plan'], session: { type: 'behavioral', score: 55, weakSpots: ['STAR: the Result step'], confidenceBefore: 2, confidenceAfter: 3 } },
  { what: 'rest day (rest counts too: streak kept)', doSlots: [], rest: true },
  { what: 'did all 3; technical answer: locators were shaky', doSlots: ['refresh', 'rep', 'plan'], session: { type: 'technical', score: 50, weakSpots: ['Playwright locators'], confidenceBefore: 2, confidenceAfter: 2, skillIds: ['playwright'] } },
  { what: 'did all 3; strong STAR answer (clears that weak spot)', doSlots: ['refresh', 'rep', 'plan'], session: { type: 'behavioral', score: 85, weakSpots: [], confidenceBefore: 3, confidenceAfter: 4 } },
];

let date = START;
let sessionNo = 0;
days.forEach((d, i) => {
  for (const t of asCoachTasks(plan.today)) if (d.doSlots.includes(t.slot)) plan = { ...plan, ...completeTask(plan, t.id) };
  if (d.session) progress = applySession(progress, { ...d.session, date });
  if (d.rest) progress = applyRestDay(progress, date);
  console.log(`   -> ${d.what}${d.session ? `  [session ${++sessionNo}: ${d.session.type}, score ${d.session.score}]` : ''}`);

  date = addDays(date, 1);
  const t = buildToday(plan, progress, date);
  plan = { ...plan, today: t.today };
  show(`Day ${i + 2} ${date}`, plan, t.notice);
  console.log(skillLine(progress));
  console.log(`   streak: ${progress.streak.current} (best ${progress.streak.best}) · weak spots: ${progress.weakSpots.map((w) => w.label).join('; ') || 'none'}`);
});

// ---------- On break: Meera, 2 years in, light pace ----------
let breakProgress = seedProgress(meeraOnBreakProfile);
const onBreak = buildPlan(meeraOnBreakProfile, breakProgress, { ...meeraPlan, mode: 'stayReady', weeks: [], today: [], currentWeek: 0 }, START);
console.log(`\n\nMEERA (on break, light pace) · ${onBreak.weeks.length} weeks this month, week ${onBreak.currentWeek}`);
show(`Mon ${START} (a session day)`, onBreak, null);
show(`Tue ${addDays(START, 1)} (off-pace day)`, { ...onBreak, ...buildToday({ ...onBreak, today: [] }, breakProgress, addDays(START, 1), 'light') }, null);

// ---------- Switch to returning: carries over refreshed skills + gap story draft ----------
breakProgress = { ...breakProgress, gapStoryDraft: 'I spent two years caring for family, and kept my skills warm with Playwright.' };
breakProgress = { ...breakProgress, skills: breakProgress.skills.map((s) => (s.id === 'java' ? { ...s, level: 72, alreadyRefreshed: true } : s)) };
let switched: Partial<PlanState> = {};
switchToReturning(
  { switchToReturning: () => console.log('\n\nswitchToReturning(): gapStatus -> returning'), updateProfile: () => {}, setPlan: (p) => (switched = p) },
  breakProgress,
  START,
  'upskill3',
);
console.log('Week 1 of the new return plan (Java marked refreshed, draft exists):');
for (const t of asCoachTasks(asCoachWeeks(switched.weeks ?? [])[0].tasks)) console.log(`   - ${t.title}`);

// ---------- Interview Sprint: takes over Today ----------
const sprint = { date: addDays(START, 6), role: 'QA Automation Engineer', company: 'Employer A', startDate: START };
progress = { ...progress, sprint };
console.log(`\n\nINTERVIEW SPRINT · ${sprint.role} at ${sprint.company} on ${sprint.date} (set up ${START})`);
for (const d of sprintDays(sprint)) console.log(`   ${d.date} [${d.type}] ${d.tasks.map((t) => t.title).join(' | ')}`);
const sprintToday = buildToday({ ...plan, today: [] }, progress, addDays(START, 2));
show(`Today on ${addDays(START, 2)} during the sprint`, { ...plan, today: sprintToday.today }, null);
