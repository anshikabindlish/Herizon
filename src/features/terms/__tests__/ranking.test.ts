import { describe, expect, it } from '@jest/globals';

import { meeraTerms } from '@/data/meera';

import { MOCK_PITCHES } from '../mocks';
import { checkTerms, matchedCount, rankPitches, termCategory } from '../ranking';

const terms = meeraTerms.myTerms.mustHaves;
const order = (p: Parameters<typeof rankPitches>[2]) => rankPitches(MOCK_PITCHES, terms, p).map((x) => x.employerAlias);

describe('pitch ranking', () => {
  it('has her 5 terms', () => {
    expect(terms).toHaveLength(5);
    expect(terms.map(termCategory)).toEqual(['flexibility', 'flexibility', 'learning', 'learning', 'flexibility']);
  });

  it('counts matched terms from her own list', () => {
    const [a, , c] = MOCK_PITCHES;
    expect(matchedCount(a, terms)).toBe(5);
    expect(matchedCount(c, terms)).toBe(3);
    expect(checkTerms(c, terms).filter((t) => !t.met).map((t) => t.term)).toEqual([
      'Part-time for the first 3 months',
      'Flexible hours around school pickup',
    ]);
  });

  it('re-ranks by priority', () => {
    expect(order('flexibility')).toEqual(['Employer A', 'Employer B', 'Employer C']);
    expect(order('learning')).toEqual(['Employer A', 'Employer C', 'Employer B']);
    expect(order('pay')).toEqual(['Employer C', 'Employer A', 'Employer B']);
  });

  it('never uses real company names', () => {
    for (const p of MOCK_PITCHES) expect(p.employerAlias).toMatch(/^Employer [A-Z]$/);
  });
});
