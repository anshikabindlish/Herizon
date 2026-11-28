import { describe, expect, it } from '@jest/globals';

import { liveUrl, localToday } from '../live';

describe('live opportunities client', () => {
  it('builds the search URL with city, mode, interests and her local date', () => {
    const u = new URL(liveUrl('Waterloo, ON', 'onBreak', ['QA Automation', 'Data analysis'], '2026-11-28'));
    expect(u.pathname).toBe('/api/opportunities/live');
    expect(u.searchParams.get('city')).toBe('Waterloo, ON');
    expect(u.searchParams.get('gapStatus')).toBe('onBreak');
    expect(u.searchParams.get('interests')).toBe('QA Automation,Data analysis');
    expect(u.searchParams.get('today')).toBe('2026-11-28');
  });

  it('formats the local date', () => {
    expect(localToday(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});
