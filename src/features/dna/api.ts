/**
 * POST {API_BASE_URL}/api/worth/dna (Ishika's server, Gemini behind it).
 * Always wrapped in withFallback: resolves within NETWORK_TIMEOUT_MS, never throws.
 */
import { API_BASE_URL } from '@/config';
import { withFallback } from '@/lib/withFallback';

export interface DnaResult {
  careerSkills: string[];
  /** Skills the server named for activities she logged without one. Keyed by lower-cased activity. */
  namedBreakSkills: Record<string, string>;
  source: 'gemini' | 'sample';
}

interface DnaResponse {
  careerSkills: string[];
  breakSkills: { skill: string; sourceActivity: string }[];
}

export const sampleDna = (): DnaResult => ({ careerSkills: [], namedBreakSkills: {}, source: 'sample' });

export function fetchDna(experienceText: string, activities: string[]): Promise<DnaResult> {
  return withFallback(async (signal) => {
    const res = await fetch(`${API_BASE_URL}/api/worth/dna`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ experienceText, breakActivities: activities }),
      signal,
    });
    if (!res.ok) throw new Error(`worth/dna ${res.status}`);
    // The server's own mock is generic ("Communication"...). Prefer our Meera sample over it.
    if (res.headers.get('X-Response-Source') !== 'gemini') throw new Error('worth/dna: server used its mock');
    const data = (await res.json()) as DnaResponse;

    const namedBreakSkills: Record<string, string> = {};
    for (const b of data.breakSkills ?? []) {
      const key = b.sourceActivity.trim().toLowerCase();
      // One bead per activity: keep the first skill the server gives.
      if (b.skill && !namedBreakSkills[key]) namedBreakSkills[key] = b.skill;
    }
    return { careerSkills: data.careerSkills ?? [], namedBreakSkills, source: 'gemini' as const };
  }, sampleDna);
}
