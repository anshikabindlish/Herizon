/**
 * Owner: Ishika. Turns free market signals into a deterministic skill priority for the plan.
 *
 *   priority = demand x (1 + capped npm growth) x (100 - her level) / 100
 *
 * demand: the average of the hiring (HN) and remoteJobs (Himalayas) share of posts mentioning the
 * skill, each scaled so the most-mentioned mapped skill in that source is 1 (raw shares are small, so
 * the 0.5 default for "no data" would otherwise outrank everything). No data from either source: 0.5.
 */
import type { Skill } from './progress';

export interface SkillCountSignal {
  skill: string;
  postsWithSkill: number;
  postsSampled: number;
}
interface SourceRef {
  name: string;
  url: string;
  period: string;
}
interface SourceResult<T> {
  status: string;
  data: T | null;
  source: SourceRef | null;
  fetchedAt?: string | null;
}

/** Mirror of the server's /api/market/signals response (server/src/market/signals/index.ts). */
export interface MarketSignals {
  role: { id: string; title: string; noc: string };
  province: string;
  hiring: SourceResult<{ skills: (SkillCountSignal & { months: string })[]; postsSampled: number; months: string }>;
  remoteJobs: SourceResult<{ skills: SkillCountSignal[]; jobsSampled: number; query: string }>;
  momentum: SourceResult<{ packages: { name: string; lastPeriod: number; previousPeriod: number; growthPct: number | null }[]; lastPeriod: string; previousPeriod: string }>;
  devActivity: SourceResult<{ tags: { tag: string; questionsLast30Days: number }[] }>;
  outlook: SourceResult<{ rating: string; noc: string; nocTitle: string; province: string }>;
  trends: SourceResult<{ notes: { text: string; sources: { title: string; url: string }[] }[] }>;
  missing: string[];
  generatedAt: string;
}

/** Which market skills count as evidence for each of her skills (best-matching one is used). */
export const SKILL_EVIDENCE: Record<string, string[]> = {
  playwright: ['Playwright'],
  cicd: ['CI/CD', 'GitHub Actions', 'Jenkins'],
  'rest-apis': ['API testing', 'Postman'],
  sql: ['SQL'],
  java: ['Java'],
  'test-design': ['test automation'],
};
const NPM_FOR_SKILL: Record<string, string[]> = { playwright: ['playwright', '@playwright/test'] };
export const GROWTH_CAP = 0.5;
export const DEFAULT_DEMAND = 0.5;

export type DemandMap = Record<string, { demand: number; growth: number }>;

function shares(counts: SkillCountSignal[] | undefined): Record<string, number> | null {
  if (!counts?.length) return null;
  const mapped = Object.fromEntries(
    Object.entries(SKILL_EVIDENCE).map(([id, names]) => [
      id,
      Math.max(0, ...counts.filter((c) => names.includes(c.skill) && c.postsSampled > 0).map((c) => c.postsWithSkill / c.postsSampled)),
    ]),
  );
  const top = Math.max(...Object.values(mapped));
  return top > 0 ? Object.fromEntries(Object.entries(mapped).map(([id, v]) => [id, v / top])) : null;
}

export function computeDemand(signals: MarketSignals | null | undefined): DemandMap {
  if (!signals) return {};
  const sources = [shares(signals.hiring.data?.skills), shares(signals.remoteJobs.data?.skills)].filter((s): s is Record<string, number> => !!s);
  const packages = signals.momentum.data?.packages ?? [];
  const out: DemandMap = {};
  for (const id of Object.keys(SKILL_EVIDENCE)) {
    const values = sources.map((s) => s[id]).filter((v) => v !== undefined);
    const demand = values.length ? values.reduce((a, b) => a + b, 0) / values.length : DEFAULT_DEMAND;
    const g = packages.filter((p) => NPM_FOR_SKILL[id]?.includes(p.name) && p.growthPct !== null).map((p) => p.growthPct! / 100);
    const growth = g.length ? Math.max(-GROWTH_CAP, Math.min(GROWTH_CAP, g.reduce((a, b) => a + b, 0) / g.length)) : 0;
    out[id] = { demand, growth };
  }
  return out;
}

/** priority = demand x (1 + growth) x (100 - level) / 100. Skills with no signal use demand 0.5, growth 0. */
export function skillPriority(skill: Pick<Skill, 'id' | 'level'>, demand: DemandMap): number {
  const d = demand[skill.id] ?? { demand: DEFAULT_DEMAND, growth: 0 };
  return d.demand * (1 + d.growth) * ((100 - skill.level) / 100);
}

export const hasDemand = (demand: DemandMap | undefined): demand is DemandMap => !!demand && Object.keys(demand).length > 0;
