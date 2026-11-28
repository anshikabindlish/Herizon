/** npm downloads API (no key): last 30 days vs the 30 days before, for test-automation tools. */
import { getJson, runSource, type SourceResult } from './common.js';

export const PACKAGES = ['playwright', '@playwright/test', 'cypress', 'selenium-webdriver'];

export interface MomentumData {
  packages: { name: string; lastPeriod: number; previousPeriod: number; growthPct: number | null }[];
  lastPeriod: string;
  previousPeriod: string;
}

const day = (d: Date) => d.toISOString().slice(0, 10);
const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000);

export function momentumSignal(roleId: string): Promise<SourceResult<MomentumData>> {
  return runSource(
    'npm-momentum',
    async (signal) => {
      // Two back-to-back 30-day windows ending yesterday (npm's data lags by about a day).
      const last = `${day(daysAgo(30))}:${day(daysAgo(1))}`;
      const prev = `${day(daysAgo(60))}:${day(daysAgo(31))}`;
      const get = (range: string, pkg: string) =>
        getJson<{ downloads: number }>(`https://api.npmjs.org/downloads/point/${range}/${pkg}`, signal).then((r) => r.downloads);
      const packages = await Promise.all(
        PACKAGES.map(async (name) => {
          const [a, b] = await Promise.all([get(last, name), get(prev, name)]);
          return { name, lastPeriod: a, previousPeriod: b, growthPct: b > 0 ? Math.round(((a - b) / b) * 1000) / 10 : null };
        }),
      );
      return {
        data: { packages, lastPeriod: last.replace(':', ' to '), previousPeriod: prev.replace(':', ' to ') },
        source: { name: 'npm registry download counts', url: 'https://github.com/npm/registry/blob/main/docs/download-counts.md', period: `${prev.replace(':', ' to ')} vs ${last.replace(':', ' to ')}` },
      };
    },
    { roleId, field: 'momentum' },
  );
}
