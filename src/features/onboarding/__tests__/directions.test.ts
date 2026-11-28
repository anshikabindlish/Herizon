import { describe, expect, it } from '@jest/globals';

import { meeraProfile } from '@/data/meera';

import { addCustomDirection, customDirections, DIRECTIONS } from '../options';

describe('directions', () => {
  it('has many options, no duplicates, Meera\'s still included, "Not sure yet" last', () => {
    expect(DIRECTIONS.length).toBeGreaterThan(25);
    expect(new Set(DIRECTIONS.map((d) => d.toLowerCase())).size).toBe(DIRECTIONS.length);
    for (const d of meeraProfile.directions) expect(DIRECTIONS).toContain(d);
    expect(DIRECTIONS[DIRECTIONS.length - 1]).toBe('Not sure yet');
  });

  it('adds a typed direction, trimmed', () => {
    expect(addCustomDirection(['QA Automation'], '  Event   planning ')).toEqual(['QA Automation', 'Event planning']);
  });

  it('skips blanks and duplicates, and maps built-ins to their chip', () => {
    expect(addCustomDirection(['Event planning'], 'event PLANNING')).toEqual(['Event planning']);
    expect(addCustomDirection([], '   ')).toEqual([]);
    expect(addCustomDirection([], 'data analysis')).toEqual(['Data analysis']);
  });

  it('knows which ones she typed', () => {
    expect(customDirections(['QA Automation', 'Event planning'])).toEqual(['Event planning']);
  });
});
