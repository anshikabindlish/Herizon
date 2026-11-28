/**
 * Himalayas Remote Jobs API (public, no key). Counts skill mentions in descriptions of remote jobs
 * matching the role. Aggregates only; company names and descriptions never leave this module.
 */
import { countSkills, getJson, plainText, runSource, type SkillCount, type SourceResult } from './common.js';

const ROLE_QUERY: Record<string, { q: string; title: RegExp }> = {
  'qa-automation': { q: 'qa automation', title: /\b(qa|quality|test|sdet)\b/i },
  'tech-ba': { q: 'business analyst', title: /\banalyst\b/i },
  'eng-project-coordinator': { q: 'technical project coordinator', title: /\b(project|program) (coordinator|manager)\b/i },
};

export interface RemoteJobsData {
  skills: SkillCount[];
  jobsSampled: number;
  query: string;
}

interface Job { title?: string; description?: string; pubDate?: number }

export function remoteJobsSignal(roleId: string): Promise<SourceResult<RemoteJobsData>> {
  const role = ROLE_QUERY[roleId] ?? ROLE_QUERY['qa-automation'];
  return runSource(
    `himalayas-${roleId}`,
    async (signal) => {
      const pages = await Promise.all(
        [0, 20, 40].map((offset) =>
          getJson<{ jobs?: Job[] }>(`https://himalayas.app/jobs/api/search?q=${encodeURIComponent(role.q)}&limit=20&offset=${offset}`, signal),
        ),
      );
      const jobs = pages.flatMap((p) => p.jobs ?? []).filter((j) => role.title.test(j.title ?? ''));
      if (!jobs.length) throw new Error('no matching remote jobs');
      const texts = jobs.map((j) => plainText(`${j.title ?? ''} ${j.description ?? ''}`));
      const dates = jobs.map((j) => j.pubDate).filter((d): d is number => typeof d === 'number').sort((a, b) => a - b);
      const day = (s: number) => new Date(s * 1000).toISOString().slice(0, 10);
      return {
        data: { skills: countSkills(texts), jobsSampled: jobs.length, query: role.q },
        source: {
          name: 'Himalayas remote jobs',
          url: 'https://himalayas.app/jobs',
          period: dates.length ? `posted ${day(dates[0])} to ${day(dates[dates.length - 1])}` : `fetched ${new Date().toISOString().slice(0, 10)}`,
        },
      };
    },
    { roleId, field: 'remoteJobs' },
  );
}
