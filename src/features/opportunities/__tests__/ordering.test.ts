import { describe, expect, it } from '@jest/globals';

import { MOCK_OPPORTUNITIES } from '../../terms/mocks';
import { formatDate, sourceHost } from '../format';
import { filtersFor, orderOpportunities } from '../ordering';

describe('opportunities', () => {
  it('leads with Returnships when returning', () => {
    expect(orderOpportunities(MOCK_OPPORTUNITIES, false).map((o) => o.type)).toEqual(['Returnship', 'Training', 'Event', 'Grant']);
  });

  it('leads with Training + Events on a break', () => {
    expect(orderOpportunities(MOCK_OPPORTUNITIES, true).map((o) => o.type)).toEqual(['Training', 'Event', 'Grant', 'Returnship']);
    expect(filtersFor(true).map((f) => f.label)).toEqual(['All', 'Training', 'Events', 'Grants', 'Returnships']);
  });

  it('filters by type', () => {
    expect(orderOpportunities(MOCK_OPPORTUNITIES, false, 'Grant')).toHaveLength(1);
  });

  it('formats dates and sources', () => {
    expect(formatDate('2027-01-15')).toBe('Jan 15, 2027');
    expect(formatDate(null)).toBe('[date]');
    expect(sourceHost('https://www.example.com/training')).toBe('example.com');
  });
});
