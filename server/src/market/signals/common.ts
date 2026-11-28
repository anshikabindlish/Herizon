/**
 * Shared plumbing for the free market-signal sources: 24 h disk cache, 4 s timeout per source,
 * then stale cache, then the committed snapshot. Each source fails on its own.
 * Rules: aggregates only, never employer names or posting text, every number has a source + period.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../data/market');
const CACHE_DIR = path.join(DATA, 'signals-cache');
export const SNAPSHOT_DIR = path.join(DATA, 'signals-snapshot');

export const TTL_MS = 24 * 60 * 60 * 1000;
/** 4 s per source. Only the snapshot script raises it (SIGNALS_TIMEOUT_MS) to capture slow sources once. */
export const sourceTimeoutMs = () => Number(process.env.SIGNALS_TIMEOUT_MS) || 4_000;
export const USER_AGENT = 'HERIZON-market-signals/1.0 (open data, aggregates only)';

export interface SourceRef {
  name: string;
  url: string;
  /** Human-readable period the numbers cover, e.g. "Sep-Nov 2026" or "2026-10-28 to 2026-11-26". */
  period: string;
}

export type SourceStatus = 'live' | 'cache' | 'stale-cache' | 'snapshot' | 'unavailable';

export interface SourceResult<T> {
  status: SourceStatus;
  data: T | null;
  source: SourceRef | null;
  fetchedAt: string | null;
}

interface CacheFile<T> {
  fetchedAt: string;
  data: T;
  source: SourceRef;
}

const cachePath = (key: string) => path.join(CACHE_DIR, `${key.replace(/[^a-z0-9-]+/gi, '_')}.json`);

async function readJson<T>(file: string): Promise<T | null> {
  return readFile(file, 'utf8')
    .then((t) => JSON.parse(t) as T)
    .catch(() => null);
}

/** Fetch JSON with the per-source timeout and a generic User-Agent (no personal details). */
export async function getJson<T>(url: string, signal: AbortSignal): Promise<T> {
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' }, signal });
  if (!res.ok) throw new Error(`${new URL(url).host} ${res.status}`);
  return (await res.json()) as T;
}

/**
 * Run one source: fresh cache (<24 h) -> live fetch (4 s) -> stale cache -> committed snapshot.
 * `snapshotKey`/`roleId` locate the source inside the snapshot file for the role.
 */
export async function runSource<T>(
  key: string,
  fetcher: (signal: AbortSignal) => Promise<{ data: T; source: SourceRef }>,
  snapshot: { roleId: string; field: string },
): Promise<SourceResult<T>> {
  const cached = await readJson<CacheFile<T>>(cachePath(key));
  if (cached && Date.now() - Date.parse(cached.fetchedAt) < TTL_MS) {
    return { status: 'cache', data: cached.data, source: cached.source, fetchedAt: cached.fetchedAt };
  }
  try {
    const signal = AbortSignal.timeout(sourceTimeoutMs());
    const live = await Promise.race([
      fetcher(signal),
      new Promise<never>((_, reject) => signal.addEventListener('abort', () => reject(new Error('timeout')))),
    ]);
    const fetchedAt = new Date().toISOString();
    await mkdir(CACHE_DIR, { recursive: true });
    await writeFile(cachePath(key), JSON.stringify({ fetchedAt, ...live } satisfies CacheFile<T>));
    return { status: 'live', data: live.data, source: live.source, fetchedAt };
  } catch (err) {
    console.warn(`[market/signals] ${key}: ${(err as Error).message}`);
  }
  if (cached) return { status: 'stale-cache', data: cached.data, source: cached.source, fetchedAt: cached.fetchedAt };
  const snap = await readJson<Record<string, SourceResult<T>>>(path.join(SNAPSHOT_DIR, `${snapshot.roleId}.json`));
  const s = snap?.[snapshot.field];
  if (s?.data) return { ...s, status: 'snapshot' };
  return { status: 'unavailable', data: null, source: null, fetchedAt: null };
}

// ---------- Skills (fixed list, word-boundary patterns) ----------

export const SKILLS: { skill: string; pattern: RegExp }[] = [
  { skill: 'Playwright', pattern: /\bplaywright\b/i },
  { skill: 'Selenium', pattern: /\bselenium\b/i },
  { skill: 'Cypress', pattern: /\bcypress\b/i },
  { skill: 'CI/CD', pattern: /\bci\s*\/\s*cd\b|\bcontinuous (integration|delivery|deployment)\b/i },
  { skill: 'GitHub Actions', pattern: /\bgithub actions\b/i },
  { skill: 'Jenkins', pattern: /\bjenkins\b/i },
  { skill: 'API testing', pattern: /\bapi[- ](testing|tests?)\b|\btesting (rest |restful )?apis?\b/i },
  { skill: 'Postman', pattern: /\bpostman\b/i },
  { skill: 'SQL', pattern: /\bsql\b/i },
  { skill: 'Java', pattern: /\bjava\b(?!\s*script)/i },
  { skill: 'Python', pattern: /\bpython\b/i },
  { skill: 'JavaScript/TypeScript', pattern: /\b(javascript|typescript)\b/i },
  { skill: 'test automation', pattern: /\b(test|qa) automation\b|\bautomated (tests?|testing)\b/i },
  { skill: 'Agile', pattern: /\bagile\b|\bscrum\b/i },
  { skill: 'Jira', pattern: /\bjira\b/i },
];

/** Strip HTML and decode the entities HN/Himalayas use, so word boundaries work on plain text. */
export function plainText(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');
}

export interface SkillCount {
  skill: string;
  postsWithSkill: number;
  postsSampled: number;
}

/** Count posts mentioning each skill (a post counts once per skill). Only counts leave this function. */
export function countSkills(texts: string[]): SkillCount[] {
  return SKILLS.map(({ skill, pattern }) => ({
    skill,
    postsWithSkill: texts.filter((t) => pattern.test(t)).length,
    postsSampled: texts.length,
  }));
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** ["2026-09","2026-11"] -> "Sep-Nov 2026" */
export function monthRange(months: string[]): string {
  if (!months.length) return '';
  const s = [...months].sort();
  const [a, b] = [s[0], s[s.length - 1]];
  const label = (m: string) => MONTHS[Number(m.slice(5, 7)) - 1];
  return a.slice(0, 4) === b.slice(0, 4) ? `${label(a)}-${label(b)} ${b.slice(0, 4)}` : `${label(a)} ${a.slice(0, 4)}-${label(b)} ${b.slice(0, 4)}`;
}
