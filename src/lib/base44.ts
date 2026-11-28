/**
 * Base44 client for "HERIZON for Employers" (owned by Anshika).
 * Entities: CandidateProfile, Pitch, Opportunity, StoryConsent.
 *
 * Every helper resolves within 4 s and never throws: on error, timeout or a missing app id it
 * returns the mocks from src/features/terms/mocks.ts and reports `source: 'mock'`.
 */
import { createClient } from '@base44/sdk';
import * as ExpoCrypto from 'expo-crypto';
import { LogBox, Platform } from 'react-native';

import { MOCK_OPPORTUNITIES, MOCK_PITCHES } from '../features/terms/mocks';
import type {
  CandidateProfileData,
  CandidateProfileRecord,
  DataSource,
  OpportunityRecord,
  PitchRecord,
  PitchStatus,
} from '../features/terms/types';
import { BASE44_APP_ID } from '../config';
import { withFallback } from './withFallback';

// The SDK tags each request with uuid v4, which needs crypto.getRandomValues. Hermes (Expo Go)
// doesn't provide it, so polyfill it from expo-crypto before any request goes out.
if (Platform.OS !== 'web') {
  const g = globalThis as { crypto?: Partial<Crypto> };
  g.crypto = g.crypto ?? {};
  if (!g.crypto.getRandomValues) {
    g.crypto.getRandomValues = ((arr: Uint8Array) => ExpoCrypto.getRandomValues(arr)) as Crypto['getRandomValues'];
  }
  if (!g.crypto.randomUUID) {
    g.crypto.randomUUID = ExpoCrypto.randomUUID as Crypto['randomUUID'];
  }
}

// The SDK logs every failed request with console.error in development, which Expo shows as a red
// toast over the app. Our helpers already fall back to mocks quietly, so hide those two log lines.
LogBox.ignoreLogs(['[Base44 SDK Error]', 'Error data:']);

function makeClient() {
  if (!BASE44_APP_ID) return null;
  try {
    return createClient({ appId: BASE44_APP_ID, requiresAuth: false, analytics: { enabled: false } }) // private by default: no SDK analytics;
  } catch (err) {
    if (__DEV__) console.warn('[base44] client unavailable, using mocks:', err);
    return null;
  }
}

export const base44 = makeClient();

export type Base44EntityName = 'CandidateProfile' | 'Pitch' | 'Opportunity' | 'StoryConsent';

export interface Result<T> {
  data: T;
  source: DataSource;
}

/** Runs a Base44 call with the 4 s timeout; falls back to `mock`. */
async function call<T>(run: (client: NonNullable<typeof base44>) => Promise<T>, mock: T | (() => T)): Promise<Result<T>> {
  const fallback = (): Result<T> => ({ data: typeof mock === 'function' ? (mock as () => T)() : mock, source: 'mock' });
  const client = base44;
  if (!client) return fallback();
  return withFallback<Result<T>>(async () => ({ data: await run(client), source: 'live' }), fallback);
}

/** List records of an entity, or `mock` if Base44 is not configured / fails / is slow. */
export async function listEntity<T>(name: Base44EntityName, mock: T[]): Promise<T[]> {
  return (await call(async (c) => (await c.entities[name].list()) as T[], mock)).data;
}

// ---------------------------------------------------------------------------
// HerTerms: publish her anonymous CandidateProfile
// ---------------------------------------------------------------------------

/** Keys that must never be sent, whatever the caller passes. */
const FORBIDDEN_KEYS = ['name', 'fullName', 'firstName', 'lastName', 'email', 'phone'];

/**
 * Creates or updates her CandidateProfile (matched on candidateCode). Never sends her name:
 * only the whitelisted fields below go over the wire.
 */
export async function publishCandidateProfile(profile: CandidateProfileData): Promise<Result<CandidateProfileRecord>> {
  const payload: CandidateProfileData = {
    candidateCode: profile.candidateCode,
    targetRoles: profile.targetRoles,
    hoursPerWeek: profile.hoursPerWeek,
    workStyle: profile.workStyle,
    location: profile.location,
    mustHaves: profile.mustHaves.slice(0, 5),
    payRange: profile.payRange,
    relevantSkills: profile.relevantSkills,
    breakSkills: profile.breakSkills,
    gapStatus: profile.gapStatus,
    visible: profile.visible,
  };
  for (const k of FORBIDDEN_KEYS) delete (payload as unknown as Record<string, unknown>)[k];

  return call(
    async (c) => {
      const existing = (await c.entities.CandidateProfile.filter({ candidateCode: payload.candidateCode })) as CandidateProfileRecord[];
      const saved = existing[0]
        ? await c.entities.CandidateProfile.update(existing[0].id, payload)
        : await c.entities.CandidateProfile.create(payload);
      return saved as CandidateProfileRecord;
    },
    () => ({ ...payload, id: 'mock-candidate-a27' }),
  );
}

// ---------------------------------------------------------------------------
// Employer offers
// ---------------------------------------------------------------------------

export async function listPitches(candidateCode: string): Promise<Result<PitchRecord[]>> {
  return call(
    async (c) => (await c.entities.Pitch.filter({ candidateCode })) as PitchRecord[],
    () => MOCK_PITCHES.filter((p) => p.candidateCode === candidateCode),
  );
}

/** She accepts or declines a pitch. Mock mode echoes the change so the demo still works offline. */
export async function respondToPitch(id: string, status: Exclude<PitchStatus, 'pending'>): Promise<Result<{ id: string; status: PitchStatus }>> {
  if (id.startsWith('mock-')) return { data: { id, status }, source: 'mock' };
  return call(
    async (c) => {
      const saved = (await c.entities.Pitch.update(id, { status })) as PitchRecord;
      return { id: saved.id ?? id, status: saved.status ?? status };
    },
    { id, status },
  );
}

// ---------------------------------------------------------------------------
// Opportunities (Trust desk)
// ---------------------------------------------------------------------------

export async function listOpportunities(): Promise<Result<OpportunityRecord[]>> {
  return call(
    async (c) => ((await c.entities.Opportunity.list()) as OpportunityRecord[]).filter((o) => o.active !== false),
    MOCK_OPPORTUNITIES,
  );
}
