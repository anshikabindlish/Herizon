/**
 * "Happening near you": live workshops/events from our server's Gemini + Google Search endpoint
 * (GET /api/opportunities/live). Results are real but unverified, so the UI labels them and links
 * to the source. On failure we show an honest message; we never substitute made-up events.
 *
 * Timeout exception to the 4 s rule (see AGENTS.md): a live web search takes ~5-20 s, so this
 * waits up to 30 s behind a visible "Searching…" state. Repeat searches are cached by the server.
 */
import { API_BASE_URL } from '@/config';
import { withFallback } from '@/lib/withFallback';

export type LiveType = 'Workshop' | 'Event' | 'Training' | 'Networking' | 'Returnship' | 'Other';

export interface LiveEvent {
  title: string;
  organizer: string;
  type: LiveType;
  /** YYYY-MM-DD */
  startDate: string;
  timeText?: string;
  location: string;
  online: boolean;
  cost?: string;
  whyRelevant: string;
  url: string;
  sourceDomain: string;
}

export interface LiveResult {
  city: string;
  fetchedAt: string;
  source: 'gemini' | 'unavailable';
  events: LiveEvent[];
  note?: string;
}

export const LIVE_TIMEOUT_MS = 30_000;

const pad = (n: number) => String(n).padStart(2, '0');
export const localToday = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function liveUrl(city: string, gapStatus: 'returning' | 'onBreak', interests: string[], today = localToday()) {
  const q = new URLSearchParams({ city, gapStatus, today });
  if (interests.length) q.set('interests', interests.slice(0, 6).join(','));
  return `${API_BASE_URL}/api/opportunities/live?${q.toString()}`;
}

export function fetchLiveOpportunities(city: string, gapStatus: 'returning' | 'onBreak', interests: string[]): Promise<LiveResult> {
  const unavailable = (): LiveResult => ({
    city,
    fetchedAt: new Date().toISOString(),
    source: 'unavailable',
    events: [],
    note: "Couldn't reach live search just now.",
  });
  return withFallback<LiveResult>(
    async (signal) => {
      const res = await fetch(liveUrl(city, gapStatus, interests), { signal });
      if (!res.ok) throw new Error(`live ${res.status}`);
      const body = (await res.json()) as LiveResult;
      return { ...body, events: Array.isArray(body.events) ? body.events : [] };
    },
    unavailable,
    LIVE_TIMEOUT_MS,
  );
}
