/** Owner: Ishika. Market-signal priority: formula, defaults, cap, deterministic ordering. */
import { describe, expect, it } from '@jest/globals';

import { meeraPlan, meeraProfile } from '@/data/meera';

import { computeDemand, DEFAULT_DEMAND, GROWTH_CAP, skillPriority, type MarketSignals } from '../demand';
import { snapshotFor } from '../marketSignals';
import { asCoachWeeks, buildPlan, buildReturnPlan, orderRefreshTasks } from '../planEngine';
import { seedProgress } from '../progress';

const MON = '2026-11-30';
const src = { name: 's', url: 'u', period: 'p' };
const signals = (over: Partial<MarketSignals> = {}): MarketSignals => ({
  role: { id: 'qa-automation', title: 'QA Automation Engineer', noc: '22222' },
  province: 'ON',
  hiring: { status: 'live', source: src, data: { months: 'Sep-Nov 2026', postsSampled: 100, skills: [
    { skill: 'Playwright', postsWithSkill: 10, postsSampled: 100, months: 'Sep-Nov 2026' },
    { skill: 'CI/CD', postsWithSkill: 20, postsSampled: 100, months: 'Sep-Nov 2026' },
    { skill: 'SQL', postsWithSkill: 5, postsSampled: 100, months: 'Sep-Nov 2026' },
  ] } },
  remoteJobs: { status: 'unavailable', source: null, data: null },
  momentum: { status: 'live', source: src, data: { lastPeriod: 'a', previousPeriod: 'b', packages: [
    { name: 'playwright', lastPeriod: 300, previousPeriod: 100, growthPct: 200 },
    { name: '@playwright/test', lastPeriod: 300, previousPeriod: 100, growthPct: 200 },
  ] } },
  devActivity: { status: 'unavailable', source: null, data: null },
  outlook: { status: 'cache', source: src, data: { rating: 'Limited', noc: '22222', nocTitle: 'x', province: 'ON' } },
  trends: { status: 'unavailable', source: null, data: null },
  missing: [],
  generatedAt: '',
  ...over,
});

describe('skill priority from market signals', () => {
  it('= demand x (1 + capped growth) x (100 - level) / 100', () => {
    const d = computeDemand(signals());
    expect(d.cicd.demand).toBe(1); // most-mentioned mapped skill scales to 1
    expect(d.playwright.demand).toBe(0.5); // 10/100 vs 20/100
    expect(d.playwright.growth).toBe(GROWTH_CAP); // +200% capped at +50%
    expect(skillPriority({ id: 'playwright', level: 20 }, d)).toBeCloseTo(0.5 * 1.5 * 0.8);
    expect(skillPriority({ id: 'cicd', level: 40 }, d)).toBeCloseTo(1 * 1 * 0.6);
  });

  it('uses demand 0.5 when neither hiring nor remote jobs has data', () => {
    const d = computeDemand(signals({ hiring: { status: 'unavailable', source: null, data: null } }));
    expect(d.sql.demand).toBe(DEFAULT_DEMAND);
    expect(skillPriority({ id: 'mentoring', level: 40 }, d)).toBeCloseTo(0.5 * 0.6); // no signal at all
  });

  it('orders Refresh tasks by priority, deterministically, keeping ids (and done flags)', () => {
    const progress = seedProgress(meeraProfile);
    const plain = buildReturnPlan(progress, { timeline: 'upskill3', currentWeek: 3 });
    const d = computeDemand(signals());
    const a = orderRefreshTasks(asCoachWeeks(plain.weeks), progress, d);
    const b = orderRefreshTasks(asCoachWeeks(plain.weeks), progress, d);
    expect(a).toEqual(b);
    const w2 = a[1].tasks;
    expect(w2.map((t) => t.id).sort()).toEqual(asCoachWeeks(plain.weeks)[1].tasks.map((t) => t.id).sort());
    // Week 2: Playwright (0.5 x 1.5 x 0.85) beats SQL (0.25 x 0.6) and REST APIs (0.5 default x 0.6)
    expect(w2[0].skillId).toBe('playwright');
    expect(w2[w2.length - 1].skillId).toBeUndefined(); // the gap story task (no skill) goes last
    expect(a[0].tasks.every((t) => t.done)).toBe(true);
    expect(orderRefreshTasks(asCoachWeeks(plain.weeks), progress, {})).toEqual(asCoachWeeks(plain.weeks));
  });

  it("drives Today's refresh pick", () => {
    const progress = seedProgress(meeraProfile);
    const plan = buildPlan(meeraProfile, progress, meeraPlan, MON, computeDemand(signals()));
    const refresh = plan.today.find((t) => (t as { slot?: string }).slot === 'refresh') as { skillId?: string };
    // Both at level 15: CI/CD 1 x 1 x 0.85 = 0.85 beats Playwright 0.5 x 1.5 x 0.85 = 0.64
    expect(refresh.skillId).toBe('cicd');
  });

  it('ships an offline snapshot for each role with sources on every number', () => {
    for (const id of ['qa-automation', 'tech-ba', 'eng-project-coordinator']) {
      const s = snapshotFor(id);
      expect(s.role.id).toBe(id);
      for (const k of ['hiring', 'remoteJobs', 'momentum', 'devActivity', 'outlook'] as const) {
        if (s[k].data) expect(s[k].source?.period).toBeTruthy();
      }
      expect(JSON.stringify(s)).not.toMatch(/companyName|applicationLink|"description"/);
    }
  });
});
