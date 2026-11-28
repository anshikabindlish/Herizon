/**
 * GET /api/market/signals?role=qa-automation for the Gap Coach. Six free sources, each independent:
 * hiring (HN), remoteJobs (Himalayas), momentum (npm), devActivity (Stack Overflow),
 * outlook (Job Bank, local), trends (Gemini + Google Search grounding).
 */
import { loadRole } from '../cache.js';
import { findRole, PROVINCES, type RoleMapping } from '../roles.js';
import type { SourceRef, SourceResult } from './common.js';
import { devActivitySignal } from './devActivity.js';
import { hiringSignal } from './hiring.js';
import { momentumSignal } from './momentum.js';
import { remoteJobsSignal } from './remoteJobs.js';
import { trendsSignal } from './trends.js';

export interface OutlookData {
  rating: string;
  noc: string;
  nocTitle: string;
  province: string;
}

async function outlookSignal(role: RoleMapping, province: string): Promise<SourceResult<OutlookData>> {
  const data = await loadRole(role);
  const rating = data?.byProvince[province]?.outlook;
  const src = data?.sources.outlooks;
  if (!rating || !src) return { status: 'unavailable', data: null, source: null, fetchedAt: null };
  return {
    status: 'cache',
    data: { rating, noc: role.noc, nocTitle: role.nocTitle, province },
    source: { ...src, name: `${src.name}, NOC ${role.noc}, ${PROVINCES[province] ?? province}` } satisfies SourceRef,
    fetchedAt: data.fetchedAt,
  };
}

export async function marketSignals(roleId: string, province = 'ON') {
  const role = findRole(roleId);
  if (!role) return null;
  const [hiring, remoteJobs, momentum, devActivity, outlook, trends] = await Promise.all([
    hiringSignal(role.appId),
    remoteJobsSignal(role.appId),
    momentumSignal(role.appId),
    devActivitySignal(role.appId),
    outlookSignal(role, province),
    trendsSignal(role.appId),
  ]);
  const sources = { hiring, remoteJobs, momentum, devActivity, outlook, trends };
  return {
    role: { id: role.appId, title: role.title, noc: role.noc },
    province,
    ...sources,
    missing: Object.entries(sources)
      .filter(([, s]) => s.status === 'unavailable')
      .map(([k]) => k),
    generatedAt: new Date().toISOString(),
  };
}

export type MarketSignals = NonNullable<Awaited<ReturnType<typeof marketSignals>>>;
