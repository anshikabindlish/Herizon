import { API_BASE_URL } from '@/config';
import { withFallback } from '@/lib/withFallback';

import { usableExcerpts } from './planner';

let cache: { at: number; excerpts: string[] } | null = null;
const CACHE_MS = 30 * 60 * 1000;

/**
 * Real, consented excerpts from Neha's conversation (Ishika's server).
 * Falls back to [] within 4s, which makes HerCircle notifications use the safe fallback line.
 */
export async function fetchNehaExcerpts(): Promise<string[]> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.excerpts;
  const excerpts = await withFallback<string[]>(async (signal) => {
    const res = await fetch(`${API_BASE_URL}/api/companion/neha/excerpts?limit=10`, { signal });
    if (!res.ok) throw new Error(`excerpts ${res.status}`);
    return usableExcerpts(await res.json());
  }, []);
  cache = { at: Date.now(), excerpts };
  return excerpts;
}
