/**
 * Owner: Ishika. Persisted progress store (zustand + AsyncStorage): the coach loop's memory.
 * Logic lives in progress.ts; this file only wires it to state and storage.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { ProfileState } from '@/state/types';

import { todayISO } from './dates';
import {
  applyPracticeConfidence,
  applyRestDay,
  applySession,
  emptyProgress,
  seedProgress,
  type ProgressState,
  type Session,
  type Sprint,
} from './progress';

export interface ProgressActions {
  /** Log a practice session: updates skill levels, weak spots and the streak. */
  logSession: (session: Omit<Session, 'date'> & { date?: string }) => void;
  /** Rest counts too: a rest day keeps the streak going. */
  markRestDay: (date?: string) => void;
  /** Start fresh from a profile (e.g. after a demo reset). */
  seedFromProfile: (profile: ProfileState) => void;
  setGapStoryDraft: (text: string) => void;
  setBestGapStory: (text: string | null) => void;
  setSprint: (sprint: Sprint | null) => void;
  /** Record tasks that quietly moved forward to `date`. */
  addRolledOver: (n: number, date?: string) => void;
  /** End of a practice session with Grace: confidence after, and what she'll focus on next. */
  finishPractice: (practiceId: string, confidenceAfter: number, nextFocus: string | null) => void;
}

export type ProgressStore = ProgressState & ProgressActions;

export const useProgressStore = create<ProgressStore>()(
  persist(
    (set) => ({
      ...emptyProgress(),
      logSession: ({ date, ...rest }) => set((s) => applySession(s, { ...rest, date: date ?? todayISO() })),
      markRestDay: (date) => set((s) => applyRestDay(s, date ?? todayISO())),
      seedFromProfile: (profile) => set(seedProgress(profile)),
      setGapStoryDraft: (gapStoryDraft) => set({ gapStoryDraft }),
      setBestGapStory: (bestGapStory) => set({ bestGapStory }),
      setSprint: (sprint) => set({ sprint }),
      addRolledOver: (n, date) =>
        set((s) => ({ rolledOver: s.rolledOver + Math.max(0, n), lastRollover: { date: date ?? todayISO(), count: Math.max(0, n) } })),
      finishPractice: (practiceId, after, nextFocus) =>
        set((s) => ({ ...applyPracticeConfidence(s, practiceId, after), graceNextFocus: nextFocus ?? s.graceNextFocus })),
    }),
    {
      name: 'herizon-coach-progress',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s): ProgressState => ({
        seededFor: s.seededFor,
        skills: s.skills,
        sessions: s.sessions,
        weakSpots: s.weakSpots,
        streak: s.streak,
        gapStoryDraft: s.gapStoryDraft,
        bestGapStory: s.bestGapStory,
        sprint: s.sprint,
        rolledOver: s.rolledOver,
        lastRollover: s.lastRollover,
        graceNextFocus: s.graceNextFocus,
      }),
    },
  ),
);

/** Plain data snapshot (no actions), for the plan engine. */
export const getProgress = (): ProgressState => {
  const { logSession, markRestDay, seedFromProfile, setGapStoryDraft, setBestGapStory, setSprint, addRolledOver, finishPractice, ...data } =
    useProgressStore.getState();
  return data;
};

export const useSkills = () => useProgressStore((s) => s.skills);
export const useStreak = () => useProgressStore((s) => s.streak);

export function useProgressHydrated(): boolean {
  const [hydrated, setHydrated] = useState(() => useProgressStore.persist.hasHydrated());
  useEffect(() => {
    const unsub = useProgressStore.persist.onFinishHydration(() => setHydrated(true));
    setHydrated(useProgressStore.persist.hasHydrated());
    return unsub;
  }, []);
  return hydrated;
}
