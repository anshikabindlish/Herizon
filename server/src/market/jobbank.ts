/**
 * Job Bank (ESDC) open data parsers. Aggregates only: postings are COUNTED per NOC + province;
 * no posting, job title or employer ever leaves this module.
 */
import { createReadStream } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';

import { PROVINCES } from './roles.js';
import { parseCsv, readXlsx } from './zip.js';

export interface WageRow {
  low: number | null;
  median: number | null;
  high: number | null;
  unit: 'hour' | 'year';
  period: string;
}

const num = (s: string | undefined) => {
  const n = Number(String(s ?? '').replace(/[$,\s]/g, ''));
  return s && s.trim() !== '' && Number.isFinite(n) ? n : null;
};

/** Province-level wages for the given NOC codes: { noc: { ON: WageRow } } (and 'NAT' for Canada). */
export async function parseWages(file: string, nocs: string[]): Promise<Record<string, Record<string, WageRow>>> {
  const rows = parseCsv(await readFile(file, 'utf8'));
  const h = rows[0];
  const col = (name: string) => h.indexOf(name);
  const [cNoc, cProv, cEr, cLow, cMed, cHigh, cPeriod, cAnnual] = [
    'NOC_CNP', 'prov', 'ER_Name', 'Low_Wage_Salaire_Minium', 'Median_Wage_Salaire_Median', 'High_Wage_Salaire_Maximal', 'Reference_Period', 'Annual_Wage_Flag_Salaire_annuel',
  ].map(col);
  const out: Record<string, Record<string, WageRow>> = {};
  for (const r of rows.slice(1)) {
    const noc = r[cNoc]?.replace('NOC_', '');
    if (!nocs.includes(noc)) continue;
    const prov = r[cProv];
    // Province-wide rows only (the economic-region rows are finer than we need).
    const isProvinceRow = prov === 'NAT' ? r[cEr] === 'Canada' : r[cEr] === PROVINCES[prov];
    if (!isProvinceRow) continue;
    (out[noc] ??= {})[prov] = {
      low: num(r[cLow]),
      median: num(r[cMed]),
      high: num(r[cHigh]),
      unit: r[cAnnual] === '1' ? 'year' : 'hour',
      period: r[cPeriod],
    };
  }
  return out;
}

/** Number of postings per NOC 2021 code and province in one monthly file (UTF-16, tab-separated). */
export async function countPostings(file: string, nocs: string[]): Promise<Record<string, Record<string, number>>> {
  const byName = Object.fromEntries(Object.entries(PROVINCES).map(([code, name]) => [name, code]));
  const out: Record<string, Record<string, number>> = {};
  const rl = createInterface({ input: createReadStream(file, { encoding: 'utf16le' }) });
  let cNoc = -1;
  let cProv = -1;
  for await (const raw of rl) {
    const cells = raw.replace(/^﻿/, '').split('\t').map((c) => c.replace(/^"|"$/g, ''));
    if (cNoc < 0) {
      cNoc = cells.indexOf('NOC21 Code');
      cProv = cells.indexOf('Province/Territory');
      continue;
    }
    const noc = cells[cNoc];
    if (!nocs.includes(noc)) continue;
    const prov = byName[cells[cProv]];
    if (!prov) continue;
    out[noc] ??= {};
    out[noc][prov] = (out[noc][prov] ?? 0) + 1;
  }
  return out;
}

/** Does the postings file have a skills/requirements column? (It decides topSkillsMentioned.) */
export async function postingsHaveSkillsColumn(file: string): Promise<boolean> {
  const rl = createInterface({ input: createReadStream(file, { encoding: 'utf16le' }) });
  for await (const line of rl) {
    rl.close();
    return /skill|requirement|competenc/i.test(line);
  }
  return false;
}

/** 3-year outlook rating per NOC and province (province-wide rows only). */
export async function parseOutlooks(file: string, nocs: string[]): Promise<Record<string, Record<string, string>>> {
  const rows = readXlsx(await readFile(file));
  const h = rows[0];
  const [cNoc, cOutlook, cProv, cEr, cLang] = ['NOC_Code', 'Outlook', 'Province', 'Economic Region Name', 'LANG'].map((n) => h.indexOf(n));
  const out: Record<string, Record<string, string>> = {};
  for (const r of rows.slice(1)) {
    const noc = r[cNoc]?.replace('NOC_', '');
    if (!nocs.includes(noc) || (cLang >= 0 && r[cLang] !== 'EN')) continue;
    if (r[cEr] !== PROVINCES[r[cProv]]) continue;
    (out[noc] ??= {})[r[cProv]] = r[cOutlook];
  }
  return out;
}
