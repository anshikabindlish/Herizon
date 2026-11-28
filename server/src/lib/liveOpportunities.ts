/**
 * Live "Happening near you" opportunities: Gemini + Google Search grounding.
 * Added by Anshika (Opportunities feature) in Ishika's server, as an additive route.
 *
 * Anti-invention rules (the model can't add events of its own):
 *  - only events whose link is on a website Google Search actually returned for this query
 *    (grounding chunks) are kept;
 *  - only events with a real future date inside the window are kept;
 *  - results are shown in the app as "Found online · not verified by HERIZON", with the source link.
 */
import { z } from 'zod';

export const LIVE_TYPES = ['Workshop', 'Event', 'Training', 'Networking', 'Returnship', 'Other'] as const;

export const LiveEvent = z.object({
  title: z.string().trim().min(3).max(140),
  organizer: z.string().trim().max(100).default(''),
  type: z.enum(LIVE_TYPES).catch('Other'),
  /** YYYY-MM-DD */
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeText: z.string().trim().max(60).optional(),
  location: z.string().trim().max(120).default(''),
  online: z.boolean().default(false),
  cost: z.string().trim().max(40).optional(),
  whyRelevant: z.string().trim().max(240).default(''),
  url: z.string().url().refine((u) => /^https?:\/\//i.test(u), 'http(s) only'),
});
export type LiveEvent = z.infer<typeof LiveEvent> & { sourceDomain: string };

export interface GroundingSource {
  uri?: string;
  title?: string;
  domain?: string;
}

export interface LiveQuery {
  city: string;
  gapStatus: 'returning' | 'onBreak';
  interests: string[];
  /** YYYY-MM-DD, the user's "today" */
  today: string;
  days: number;
}

export function buildPrompt(q: LiveQuery): string {
  const who =
    q.gapStatus === 'onBreak'
      ? 'a woman who is currently on a career break (e.g. caregiving) and wants low-pressure ways to keep her skills warm and stay connected: free or low-cost workshops, talks, library and community events, short online sessions'
      : 'a woman returning to work after a career break: resume and interview workshops, returnship info sessions, upskilling workshops, career fairs and networking events for returners or women in tech';
  const interests = q.interests.length ? `Her interests: ${q.interests.join(', ')}.` : '';
  return [
    `Today is ${q.today}. Use Google Search to find real, upcoming workshops and events in or near ${q.city} (or online and open to people there) between ${q.today} and ${addDays(q.today, q.days)}.`,
    `They are for ${who}. ${interests}`,
    'Prefer free or low-cost events and organisers such as public libraries, colleges and universities, community and newcomer centres, non-profits, government employment services and professional associations.',
    'Only include events you actually found on a web page in your search results, with a specific date. Never invent an event, a date or a link. If you find nothing, return an empty array.',
    'Reply with ONLY a JSON array (no prose, no code fence) of at most 10 objects with these keys:',
    'title, organizer, type (one of: Workshop, Event, Training, Networking, Returnship, Other), startDate (YYYY-MM-DD), timeText (e.g. "6:00-7:30 pm", optional), location (venue and city, or "Online"), online (true/false), cost (e.g. "Free", optional), whyRelevant (one short sentence on why it helps her), url (the event page you found).',
  ].join('\n');
}

export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

/** Pull the first JSON array out of a reply, tolerating code fences and stray prose. */
export function extractJsonArray(text: string): unknown[] {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  try {
    const v = JSON.parse(cleaned);
    return Array.isArray(v) ? v : [];
  } catch {
    const start = cleaned.indexOf('[');
    const end = cleaned.lastIndexOf(']');
    if (start < 0 || end <= start) return [];
    try {
      const v = JSON.parse(cleaned.slice(start, end + 1));
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  }
}

export const hostOf = (url: string): string => {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return '';
  }
};

/** Domains Google Search actually returned. Gemini gives the site in `title` (and sometimes `domain`). */
export function groundedDomains(sources: GroundingSource[]): Set<string> {
  const out = new Set<string>();
  for (const s of sources) {
    for (const v of [s.domain, s.title]) {
      const d = (v ?? '').toLowerCase().trim().replace(/^www\./, '');
      if (/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d)) out.add(d);
    }
    const h = s.uri ? hostOf(s.uri) : '';
    if (h && !h.includes('vertexaisearch') && !h.includes('google.')) out.add(h);
  }
  return out;
}

const matchesGrounded = (host: string, domains: Set<string>) =>
  [...domains].some((d) => host === d || host.endsWith(`.${d}`) || d.endsWith(`.${host}`));

/**
 * Validate, keep only grounded + upcoming events inside the window, de-duplicate, sort by date.
 */
export function filterEvents(raw: unknown[], sources: GroundingSource[], q: Pick<LiveQuery, 'today' | 'days'>, max = 10): LiveEvent[] {
  const domains = groundedDomains(sources);
  if (!domains.size) return [];
  const last = addDays(q.today, q.days);
  const seen = new Set<string>();
  const out: LiveEvent[] = [];
  for (const item of raw) {
    const parsed = LiveEvent.safeParse(item);
    if (!parsed.success) continue;
    const e = parsed.data;
    if (e.startDate < q.today || e.startDate > last) continue;
    const host = hostOf(e.url);
    if (!host || !matchesGrounded(host, domains)) continue;
    const key = `${e.title.toLowerCase()}|${e.startDate}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ ...e, sourceDomain: host });
  }
  return out.sort((a, b) => a.startDate.localeCompare(b.startDate)).slice(0, max);
}

// ---------- small in-memory cache (6 h per city + mode + interests) ----------

const TTL_MS = 6 * 60 * 60 * 1000;
const cache = new Map<string, { at: number; value: unknown }>();

export const cacheKey = (q: Pick<LiveQuery, 'city' | 'gapStatus' | 'interests' | 'today'>) =>
  [q.city.trim().toLowerCase(), q.gapStatus, [...q.interests].map((i) => i.toLowerCase()).sort().join(','), q.today].join('|');

export function cacheGet<T>(key: string, now = Date.now()): T | undefined {
  const hit = cache.get(key);
  if (!hit) return undefined;
  if (now - hit.at > TTL_MS) {
    cache.delete(key);
    return undefined;
  }
  return hit.value as T;
}

export function cacheSet(key: string, value: unknown, now = Date.now()) {
  if (cache.size > 100) cache.delete(cache.keys().next().value as string);
  cache.set(key, { at: now, value });
}
