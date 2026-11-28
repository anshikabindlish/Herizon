import { describe, expect, it } from '@jest/globals';

import { meeraBio, meeraOnBreakProfile, meeraProfile } from '@/data/meera';

import { buildCandidateProfile, withTermDefaults } from '../candidate';

describe('CandidateProfile payload', () => {
  const terms = withTermDefaults(null);

  it('is anonymous: never contains her name', () => {
    const json = JSON.stringify(buildCandidateProfile(terms, meeraProfile));
    expect(json).not.toContain(meeraBio.name);
    expect(json).not.toMatch(/"(name|fullName|firstName|lastName|email)"/);
  });

  it('has the fields the employer portal expects', () => {
    const p = buildCandidateProfile(terms, meeraProfile);
    expect(p.candidateCode).toBe('A27');
    expect(p.payRange).toBe('[placeholder]');
    expect(p.mustHaves).toHaveLength(5);
    expect(p.breakSkills[0]).toEqual({ skill: 'Budget management', sourceActivity: 'Ran the school PTA budget' });
    expect(p.visible).toBe(true);
  });

  it('is never visible while on a break', () => {
    const p = buildCandidateProfile({ ...terms, visibleToEmployers: true }, meeraOnBreakProfile);
    expect(p.gapStatus).toBe('onBreak');
    expect(p.visible).toBe(false);
  });

  it('fills an empty store from Meera', () => {
    expect(withTermDefaults({ mustHaves: [], targetRoles: [] }).mustHaves).toHaveLength(5);
  });
});
