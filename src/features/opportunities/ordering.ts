import type { OpportunityRecord, OpportunityType } from '../terms/types';

export type Filter = 'all' | OpportunityType;

export const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'Returnship', label: 'Returnships' },
  { id: 'Training', label: 'Training' },
  { id: 'Event', label: 'Events' },
  { id: 'Grant', label: 'Grants' },
];

/** On a break, lead with Training + Events (low-commitment ways to stay connected). */
const ON_BREAK_ORDER: OpportunityType[] = ['Training', 'Event', 'Grant', 'Returnship'];
const RETURNING_ORDER: OpportunityType[] = ['Returnship', 'Training', 'Event', 'Grant'];

export function orderOpportunities(list: OpportunityRecord[], onBreak: boolean, filter: Filter = 'all'): OpportunityRecord[] {
  const order = onBreak ? ON_BREAK_ORDER : RETURNING_ORDER;
  const rank = (t: OpportunityType) => (order.indexOf(t) === -1 ? 99 : order.indexOf(t));
  return list
    .filter((o) => filter === 'all' || o.type === filter)
    .sort((a, b) => rank(a.type) - rank(b.type) || (a.deadline ?? '').localeCompare(b.deadline ?? ''));
}

export function filtersFor(onBreak: boolean) {
  if (!onBreak) return FILTERS;
  const [all, ...rest] = FILTERS;
  return [all, ...rest.sort((a, b) => ON_BREAK_ORDER.indexOf(a.id as OpportunityType) - ON_BREAK_ORDER.indexOf(b.id as OpportunityType))];
}
