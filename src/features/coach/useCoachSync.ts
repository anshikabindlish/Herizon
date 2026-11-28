/**
 * Owner: Ishika. Keeps the plan in step with the profile and the progress loop:
 *  - empty plan (first launch or a demo reset)  -> re-seed progress, build the plan
 *  - plan no longer fits (mode/timeline/month)  -> rebuild it, keeping progress (carry-over)
 *  - a new day                                  -> pick Today, quietly rolling unfinished tasks forward
 */
import { useEffect, useState } from 'react';

import { useActions, usePlan, useProfile } from '@/state/store';

import { monthKey, todayISO } from './dates';
import { asCoachTasks, buildPlan, buildToday, planNeedsRebuild } from './planEngine';
import { sessionsInMonth } from './progress';
import { getProgress, useProgressHydrated, useProgressStore } from './progressStore';

export function useCoachSync(): { notice: string | null } {
  const profile = useProfile();
  const plan = usePlan();
  const { setPlan } = useActions();
  const hydrated = useProgressHydrated();
  const seedFromProfile = useProgressStore((s) => s.seedFromProfile);
  const addRolledOver = useProgressStore((s) => s.addRolledOver);
  const progressVersion = useProgressStore((s) => s.sessions.length + s.skills.length);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!hydrated || !profile.gapStatus) return;
    const date = todayISO();

    // Fresh persona (first launch or a demo reset): start the loop's memory from her profile.
    if (!plan.weeks.length || getProgress().seededFor === null) seedFromProfile(profile);

    if (planNeedsRebuild(plan, profile, date)) {
      const { notice: n, rolledOver, ...next } = buildPlan(profile, getProgress(), plan, date);
      setPlan(next);
      if (rolledOver) addRolledOver(rolledOver);
      setNotice(n);
      return;
    }

    if (asCoachTasks(plan.today)[0]?.date !== date) {
      const t = buildToday(plan, getProgress(), date, profile.stayReadyPace);
      setPlan({ today: t.today });
      if (t.rolledOver) addRolledOver(t.rolledOver);
      setNotice(t.notice);
      return;
    }

    if (profile.gapStatus === 'onBreak') {
      const kept = sessionsInMonth(getProgress(), monthKey(date));
      if (kept !== plan.keepWarmSessionsThisMonth) setPlan({ keepWarmSessionsThisMonth: kept });
    }
  }, [hydrated, profile, plan, progressVersion, setPlan, seedFromProfile, addRolledOver]);

  return { notice };
}
