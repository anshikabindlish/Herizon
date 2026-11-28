import { describe, expect, it } from '@jest/globals';

import { meeraWealthExample } from '@/data/meera';

import { WEALTH_ASSUMPTIONS } from '../assumptions';
import { formatMoney } from '../format';
import {
  breakRunwayMonths,
  courseCostAfterCredits,
  lowestSavingsPoint,
  monthsWithoutIncome,
  returnAtMonth,
  simulateAll,
  simulatorVerdict,
  trueTakeHome,
} from '../formulas';

const meera = { savings: 18000, monthlyExpenses: 3000 };

describe('return simulator', () => {
  it('job now: 2 months to first paycheque leaves $12,000', () => {
    expect(monthsWithoutIncome('jobNow')).toBe(2);
    expect(lowestSavingsPoint('jobNow', meera)).toBe(12000);
  });

  it('upskill 3 months: includes course cost after credits, leaves $5,400', () => {
    expect(courseCostAfterCredits('upskill3')).toBe(3600);
    expect(lowestSavingsPoint('upskill3', meera)).toBe(5400);
  });

  it('retrain 6 months: short $6,000', () => {
    expect(lowestSavingsPoint('retrain6', meera)).toBe(-6000);
  });

  it('matches the example figures in src/data/meera.ts', () => {
    expect(simulateAll(meera)).toEqual(meeraWealthExample.lowestPoint);
  });

  it('responds to edited inputs', () => {
    expect(lowestSavingsPoint('jobNow', { savings: 20000, monthlyExpenses: 2500 })).toBe(15000);
    expect(lowestSavingsPoint('jobNow', { ...meera, monthsToFirstPaycheque: 1 })).toBe(15000);
  });

  it('gives a verdict from the cushion', () => {
    expect(simulatorVerdict(12000, 3000)).toBe('comfortable');
    expect(simulatorVerdict(5400, 3000)).toBe('tight');
    expect(simulatorVerdict(-6000, 3000)).toBe('short');
  });
});

describe('true take-home', () => {
  it.each([
    ['fullTime', 3100],
    ['partTime', 2070],
    ['contract', 2800],
  ] as const)('%s nets $%i/month', (jobType, net) => {
    expect(trueTakeHome(jobType).net).toBe(net);
  });

  it('net = gross − tax − child care − commute − reduced benefits', () => {
    for (const jt of ['fullTime', 'partTime', 'contract'] as const) {
      const b = trueTakeHome(jt);
      expect(b.gross - b.estimatedTax - b.childCare - b.commute - b.reducedBenefits).toBe(b.net);
      expect(b.net).toBe(meeraWealthExample.netTakeHome[jt]);
    }
  });
});

describe('break runway', () => {
  it('$18,000 / $3,000 = 6 months', () => {
    expect(breakRunwayMonths(meera)).toBe(6);
  });

  it('income on break extends the runway', () => {
    expect(breakRunwayMonths({ ...meera, incomeOnBreakMonthly: 1000 })).toBe(9);
    expect(breakRunwayMonths({ ...meera, incomeOnBreakMonthly: 3000 })).toBe(Infinity);
  });

  it('returnAtMonth(x) uses the take-home figures', () => {
    expect(returnAtMonth(3, meera, 'fullTime')).toEqual({
      month: 3,
      savingsAtReturn: 9000,
      monthlyTakeHome: 3100,
      monthlyChangeAfterReturn: 100,
    });
    expect(returnAtMonth(4, meera, 'partTime')).toMatchObject({
      savingsAtReturn: 6000,
      monthlyTakeHome: 2070,
      monthlyChangeAfterReturn: -930,
    });
    expect(returnAtMonth(8, meera).savingsAtReturn).toBe(-6000);
  });
});

describe('assumptions + formatting', () => {
  it('uses Meera example inputs', () => {
    expect(WEALTH_ASSUMPTIONS.savings).toBe(meeraWealthExample.savings);
    expect(WEALTH_ASSUMPTIONS.monthlyExpenses).toBe(meeraWealthExample.monthlyExpenses);
  });

  it('formats money', () => {
    expect(formatMoney(12000)).toBe('$12,000');
    expect(formatMoney(-6000)).toBe('−$6,000');
    expect(formatMoney(100, { sign: true })).toBe('+$100');
  });
});
