/**
 * Turns the raw downloads into one small JSON per role (data/market/roles/<slug>.json, committed),
 * so the API works offline after a fresh clone. Aggregates only; every number keeps its source + period.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { countPostings, parseOutlooks, parseWages, postingsHaveSkillsColumn, type WageRow } from './jobbank.js';
import { ROLES } from './roles.js';
import { parseVacancies, quarterLabel, type VacancyData } from './statcan.js';

const DATA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../data/market');

export interface Source {
  name: string;
  url: string;
  period: string;
}

export interface RoleFile {
  title: string;
  noc: string;
  nocTitle: string;
  mappingConfidence: string;
  mappingEvidence: string;
  /** Month keys, oldest first, e.g. ["2026-08","2026-09","2026-10"] */
  postingMonths: string[];
  /** false = the postings files have no skills/requirements column */
  postingsHaveSkills: boolean;
  byProvince: Record<
    string,
    {
      wage: WageRow | null;
      postingsByMonth: number[] | null;
      vacancies: VacancyData['vacancies'];
      avgOfferedHourlyWage: VacancyData['avgOfferedHourlyWage'];
      outlook: string | null;
    }
  >;
  sources: { wages?: Source; postings?: Source; outlooks?: Source; vacancies?: Source };
  skipped: { source: string; reason: string }[];
  fetchedAt: string;
}

interface Manifest {
  fetchedAt: string;
  files: { source: string; file: string; name: string; url: string; period: string }[];
  skipped: { source: string; reason: string }[];
}

const PAGES: Record<string, string> = {
  wages: 'https://open.canada.ca/data/en/dataset/adad580f-76b0-4502-bd05-20c125de9116',
  postings: 'https://open.canada.ca/data/en/dataset/ea639e28-c0fc-48bf-b5dd-b8899bd43072',
  outlooks: 'https://open.canada.ca/data/en/dataset/b0e112e9-cf53-4e79-8838-23cd98debe5b',
  vacancies: 'https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1410044401',
};

export async function extractAll(manifest: Manifest): Promise<void> {
  const raw = (f: string) => path.join(DATA, 'raw', f);
  const nocs = ROLES.map((r) => r.noc);
  const files = (s: string) => manifest.files.filter((f) => f.source === s);

  const wageFile = files('wages')[0];
  const postingFiles = files('postings').sort((a, b) => a.period.localeCompare(b.period));
  const outlookFile = files('outlooks')[0];
  const vacancyFile = files('vacancies')[0];

  console.log('Extracting…');
  const wages = wageFile ? await parseWages(raw(wageFile.file), nocs) : {};
  const postingCounts = await Promise.all(postingFiles.map((f) => countPostings(raw(f.file), nocs)));
  const hasSkills = postingFiles[0] ? await postingsHaveSkillsColumn(raw(postingFiles[0].file)) : false;
  const outlooks = outlookFile ? await parseOutlooks(raw(outlookFile.file), nocs) : {};
  const vacancies = vacancyFile ? await parseVacancies(raw(vacancyFile.file), nocs) : {};

  // Periods as published by each source.
  const anyWage = Object.values(wages).flatMap((p) => Object.values(p))[0];
  const latestQuarter = Object.values(vacancies)
    .flatMap((p) => Object.values(p))
    .flatMap((v) => [v.vacancies?.period, v.avgOfferedHourlyWage?.period])
    .filter(Boolean)
    .sort()
    .pop();
  const sources: RoleFile['sources'] = {
    ...(wageFile && { wages: { name: `Job Bank Wages (ESDC), ${wageFile.name}`, url: PAGES.wages, period: anyWage?.period ?? wageFile.period } }),
    ...(postingFiles.length && {
      postings: {
        name: "Job Postings Advertised on Canada's National Job Bank Website (ESDC)",
        url: PAGES.postings,
        period: `${postingFiles[0].period} to ${postingFiles[postingFiles.length - 1].period}`,
      },
    }),
    ...(outlookFile && { outlooks: { name: `Job Bank 3-Year Employment Outlooks (ESDC), ${outlookFile.name}`, url: PAGES.outlooks, period: outlookFile.period } }),
    ...(vacancyFile && {
      vacancies: {
        name: 'Statistics Canada, Table 14-10-0444-01, Job vacancies and average offered hourly wage by occupation (unit group), quarterly, unadjusted',
        url: PAGES.vacancies,
        period: latestQuarter ? quarterLabel(latestQuarter) : '',
      },
    }),
  };

  await mkdir(path.join(DATA, 'roles'), { recursive: true });
  for (const role of ROLES) {
    const provs = new Set([
      ...Object.keys(wages[role.noc] ?? {}),
      ...postingCounts.flatMap((c) => Object.keys(c[role.noc] ?? {})),
      ...Object.keys(outlooks[role.noc] ?? {}),
      ...Object.keys(vacancies[role.noc] ?? {}),
    ]);
    const byProvince: RoleFile['byProvince'] = {};
    for (const p of provs) {
      byProvince[p] = {
        wage: wages[role.noc]?.[p] ?? null,
        // A month with no postings for this NOC + province is a real 0 (the month's file was read).
        postingsByMonth: postingFiles.length ? postingCounts.map((c) => c[role.noc]?.[p] ?? 0) : null,
        vacancies: vacancies[role.noc]?.[p]?.vacancies ?? null,
        avgOfferedHourlyWage: vacancies[role.noc]?.[p]?.avgOfferedHourlyWage ?? null,
        outlook: outlooks[role.noc]?.[p] ?? null,
      };
    }
    const file: RoleFile = {
      title: role.title,
      noc: role.noc,
      nocTitle: role.nocTitle,
      mappingConfidence: role.confidence,
      mappingEvidence: role.evidence,
      postingMonths: postingFiles.map((f) => f.period),
      postingsHaveSkills: hasSkills,
      byProvince,
      sources,
      skipped: manifest.skipped,
      fetchedAt: manifest.fetchedAt,
    };
    await writeFile(path.join(DATA, 'roles', `${role.slug}.json`), JSON.stringify(file, null, 2) + '\n');
    console.log(`  wrote roles/${role.slug}.json (${provs.size} provinces)`);
  }
}
