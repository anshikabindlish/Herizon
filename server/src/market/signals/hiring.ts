/**
 * Hacker News "Ask HN: Who is hiring?" (Algolia HN API, no key), last 3 monthly threads.
 * Top-level comments only, kept if they mention Canada, a Canadian city or remote.
 * Only per-skill counts leave this module: never company names or post text.
 */
import { countSkills, getJson, monthRange, plainText, runSource, type SkillCount, type SourceResult } from './common.js';

const LOCATION = /\b(canada|canadian|toronto|vancouver|montr[eé]al|ottawa|calgary|edmonton|waterloo|kitchener|winnipeg|halifax|qu[eé]bec|mississauga|remote)\b/i;
const MONTHS: Record<string, string> = {
  january: '01', february: '02', march: '03', april: '04', may: '05', june: '06',
  july: '07', august: '08', september: '09', october: '10', november: '11', december: '12',
};

export interface HiringData {
  skills: (SkillCount & { months: string })[];
  postsSampled: number;
  months: string;
}

interface Hit { objectID: string; title: string }
interface Item { children?: { text?: string | null }[] }

export function hiringSignal(roleId: string): Promise<SourceResult<HiringData>> {
  return runSource(
    'hn-who-is-hiring',
    async (signal) => {
      const list = await getJson<{ hits: Hit[] }>(
        'https://hn.algolia.com/api/v1/search_by_date?tags=story,author_whoishiring&hitsPerPage=20',
        signal,
      );
      const threads = list.hits
        .map((h) => ({ id: h.objectID, m: /who is hiring\?\s*\((\w+)\s+(\d{4})\)/i.exec(h.title) }))
        .filter((t): t is { id: string; m: RegExpExecArray } => !!t.m && !!MONTHS[t.m[1].toLowerCase()])
        .map((t) => ({ id: t.id, month: `${t.m[2]}-${MONTHS[t.m[1].toLowerCase()]}` }))
        .sort((a, b) => b.month.localeCompare(a.month))
        .slice(0, 3);
      if (!threads.length) throw new Error('no Who is hiring threads found');

      const items = await Promise.all(threads.map((t) => getJson<Item>(`https://hn.algolia.com/api/v1/items/${t.id}`, signal)));
      const posts = items
        .flatMap((it) => it.children ?? [])
        .map((c) => plainText(c.text ?? ''))
        .filter((t) => t && LOCATION.test(t));
      const months = monthRange(threads.map((t) => t.month));
      return {
        data: { skills: countSkills(posts).map((s) => ({ ...s, months })), postsSampled: posts.length, months },
        source: {
          name: 'Hacker News "Ask HN: Who is hiring?" (Canada or remote posts)',
          url: 'https://news.ycombinator.com/submitted?id=whoishiring',
          period: months,
        },
      };
    },
    { roleId, field: 'hiring' },
  );
}
