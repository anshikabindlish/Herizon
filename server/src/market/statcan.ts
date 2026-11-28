/**
 * Statistics Canada table 14-10-0444-01: job vacancies and average offered hourly wage by
 * occupation (NOC 2021 unit group), quarterly. Streams the >500 MB CSV straight out of the zip.
 */
import { readFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { Readable } from 'node:stream';
import { createInflateRaw } from 'node:zlib';

import { PROVINCES } from './roles.js';

export interface QuarterValue {
  value: number;
  /** e.g. "2026-04" (first month of the quarter, as StatCan's REF_DATE) */
  period: string;
}

export interface VacancyData {
  vacancies: QuarterValue | null;
  avgOfferedHourlyWage: QuarterValue | null;
}

/** Latest published (non-blank) value per NOC, province and statistic. Blank = suppressed (e.g. "F"), never filled. */
export async function parseVacancies(zipFile: string, nocs: string[]): Promise<Record<string, Record<string, VacancyData>>> {
  const buf = await readFile(zipFile);
  if (buf.readUInt32LE(0) !== 0x04034b50) throw new Error('not a zip');
  const start = 30 + buf.readUInt16LE(26) + buf.readUInt16LE(28); // first entry = the data CSV
  const rl = createInterface({ input: Readable.from([buf.subarray(start)]).pipe(createInflateRaw()) });
  const byName: Record<string, string> = { Canada: 'NAT', ...Object.fromEntries(Object.entries(PROVINCES).map(([c, n]) => [n, c])) };
  const wanted = new RegExp(`\\[(${nocs.join('|')})\\]"`);
  const out: Record<string, Record<string, VacancyData>> = {};

  for await (const line of rl) {
    if (!wanted.test(line)) continue;
    const c = line.slice(1, -1).split('","');
    const [refDate, geo, , occ, stat] = c;
    const value = c[11];
    const prov = byName[geo];
    const noc = /\[(\d{5})\]$/.exec(occ)?.[1];
    if (!prov || !noc || value === '') continue;
    const key = stat === 'Job vacancies' ? 'vacancies' : stat === 'Average offered hourly wage' ? 'avgOfferedHourlyWage' : null;
    if (!key) continue;
    const slot = ((out[noc] ??= {})[prov] ??= { vacancies: null, avgOfferedHourlyWage: null });
    if (!slot[key] || refDate > slot[key]!.period) slot[key] = { value: Number(value), period: refDate };
  }
  return out;
}

/** "2026-04" -> "2026 Q2" */
export const quarterLabel = (refDate: string) => `${refDate.slice(0, 4)} Q${Math.ceil(Number(refDate.slice(5, 7)) / 3)}`;
