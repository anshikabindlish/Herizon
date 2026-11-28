/**
 * Stack Exchange API (no key, site=stackoverflow): questions created in the last 30 days per tag.
 * 4 requests, cached 24 h, so well under the 300/day anonymous quota.
 */
import { getJson, runSource, type SourceResult } from './common.js';

export const TAGS = ['playwright', 'selenium', 'cypress', 'github-actions'];

export interface DevActivityData {
  tags: { tag: string; questionsLast30Days: number }[];
}

export function devActivitySignal(roleId: string): Promise<SourceResult<DevActivityData>> {
  return runSource(
    'stackoverflow-tags',
    async (signal) => {
      const to = Math.floor(Date.now() / 1000);
      const from = to - 30 * 86_400;
      const tags = await Promise.all(
        TAGS.map(async (tag) => {
          const r = await getJson<{ total: number }>(
            `https://api.stackexchange.com/2.3/questions?tagged=${encodeURIComponent(tag)}&fromdate=${from}&todate=${to}&site=stackoverflow&filter=total`,
            signal,
          );
          return { tag, questionsLast30Days: r.total };
        }),
      );
      const d = (s: number) => new Date(s * 1000).toISOString().slice(0, 10);
      return {
        data: { tags },
        source: { name: 'Stack Overflow questions (Stack Exchange API)', url: 'https://stackoverflow.com/tags', period: `${d(from)} to ${d(to)}` },
      };
    },
    { roleId, field: 'devActivity' },
  );
}
