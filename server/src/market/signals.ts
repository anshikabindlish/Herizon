/**
 * Builds the market summary for one role + province from the local data. Reusable by
 * /api/market/role now and a later /api/market/signals for the Gap Coach.
 * Rules: aggregates only, never fill a gap (null + listed in `missing`), every number has a source + period.
 */
import { generateJson } from '../lib/gemini.js';
import { z } from 'zod';

import { loadRole } from './cache.js';
import type { Source } from './extract.js';
import { quarterLabel } from './statcan.js';
import type { RoleMapping } from './roles.js';

export interface RoleMarket {
  title: string;
  noc: string;
  nocTitle: string;
  province: string;
  wageLow: number | null;
  wageMedian: number | null;
  wageHigh: number | null;
  wageUnit: 'hour' | 'year' | null;
  postingsLast3Months: number | null;
  postingsByMonth: { month: string; count: number }[] | null;
  postingsTrend: 'rising' | 'falling' | 'steady' | null;
  vacancies: number | null;
  avgOfferedHourlyWage: number | null;
  outlookRating: string | null;
  outlookPeriod: string | null;
  topSkillsMentioned: Record<string, number> | null;
  insight: string | null;
  missing: string[];
  sources: Source[];
  fetchedAt: string | null;
}

/** Trend needs enough postings to mean anything; below this it's null rather than a guess. */
const MIN_POSTINGS_FOR_TREND = 10;

export async function roleMarket(role: RoleMapping, province: string): Promise<RoleMarket> {
  const data = await loadRole(role);
  const p = data?.byProvince[province];
  const missing: string[] = [];
  const val = <T>(name: string, v: T | null | undefined): T | null => {
    if (v === null || v === undefined) missing.push(name);
    return v ?? null;
  };

  const months = data?.postingMonths ?? [];
  const byMonth = p?.postingsByMonth ?? null;
  const total = byMonth ? byMonth.reduce((a, b) => a + b, 0) : null;
  let trend: RoleMarket['postingsTrend'] = null;
  if (byMonth && total !== null && total >= MIN_POSTINGS_FOR_TREND && byMonth[0] > 0) {
    const change = (byMonth[byMonth.length - 1] - byMonth[0]) / byMonth[0];
    trend = change > 0.1 ? 'rising' : change < -0.1 ? 'falling' : 'steady';
  }

  const sources: Source[] = [];
  const s = data?.sources;
  if (p?.wage && s?.wages) sources.push({ ...s.wages, period: p.wage.period });
  if (byMonth && s?.postings) sources.push(s.postings);
  if (p?.vacancies && s?.vacancies) sources.push({ ...s.vacancies, name: `${s.vacancies.name} (job vacancies)`, period: quarterLabel(p.vacancies.period) });
  if (p?.avgOfferedHourlyWage && s?.vacancies)
    sources.push({ ...s.vacancies, name: `${s.vacancies.name} (average offered hourly wage)`, period: quarterLabel(p.avgOfferedHourlyWage.period) });
  if (p?.outlook && s?.outlooks) sources.push(s.outlooks);

  const result: RoleMarket = {
    title: role.title,
    noc: role.noc,
    nocTitle: role.nocTitle,
    province,
    wageLow: val('wageLow', p?.wage?.low),
    wageMedian: val('wageMedian', p?.wage?.median),
    wageHigh: val('wageHigh', p?.wage?.high),
    wageUnit: val('wageUnit', p?.wage?.unit),
    postingsLast3Months: val('postingsLast3Months', total),
    postingsByMonth: byMonth ? byMonth.map((count, i) => ({ month: months[i], count })) : null,
    postingsTrend: val('postingsTrend', trend),
    vacancies: val('vacancies', p?.vacancies?.value),
    avgOfferedHourlyWage: val('avgOfferedHourlyWage', p?.avgOfferedHourlyWage?.value),
    outlookRating: val('outlookRating', p?.outlook),
    outlookPeriod: val('outlookPeriod', p?.outlook ? (s?.outlooks?.period ?? null) : null),
    // The Job Bank postings files have no skills/requirements column, so this stays null.
    topSkillsMentioned: val('topSkillsMentioned', null),
    insight: null,
    missing,
    sources,
    fetchedAt: data?.fetchedAt ?? null,
  };
  result.insight = await insightFor(result);
  if (!result.insight) missing.push('insight');
  return result;
}

// ---------- Insight: Gemini, numbers checked against the response ----------

const INSIGHT_TIMEOUT_MS = 4_000;

/** Every number that appears in the response's data (not URLs or names). */
function allowedNumbers(r: RoleMarket): Set<number> {
  const nums = new Set<number>();
  const add = (s: string) => {
    for (const m of s.matchAll(/\d+(?:\.\d+)?/g)) nums.add(Number(m[0]));
  };
  const { sources, insight, missing, fetchedAt, title, nocTitle, ...data } = r;
  add(JSON.stringify(data));
  for (const src of sources) add(src.period);
  return nums;
}

/** Numbers in a sentence ("$38.46", "1,204", "2025-2027", "Q2") -> [38.46, 1204, 2025, 2027, 2]. */
const numbersIn = (text: string) => [...text.replace(/(\d),(\d{3})/g, '$1$2').matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));

export function insightIsGrounded(insight: string, r: RoleMarket): boolean {
  const ok = allowedNumbers(r);
  return numbersIn(insight).every((n) => ok.has(n));
}

/** Plain template from the same numbers, used when Gemini is slow or unavailable. */
function templateInsight(r: RoleMarket): string | null {
  const parts: string[] = [];
  if (r.wageMedian !== null && r.wageUnit) parts.push(`the median wage for ${r.nocTitle.toLowerCase()} in ${r.province} is $${r.wageMedian} per ${r.wageUnit}`);
  if (r.postingsLast3Months !== null) parts.push(`Job Bank listed ${r.postingsLast3Months} postings for this occupation there over the last 3 months`);
  if (!parts.length) return null;
  const first = parts.join(', and ');
  return `${first.charAt(0).toUpperCase()}${first.slice(1)}.${r.outlookRating ? ` The ${r.outlookPeriod} outlook is rated ${r.outlookRating.toLowerCase()}.` : ''}`;
}

async function insightFor(r: RoleMarket): Promise<string | null> {
  const facts = {
    occupation: `${r.nocTitle} (NOC ${r.noc})`,
    province: r.province,
    wageLow: r.wageLow,
    wageMedian: r.wageMedian,
    wageHigh: r.wageHigh,
    wageUnit: r.wageUnit,
    postingsLast3Months: r.postingsLast3Months,
    postingsByMonth: r.postingsByMonth,
    postingsTrend: r.postingsTrend,
    vacancies: r.vacancies,
    avgOfferedHourlyWage: r.avgOfferedHourlyWage,
    outlookRating: r.outlookRating,
    outlookPeriod: r.outlookPeriod,
    periods: r.sources.map((s) => s.period),
  };
  const ask = generateJson({
    label: 'market/insight',
    system: [
      'Write 1-2 plain-English sentences for a woman returning to work, summarising the labour-market facts given.',
      'Use ONLY numbers that appear in the facts, exactly as written. Do not calculate percentages, differences or new figures. Do not round.',
      'If a fact is null, do not mention it. No employer names. No advice beyond the facts. Return JSON {insight}.',
    ].join('\n'),
    parts: [{ text: JSON.stringify(facts) }],
    schema: z.object({ insight: z.string().min(10).max(400) }),
    mock: () => ({ insight: templateInsight(r) ?? '' }),
    temperature: 0.2,
  }).then((x) => x.data.insight);
  const timeout = new Promise<string>((resolve) => setTimeout(() => resolve(templateInsight(r) ?? ''), INSIGHT_TIMEOUT_MS));
  const insight = (await Promise.race([ask, timeout])).trim();
  if (!insight) return null;
  if (!insightIsGrounded(insight, r)) {
    console.warn('[market/insight] dropped: contains a number not in the data');
    return null;
  }
  return insight;
}
