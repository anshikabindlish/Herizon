import { describe, expect, it } from '@jest/globals';

import { HERCIRCLE_FALLBACK } from '../library';
import { findPlanTask, formatTime, messageForDate, planNotifications, usableExcerpts } from '../planner';

// 2026-11-30 is a Monday.
const monday = new Date(2026, 10, 30, 8, 0);
const base = { gapStatus: 'returning' as const, frequency: 'daily' as const, hour: 9, minute: 0, from: monday };

describe('planNotifications', () => {
  it('schedules at most one per day at the chosen time', () => {
    const list = planNotifications(base);
    expect(list).toHaveLength(14);
    const days = list.map((n) => n.date.toDateString());
    expect(new Set(days).size).toBe(days.length);
    expect(list.every((n) => n.date.getHours() === 9 && n.date.getMinutes() === 0)).toBe(true);
  });

  it('follows the returning week themes', () => {
    const kinds = planNotifications({ ...base, days: 7 }).map((n) => n.kind);
    expect(kinds).toEqual(['refresh', 'gapStory', 'herCircle', 'offer', 'moneyTip', 'rest', 'rest']);
  });

  it('follows the on-break week themes', () => {
    const kinds = planNotifications({ ...base, gapStatus: 'onBreak', days: 7 }).map((n) => n.kind);
    expect(kinds).toEqual(['keepWarm', 'logActivity', 'herCircle', 'roleToWatch', 'runwayTip', 'rest', 'rest']);
  });

  it('3 a week keeps only Mon/Wed/Fri', () => {
    const list = planNotifications({ ...base, gapStatus: 'onBreak', frequency: '3week' });
    expect(list.map((n) => n.date.getDay())).toEqual([1, 3, 5, 1, 3, 5]);
  });

  it('skips today when the time has already passed', () => {
    const late = new Date(2026, 10, 30, 10, 0);
    expect(planNotifications({ ...base, from: late, days: 2 })[0].date.getDate()).toBe(1);
  });
});

describe('HerCircle lines', () => {
  const wed = new Date(2026, 11, 2, 9, 0);
  it('uses the fallback when there are no excerpts (never invents quotes)', () => {
    expect(messageForDate(wed, { ...base, excerpts: [] })?.body).toBe(HERCIRCLE_FALLBACK);
  });

  it('uses a real excerpt verbatim', () => {
    const ex = 'I was terrified at first, but the basics came back faster than I expected.';
    expect(messageForDate(wed, { ...base, excerpts: [ex] })?.body).toContain(ex);
  });

  it('filters placeholder excerpts', () => {
    expect(usableExcerpts(['[placeholder until the real transcript is added]', 'TODO add quote'])).toEqual([]);
    expect(usableExcerpts({ excerpts: [{ text: 'A real sentence from the consented conversation.' }] })).toHaveLength(1);
  });
});

describe('plan task names', () => {
  const plan = {
    currentWeek: 1,
    today: [
      { id: 'a', title: 'Day 3: test pyramid refresh, 10 min', done: false, kind: 'refresh' },
      { id: 'b', title: 'Record your gap story once', done: false, kind: 'gapStory' },
    ],
    weeks: [],
  };

  it('names her real Monday and Tuesday tasks', () => {
    const [mon, tue] = planNotifications({ ...base, plan, days: 2 });
    expect(mon.body).toContain('Day 3: test pyramid refresh, 10 min');
    expect(tue.body).toContain('Record your gap story once');
  });

  it('falls back to generic copy without a plan', () => {
    expect(findPlanTask(null, 'refresh')).toBeUndefined();
    expect(planNotifications({ ...base, days: 1 })[0].body).toMatch(/Ten minutes/);
  });
});

describe('copy', () => {
  it('never uses guilt or streak language', () => {
    const all = [
      ...planNotifications({ ...base, days: 7 }),
      ...planNotifications({ ...base, gapStatus: 'onBreak', days: 7 }),
    ];
    for (const n of all) expect(`${n.title} ${n.body}`).not.toMatch(/streak|missed|behind|don't forget|failed|lost/i);
  });

  it('formats times', () => {
    expect(formatTime(9, 0)).toBe('9:00 AM');
    expect(formatTime(0, 30)).toBe('12:30 AM');
    expect(formatTime(18, 15)).toBe('6:15 PM');
  });
});
