import { describe, expect, it } from '@jest/globals';

import { meeraRoles } from '@/data/meera';

import { ROLE_CARDS, SKILL_GROUPS } from '../roles';

describe('MarketBridge roles', () => {
  it('has the three roles in order, matching the demo data', () => {
    expect(ROLE_CARDS.map((r) => [r.title, r.fit])).toEqual(meeraRoles.map((r) => [r.title, r.fit]));
  });

  it('labels skill groups with text, not colour alone', () => {
    expect(SKILL_GROUPS.map((g) => g.label)).toEqual(['Already relevant', 'Needs a refresh', 'To learn']);
  });

  it('keeps pay as a placeholder and has a keep-warm line for each role', () => {
    for (const r of ROLE_CARDS) {
      expect(r.pay).toBe('[placeholder]');
      expect(r.keepWarm.length).toBeGreaterThan(10);
      expect(r.skills.relevant.length + r.skills.refresh.length + r.skills.learn.length).toBeGreaterThan(3);
    }
  });

  it('never uses statistics or percentages', () => {
    for (const r of ROLE_CARDS) expect(`${r.whyItFits} ${r.keepWarm}`).not.toMatch(/%|\bper cent\b|\bpercent\b/i);
  });
});
