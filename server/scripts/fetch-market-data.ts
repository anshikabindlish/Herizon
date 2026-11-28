/**
 * Download Canada's free official labour-market open data ONCE, then extract small per-role JSON.
 *
 *   cd server && npx tsx scripts/fetch-market-data.ts            # download (skips files you have) + extract
 *   cd server && npx tsx scripts/fetch-market-data.ts --extract  # re-extract from the raw files only
 *
 * Sources (no API keys). Job Bank URLs are looked up in the open.canada.ca catalogue (CKAN API),
 * so the script always takes the latest files; StatCan comes from its Web Data Service.
 * Raw files go to data/market/raw/ (git-ignored); data/market/roles/*.json are committed.
 */
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { extractAll } from '../src/market/extract.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const RAW_DIR = path.join(ROOT, 'data/market/raw');
const CKAN = 'https://open.canada.ca/data/api/action/package_show?id=';

export const DATASETS = {
  wages: { id: 'adad580f-76b0-4502-bd05-20c125de9116', page: 'https://open.canada.ca/data/en/dataset/adad580f-76b0-4502-bd05-20c125de9116' },
  postings: { id: 'ea639e28-c0fc-48bf-b5dd-b8899bd43072', page: 'https://open.canada.ca/data/en/dataset/ea639e28-c0fc-48bf-b5dd-b8899bd43072' },
  outlooks: { id: 'b0e112e9-cf53-4e79-8838-23cd98debe5b', page: 'https://open.canada.ca/data/en/dataset/b0e112e9-cf53-4e79-8838-23cd98debe5b' },
  vacancies: { id: '14100444', page: 'https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1410044401' },
} as const;

interface Resource {
  name: string;
  url: string;
  format: string;
  language?: string[];
  date: string;
}

async function resources(id: string): Promise<Resource[]> {
  const res = await fetch(CKAN + id, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`catalogue ${id}: ${res.status}`);
  const pkg = (await res.json()).result;
  return pkg.resources.map((r: Record<string, unknown>) => ({
    name: ((r.name_translated as Record<string, string>)?.en ?? r.name) as string,
    url: r.url as string,
    format: String(r.format ?? ''),
    language: r.language as string[] | undefined,
    date: String(r.last_modified ?? r.created ?? ''),
  }));
}

const english = (r: Resource) => !r.language || r.language.includes('en');
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
/** "October 2026 Job Postings…" -> 202610 */
const monthKey = (name: string) => {
  const m = /([A-Za-z]+)\s+(\d{4})/.exec(name);
  const i = m ? MONTHS.indexOf(m[1].toLowerCase()) : -1;
  return m && i >= 0 ? Number(m[2]) * 100 + i + 1 : 0;
};

export interface Manifest {
  fetchedAt: string;
  files: { source: keyof typeof DATASETS; file: string; name: string; url: string; period: string }[];
  skipped: { source: string; reason: string }[];
}

async function download(url: string, file: string): Promise<void> {
  const dest = path.join(RAW_DIR, file);
  if (await stat(dest).then((s) => s.size > 0).catch(() => false)) {
    console.log(`  have ${file}`);
    return;
  }
  console.log(`  downloading ${file} …`);
  const res = await fetch(url, { signal: AbortSignal.timeout(300_000) });
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  await writeFile(dest, Buffer.from(await res.arrayBuffer()));
}

async function fetchAll(): Promise<Manifest> {
  await mkdir(RAW_DIR, { recursive: true });
  const manifest: Manifest = { fetchedAt: new Date().toISOString(), files: [], skipped: [] };
  const step = async (source: keyof typeof DATASETS, fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (err) {
      console.warn(`  SKIPPED ${source}: ${(err as Error).message}`);
      manifest.skipped.push({ source, reason: (err as Error).message });
    }
  };

  console.log('Wages (Job Bank / ESDC)');
  await step('wages', async () => {
    const r = (await resources(DATASETS.wages.id))
      .filter((x) => english(x) && /csv/i.test(x.format) && /^\d{4} Wages/.test(x.name.trim()))
      .sort((a, b) => b.name.localeCompare(a.name))[0];
    if (!r) throw new Error('no wages CSV in catalogue');
    await download(r.url, 'wages.csv');
    manifest.files.push({ source: 'wages', file: 'wages.csv', name: r.name.trim(), url: r.url, period: r.name.trim().slice(0, 4) });
  });

  console.log('Job postings (Job Bank / ESDC), latest 3 months');
  await step('postings', async () => {
    const latest = (await resources(DATASETS.postings.id))
      .filter((x) => english(x) && /csv/i.test(x.format) && monthKey(x.name) > 0)
      .sort((a, b) => monthKey(b.name) - monthKey(a.name))
      .slice(0, 3);
    if (latest.length < 3) throw new Error('fewer than 3 monthly CSVs in catalogue');
    for (const r of latest) {
      const k = monthKey(r.name);
      const file = `postings-${Math.floor(k / 100)}-${String(k % 100).padStart(2, '0')}.csv`;
      await download(r.url, file);
      manifest.files.push({ source: 'postings', file, name: r.name, url: r.url, period: `${Math.floor(k / 100)}-${String(k % 100).padStart(2, '0')}` });
    }
  });

  console.log('3-Year Employment Outlooks (Job Bank / ESDC), latest NOC 2021');
  await step('outlooks', async () => {
    const r = (await resources(DATASETS.outlooks.id))
      .filter((x) => english(x) && /NOC 2021/i.test(x.name) && /\.(xlsx|csv)$/i.test(x.url))
      .sort((a, b) => b.name.localeCompare(a.name))[0];
    if (!r) throw new Error('no NOC 2021 outlook file in catalogue');
    const file = `outlooks${path.extname(r.url).toLowerCase()}`;
    await download(r.url, file);
    manifest.files.push({ source: 'outlooks', file, name: r.name, url: r.url, period: /(\d{4}-\d{4})/.exec(r.name)?.[1] ?? '' });
  });

  console.log('Statistics Canada 14-10-0444-01 (Web Data Service full-table CSV)');
  await step('vacancies', async () => {
    const res = await fetch(`https://www150.statcan.gc.ca/t1/wds/rest/getFullTableDownloadCSV/${DATASETS.vacancies.id}/en`, {
      signal: AbortSignal.timeout(30_000),
    });
    const j = (await res.json()) as { status: string; object: string };
    if (j.status !== 'SUCCESS') throw new Error(`WDS: ${j.status}`);
    await download(j.object, 'statcan-14100444.zip');
    manifest.files.push({ source: 'vacancies', file: 'statcan-14100444.zip', name: 'Table 14-10-0444-01', url: j.object, period: '' });
  });

  await writeFile(path.join(RAW_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
  return manifest;
}

const extractOnly = process.argv.includes('--extract');
const manifest: Manifest = extractOnly
  ? JSON.parse(await readFile(path.join(RAW_DIR, 'manifest.json'), 'utf8'))
  : await fetchAll();
if (manifest.skipped.length) console.log('Skipped sources:', manifest.skipped);
await extractAll(manifest);
