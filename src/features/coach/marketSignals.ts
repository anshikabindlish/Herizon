/**
 * Owner: Ishika. Free market signals for the Gap Coach (GET /api/market/signals), via withFallback
 * (4 s). The committed server snapshot is the mock, so it works offline and on first launch.
 */
import { useEffect, useMemo, useState } from 'react';

import { API_BASE_URL } from '@/config';
import { withFallback } from '@/lib/withFallback';

import ebSnapshot from '../../../server/data/market/signals-snapshot/eng-project-coordinator.json';
import qaSnapshot from '../../../server/data/market/signals-snapshot/qa-automation.json';
import baSnapshot from '../../../server/data/market/signals-snapshot/tech-ba.json';
import { computeDemand, type DemandMap, type MarketSignals } from './demand';

const SNAPSHOTS: Record<string, MarketSignals> = {
  'qa-automation': qaSnapshot as unknown as MarketSignals,
  'tech-ba': baSnapshot as unknown as MarketSignals,
  'eng-project-coordinator': ebSnapshot as unknown as MarketSignals,
};

export const snapshotFor = (roleId: string | null | undefined): MarketSignals =>
  SNAPSHOTS[roleId ?? ''] ?? SNAPSHOTS['qa-automation'];

const memo = new Map<string, Promise<MarketSignals>>();

export function fetchMarketSignals(roleId: string | null | undefined): Promise<MarketSignals> {
  const id = roleId && SNAPSHOTS[roleId] ? roleId : 'qa-automation';
  if (!memo.has(id)) {
    memo.set(
      id,
      withFallback(
        async (signal) => {
          const res = await fetch(`${API_BASE_URL}/api/market/signals?role=${encodeURIComponent(id)}&province=ON`, { signal });
          if (!res.ok) throw new Error(`market/signals ${res.status}`);
          return (await res.json()) as MarketSignals;
        },
        () => snapshotFor(id),
      ),
    );
  }
  return memo.get(id)!;
}

/** Signals for her target role (snapshot immediately, live data when it arrives) + the derived demand. */
export function useMarketSignals(roleId: string | null | undefined): { signals: MarketSignals; demand: DemandMap } {
  const [signals, setSignals] = useState<MarketSignals>(() => snapshotFor(roleId));
  useEffect(() => {
    let alive = true;
    fetchMarketSignals(roleId).then((s) => alive && setSignals(s));
    return () => {
      alive = false;
    };
  }, [roleId]);
  const demand = useMemo(() => computeDemand(signals), [signals]);
  return { signals, demand };
}
