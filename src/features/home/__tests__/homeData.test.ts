import { describe, expect, it } from '@jest/globals';

import { currentWeek, greeting, keepWarmMonthlyTarget, RETURNING_TODAY_FALLBACK, totalWeeks } from '../homeData';

describe('home helpers', () => {
  it('falls back to week 3 of 12', () => {
    expect(currentWeek(null)).toBe(3);
    expect(currentWeek({ currentWeek: 0 })).toBe(3);
    expect(currentWeek({ currentWeek: 5 })).toBe(5);
    expect(totalWeeks(null, null)).toBe(12);
    expect(totalWeeks(null, 'upskill3')).toBe(12);
  });

  it('asap compresses to 4 weeks and retrain6 extends to 24', () => {
    expect(totalWeeks(null, 'asap')).toBe(4);
    expect(totalWeeks(null, 'retrain6')).toBe(24);
    expect(totalWeeks({ weeks: [{ week: 1, tasks: [] }, { week: 2, tasks: [] }] }, 'retrain6')).toBe(2);
  });

  it("uses the context's three Today items", () => {
    expect(RETURNING_TODAY_FALLBACK.map((t) => t.title)).toEqual([
      '10-minute refresh',
      'Practise your gap story',
      'Review a new offer',
    ]);
  });

  it('greets by time of day', () => {
    expect(greeting(new Date(2026, 0, 1, 8))).toBe('Good morning');
    expect(greeting(new Date(2026, 0, 1, 14))).toBe('Good afternoon');
    expect(greeting(new Date(2026, 0, 1, 20))).toBe('Good evening');
  });

  it('stay-ready rhythm', () => {
    expect(keepWarmMonthlyTarget('light')).toBe(12);
    expect(keepWarmMonthlyTarget('steady')).toBe(30);
  });
});
