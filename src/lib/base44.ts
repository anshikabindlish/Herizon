/**
 * Base44 client for "HERIZON for Employers" (owned by Anshika).
 * Entities: CandidateProfile, Pitch, Opportunity, StoryConsent.
 * Every call must go through withFallback so the demo works offline.
 */
import { createClient } from '@base44/sdk';
import { BASE44_APP_ID } from '../config';
import { withFallback } from './withFallback';

export const base44 = BASE44_APP_ID
  ? createClient({ appId: BASE44_APP_ID, requiresAuth: false })
  : null;

export type Base44EntityName = 'CandidateProfile' | 'Pitch' | 'Opportunity' | 'StoryConsent';

/** List records of an entity, or return `mock` if Base44 is not configured / fails / is slow. */
export function listEntity<T>(name: Base44EntityName, mock: T[]): Promise<T[]> {
  if (!base44) return Promise.resolve(mock);
  return withFallback(async () => {
    const rows = (await base44.entities[name].list()) as T[];
    return rows;
  }, mock);
}
