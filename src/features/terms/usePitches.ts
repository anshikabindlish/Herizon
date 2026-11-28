import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { listPitches, respondToPitch } from '@/lib/base44';

import type { DataSource, PitchRecord, PitchStatus } from './types';

export const POLL_MS = 5000;

/**
 * Her pitches, polled every 5 s while the screen is focused, so a pitch sent from the Base44
 * portal appears live. New ids are flagged for the gentle "New pitch" animation.
 */
export function usePitches(candidateCode: string, { live = true }: { live?: boolean } = {}) {
  const [pitches, setPitches] = useState<PitchRecord[]>([]);
  const [source, setSource] = useState<DataSource | null>(null);
  const [loading, setLoading] = useState(true);
  const [newIds, setNewIds] = useState<string[]>([]);
  const seen = useRef<Set<string> | null>(null);
  const overrides = useRef<Record<string, PitchStatus>>({});

  const load = useCallback(async () => {
    const r = await listPitches(candidateCode);
    const list = r.data.map((p) => (overrides.current[p.id] ? { ...p, status: overrides.current[p.id] } : p));
    if (seen.current) {
      const fresh = list.filter((p) => !seen.current!.has(p.id)).map((p) => p.id);
      if (fresh.length) {
        setNewIds((ids) => [...ids, ...fresh]);
        setTimeout(() => setNewIds((ids) => ids.filter((id) => !fresh.includes(id))), 8000);
      }
    }
    seen.current = new Set(list.map((p) => p.id));
    setPitches(list);
    setSource(r.source);
    setLoading(false);
  }, [candidateCode]);

  useFocusEffect(
    useCallback(() => {
      let stopped = false;
      let timer: ReturnType<typeof setTimeout>;
      const tick = async () => {
        await load();
        if (!stopped && live) timer = setTimeout(tick, POLL_MS);
      };
      tick();
      return () => {
        stopped = true;
        clearTimeout(timer);
      };
    }, [load, live]),
  );

  const respond = useCallback(async (id: string, status: Exclude<PitchStatus, 'pending'>) => {
    overrides.current[id] = status;
    setPitches((list) => list.map((p) => (p.id === id ? { ...p, status } : p)));
    await respondToPitch(id, status);
  }, []);

  return { pitches, source, loading, newIds, respond };
}
