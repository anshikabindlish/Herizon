/** Owner: Ishika. Gap Coach: plan engine, progress loop, sprint, quiz bank, Grace's rules, recorder. */
import { describe, expect, it } from '@jest/globals';

import { meeraOnBreakProfile, meeraPlan, meeraProfile } from '@/data/meera';

import { addDays } from '../dates';
import {
  asCoachTasks,
  asCoachWeeks,
  buildPlan,
  buildReturnPlan,
  buildToday,
  phaseLengths,
  refreshToday,
  sessionForTask,
  sprintDays,
} from '../planEngine';
import { applyPracticeConfidence, applyRestDay, applySession, computeStreak, confidenceTrend, seedProgress } from '../progress';
import { questionForToday, quizBankFor, shuffledOptions } from '../quizBank';
import { recorder } from '../recorder';
import { BANK, mockGrace, pickNextQuestion, scoreAnswer, starHint, type GraceRequest } from '../grace/bank';

const MON = '2026-11-30';
const ACTS = ['Ran the school PTA budget', "Taught a kids' coding club", "Built a website for a friend's bakery"];

describe('plan engine', () => {
  it('scales the return plan to 4 / 12 / 24 weeks with Refresh -> Build portfolio -> Launch', () => {
    expect(phaseLengths(12)).toEqual([4, 4, 4]);
    expect(phaseLengths(4)).toEqual([1, 1, 2]);
    expect(phaseLengths(24)).toEqual([8, 8, 8]);
    const p = buildReturnPlan(seedProgress(meeraProfile), { timeline: 'upskill3', currentWeek: 3 });
    const weeks = asCoachWeeks(p.weeks);
    expect(weeks).toHaveLength(12);
    expect(weeks.map((w) => w.phase)).toEqual([...Array(4).fill('Refresh'), ...Array(4).fill('Build portfolio'), ...Array(4).fill('Launch')]);
    for (const w of weeks) {
      expect(w.milestone).toBeTruthy();
      expect(w.tasks.length).toBeGreaterThanOrEqual(3);
      expect(w.tasks.length).toBeLessThanOrEqual(5);
    }
    expect(weeks[0].tasks.every((t) => t.done)).toBe(true); // weeks before week 3 are done
    expect(weeks[2].tasks.some((t) => t.done)).toBe(false);
  });

  it('skips refresh tasks for skills already refreshed and carries the gap story draft over', () => {
    const progress = { ...seedProgress(meeraProfile), gapStoryDraft: 'My draft' };
    progress.skills = progress.skills.map((s) => (s.id === 'java' ? { ...s, alreadyRefreshed: true } : s));
    const w1 = asCoachWeeks(buildReturnPlan(progress, { timeline: 'upskill3' }).weeks)[0];
    expect(w1.tasks.some((t) => t.title.includes('Java'))).toBe(false);
    expect(w1.tasks.some((t) => t.title.includes('Polish the gap story'))).toBe(true);
  });

  it('picks 3 tasks for Today, steered by weak spots, and rolls unfinished ones forward quietly', () => {
    let progress = seedProgress(meeraProfile);
    const plan = buildPlan(meeraProfile, progress, meeraPlan, MON);
    expect(plan.today).toHaveLength(3);
    progress = applySession(progress, { date: MON, type: 'behavioral', score: 55, weakSpots: ['STAR: the Result step'], confidenceBefore: null, confidenceAfter: null });
    const next = buildToday(plan, progress, addDays(MON, 1));
    const rep = next.today.find((t) => t.slot === 'rep')!;
    expect(rep.kind).toBe('behavioral');
    expect(rep.title).toContain('STAR: the Result step');
    expect(next.rolledOver).toBe(3);
    expect(next.notice).toBe('We moved 3 tasks to today.');
    expect(next.notice).not.toMatch(/missed|lost|failed|broke/i);
  });

  it('keeps a light on-break off-day to one optional task', () => {
    const progress = seedProgress(meeraOnBreakProfile);
    const plan = buildPlan(meeraOnBreakProfile, progress, { ...meeraPlan, weeks: [], today: [] }, addDays(MON, 1)); // Tuesday
    expect(plan.today).toHaveLength(1);
    expect(plan.today[0].title).toMatch(/optional/);
  });

  it('refreshToday keeps ticked tasks and marks the practised rep done', () => {
    const progress = seedProgress(meeraProfile);
    const plan = buildPlan(meeraProfile, progress, meeraPlan, MON);
    const ticked = { ...plan, today: asCoachTasks(plan.today).map((t) => (t.slot === 'refresh' ? { ...t, done: true } : t)) };
    const today = refreshToday(ticked, progress, MON, null, 'gapStory');
    expect(today.find((t) => t.slot === 'refresh')!.done).toBe(true);
    expect(today.find((t) => t.slot === 'rep')!.done).toBe(true);
  });
});

describe('streak', () => {
  it('counts rest days as part of the streak', () => {
    let p = seedProgress(meeraProfile);
    p = applySession(p, { date: MON, type: 'refresh', score: 80, weakSpots: [], confidenceBefore: null, confidenceAfter: null });
    p = applyRestDay(p, addDays(MON, 1));
    p = applySession(p, { date: addDays(MON, 2), type: 'refresh', score: 80, weakSpots: [], confidenceBefore: null, confidenceAfter: null });
    expect(p.streak.current).toBe(3);
    expect(computeStreak(p.streak.activeDays, p.streak.restDays, addDays(MON, 3))).toBe(3); // today not over yet
  });

  it('only ever moves skill levels up', () => {
    const p = applySession(seedProgress(meeraProfile), { date: MON, type: 'refresh', score: 10, weakSpots: [], confidenceBefore: null, confidenceAfter: null, skillIds: ['sql'] });
    expect(p.skills.find((s) => s.id === 'sql')!.level).toBeGreaterThan(40);
  });
});

describe('Interview Sprint', () => {
  it('plans at most 7 days, with a rest day the day before and the required practice', () => {
    const days = sprintDays({ date: addDays(MON, 12), role: 'QA Automation Engineer', startDate: MON });
    const prep = days.filter((d) => d.type !== 'interview');
    expect(prep).toHaveLength(7);
    expect(days[days.length - 2].type).toBe('rest');
    const tasks = days.flatMap((d) => d.tasks);
    expect(tasks.filter((t) => t.kind === 'behavioral')).toHaveLength(2);
    expect(tasks.filter((t) => t.kind === 'technical')).toHaveLength(2);
    expect(tasks.some((t) => t.kind === 'research')).toBe(true);
    expect(sessionForTask({ id: 'x', title: 'rest', kind: 'rest', minutes: 0, done: false })).toBe('rest');
  });
});

describe('daily refresh quiz', () => {
  it('ships at least 10 offline questions starting with the test pyramid', () => {
    const bank = quizBankFor('qa-automation');
    expect(bank.length).toBeGreaterThanOrEqual(10);
    expect(bank.slice(0, 5).map((q) => q.topic)).toEqual(['The test pyramid', 'Playwright locators', 'REST status codes', 'SQL joins', 'CI/CD basics']);
    for (const q of bank) {
      const s = shuffledOptions(q);
      expect(s.options[s.answerIndex]).toBe(q.options[q.answerIndex]);
    }
    expect(questionForToday(seedProgress(meeraProfile), MON, 'qa-automation').question.id).toBe('pyramid-1');
  });
});

describe('Grace (rule-based fallback)', () => {
  const req = (extra: Partial<GraceRequest>): GraceRequest => ({
    mode: 'behavioral',
    role: 'QA Automation Engineer',
    history: [],
    gapStatus: 'returning',
    weakSpots: [],
    breakActivities: ACTS,
    ...extra,
  });

  it('gives exactly 2 strengths, 1 thing to try and flags apologising in a gap story', () => {
    const fb = scoreAnswer(BANK.find((q) => q.id === 'gap-main'), 'Sorry, I know it looks bad, I was just a mom.', 'returning');
    expect(fb.strengths).toHaveLength(2);
    expect(fb.tryThis).toHaveLength(1);
    expect(fb.weakSpots).toContain('Gap story: apologising for the break');
  });

  it('picks the next question by recent weak spots', () => {
    const q = pickNextQuestion(req({ mode: 'technical', weakSpots: ['SQL: joins'] }));
    expect(q.id).toBe('tech-sql');
  });

  it('builds STAR hints only from her own break activities', () => {
    const hint = starHint(BANK.find((q) => q.id === 'beh-budget')!, ACTS)!;
    expect(hint).toContain('ran the school PTA budget');
  });

  it('never states facts about a company she typed', () => {
    const r = mockGrace(req({ mode: 'sprint', company: 'Northwind Labs' }));
    const sentences = `${r.message} ${r.question}`.split(/(?<=[.!?])\s+/).filter((s) => s.includes('Northwind'));
    for (const s of sentences) expect(/\byou(r)?\b/i.test(s) || s.trim().endsWith('?')).toBe(true);
  });

  it('adds a gentle support line after a hard answer', () => {
    const r = mockGrace(req({ history: [{ role: 'grace', text: BANK[3].text }], answer: 'I am scared.' }));
    expect(r.feedback!.score).toBeLessThan(60);
    expect(r.supportLine).toBeTruthy();
  });
});

describe('confidence trend', () => {
  it('has one point per finished practice session', () => {
    let p = seedProgress(meeraProfile);
    for (const id of ['a', 'b']) {
      p = applySession(p, { date: MON, type: 'technical', score: 70, weakSpots: [], confidenceBefore: 2, confidenceAfter: null, practiceId: id });
      p = applySession(p, { date: MON, type: 'technical', score: 80, weakSpots: [], confidenceBefore: 2, confidenceAfter: null, practiceId: id });
      p = applyPracticeConfidence(p, id, 4);
    }
    expect(confidenceTrend(p)).toEqual([
      expect.objectContaining({ practiceId: 'a', before: 2, after: 4 }),
      expect.objectContaining({ practiceId: 'b', before: 2, after: 4 }),
    ]);
  });
});

describe('recorder', () => {
  it('is not supported on phones yet, so the UI offers "Type it instead"', () => {
    expect(recorder.isSupported()).toBe(false);
  });
});
