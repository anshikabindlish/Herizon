/**
 * Global app state: Zustand + AsyncStorage persist.
 * Shared file: changes go through Anshika. Feature owners update their slice through the
 * generic setters (setPlan, setWealth, ...) instead of editing this file.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { useShallow } from 'zustand/react/shallow';

import {
  defaultNotifications,
  meeraOnBreakPlan,
  meeraOnBreakProfile,
  meeraPlan,
  meeraProfile,
  meeraTerms,
  meeraWealth,
} from '../data/meera';
import type {
  BreakActivity,
  GapStatus,
  NotificationsState,
  Persona,
  PlanState,
  ProfileState,
  TermsState,
  WealthState,
} from './types';

export * from './types';

export interface AppState {
  profile: ProfileState;
  plan: PlanState;
  wealth: WealthState;
  terms: TermsState;
  notifications: NotificationsState;
}

export interface AppActions {
  setGapStatus: (status: GapStatus) => void;
  /** onBreak -> returning. Keeps breakActivities and keep-warm progress so nothing is lost. */
  switchToReturning: () => void;
  updateProfile: (patch: Partial<ProfileState>) => void;
  logBreakActivity: (activity: string, skill?: string) => void;
  setPlan: (patch: Partial<PlanState>) => void;
  setWealth: (patch: Partial<WealthState>) => void;
  setTerms: (patch: Partial<TermsState>) => void;
  setNotifications: (patch: Partial<NotificationsState>) => void;
  /** Load a demo persona ('meera' | 'meeraOnBreak') or wipe to first-launch state ('blank'). */
  resetDemo: (persona: Persona) => void;
}

export type AppStore = AppState & AppActions;

const emptyProfile: ProfileState = {
  gapStatus: null,
  breakLength: null,
  breakReasons: [],
  breakActivities: [],
  expectedReturn: null,
  timeline: null,
  stayReadyPace: null,
  directions: [],
  workStyles: [],
  targetRoleId: null,
  experienceText: '',
};

const emptyPlan: PlanState = {
  mode: null,
  weeks: [],
  today: [],
  currentWeek: 0,
  keepWarmSessionsThisMonth: 0,
};

const blankState = (): AppState => ({
  profile: emptyProfile,
  plan: emptyPlan,
  wealth: meeraWealth,
  terms: { ...meeraTerms, myTerms: { ...meeraTerms.myTerms }, published: false },
  notifications: defaultNotifications,
});

const personaState = (persona: Persona): AppState => {
  switch (persona) {
    case 'meera':
      return { ...blankState(), profile: meeraProfile, plan: meeraPlan };
    case 'meeraOnBreak':
      return { ...blankState(), profile: meeraOnBreakProfile, plan: meeraOnBreakPlan };
    default:
      return blankState();
  }
};

export const useAppStore = create<AppStore>()(
  persist(
    (set) => ({
      ...blankState(),

      setGapStatus: (gapStatus) =>
        set((s) => ({
          profile: { ...s.profile, gapStatus },
          plan: { ...s.plan, mode: gapStatus === 'returning' ? 'return' : 'stayReady' },
        })),

      switchToReturning: () =>
        set((s) => ({
          // breakActivities and keepWarmSessionsThisMonth are intentionally kept.
          profile: { ...s.profile, gapStatus: 'returning' },
          plan: { ...s.plan, mode: 'return' },
        })),

      updateProfile: (patch) => set((s) => ({ profile: { ...s.profile, ...patch } })),

      logBreakActivity: (activity, skill) =>
        set((s) => ({
          profile: {
            ...s.profile,
            breakActivities: [
              ...s.profile.breakActivities,
              { activity, skill, loggedAt: new Date().toISOString() } satisfies BreakActivity,
            ],
          },
        })),

      setPlan: (patch) => set((s) => ({ plan: { ...s.plan, ...patch } })),
      setWealth: (patch) => set((s) => ({ wealth: { ...s.wealth, ...patch } })),
      setTerms: (patch) => set((s) => ({ terms: { ...s.terms, ...patch } })),
      setNotifications: (patch) =>
        set((s) => ({ notifications: { ...s.notifications, ...patch } })),

      resetDemo: (persona) => set(personaState(persona)),
    }),
    {
      name: 'herizon-store',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s): AppState => ({
        profile: s.profile,
        plan: s.plan,
        wealth: s.wealth,
        terms: s.terms,
        notifications: s.notifications,
      }),
    },
  ),
);

// ---------- Typed hooks ----------

export const useProfile = () => useAppStore((s) => s.profile);
export const useGapStatus = () => useAppStore((s) => s.profile.gapStatus);
export const usePlan = () => useAppStore((s) => s.plan);
export const useWealth = () => useAppStore((s) => s.wealth);
export const useTerms = () => useAppStore((s) => s.terms);
export const useNotifications = () => useAppStore((s) => s.notifications);

export const useActions = (): AppActions =>
  useAppStore(
    useShallow((s) => ({
      setGapStatus: s.setGapStatus,
      switchToReturning: s.switchToReturning,
      updateProfile: s.updateProfile,
      logBreakActivity: s.logBreakActivity,
      setPlan: s.setPlan,
      setWealth: s.setWealth,
      setTerms: s.setTerms,
      setNotifications: s.setNotifications,
      resetDemo: s.resetDemo,
    })),
  );

/** True once persisted state has loaded from AsyncStorage. Gate redirects on this. */
export function useHasHydrated(): boolean {
  const [hydrated, setHydrated] = useState(() => useAppStore.persist.hasHydrated());
  useEffect(() => {
    const unsub = useAppStore.persist.onFinishHydration(() => setHydrated(true));
    setHydrated(useAppStore.persist.hasHydrated());
    return unsub;
  }, []);
  return hydrated;
}
