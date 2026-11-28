/**
 * Owner: Ishika. Keeps the plan in step with the profile and the progress loop:
 *  - empty plan (first launch or a demo reset)  -> re-seed progress, build the plan
 *  - plan no longer fits (mode/timeline/month)  -> rebuild it, keeping progress (carry-over)
 *  - a new day, or a sprint started/ended       -> pick Today, quietly rolling unfinished tasks forward
 */
import { useEffect } from 'react';

import { useActions, usePlan, useProfile } from '@/state/store';

import { monthKey, todayISO } from './dates';
import { useMarketSignals } from './marketSignals';
import { asCoachTasks, asCoachWeeks, buildPlan, buildToday, orderRefreshTasks, planNeedsRebuild, todayNeedsRefresh } from './planEngine';
import { sessionsInMonth } from './progress';
import { getProgress, useProgressHydrated, useProgressStore } from './progressStore';

export function useCoachSync(): void {
  const profile = useProfile();
  const plan = usePlan();
  const { setPlan } = useActions();
  const hydrated = useProgressHydrated();
  // Free market signals order the Refresh tasks and Today's refresh pick (snapshot first, live when it lands).
  const { demand } = useMarketSignals(profile.targetRoleId);
  const seedFromProfile = useProgressStore((s) => s.seedFromProfile);
  const addRolledOver = useProgressStore((s) => s.addRolledOver);
  // Re-run when the loop's memory changes in ways the plan depends on.
  const progressVersion = useProgressStore((s) => `${s.sessions.length}|${s.skills.length}|${s.sprint?.date ?? ''}|${s.sprint?.startDate ?? ''}`);

  useEffect(() => {
    if (!hydrated || !profile.gapStatus) return;
    const date = todayISO();

    // Fresh persona (first launch or a demo reset): start the loop's memory from her profile.
    if (!plan.weeks.length || getProgress().seededFor === null) seedFromProfile(profile);

    if (planNeedsRebuild(plan, profile, date)) {
      const { notice, rolledOver, ...next } = buildPlan(profile, getProgress(), plan, date, demand);
      setPlan(next);
      if (rolledOver) addRolledOver(rolledOver, date);
      return;
    }

    const progress = getProgress();
    if (todayNeedsRefresh(plan, progress, date)) {
      // Same day (a sprint started or ended): replace Today. New day: roll unfinished tasks forward.
      const sameDay = asCoachTasks(plan.today)[0]?.date === date;
      const t = buildToday(sameDay ? { ...plan, today: [] } : plan, progress, date, profile.stayReadyPace, demand);
      setPlan({ today: t.today });
      if (t.rolledOver) addRolledOver(t.rolledOver, date);
      return;
    }

    // Live signals can arrive after the plan was built: re-order the Refresh weeks (no-op if unchanged).
    if (plan.mode === 'return') {
      const ordered = orderRefreshTasks(asCoachWeeks(plan.weeks), progress, demand);
      const key = (ws: typeof ordered) => ws.map((w) => w.tasks.map((t) => t.id).join(',')).join('|');
      if (key(ordered) !== key(asCoachWeeks(plan.weeks))) {
        setPlan({ weeks: ordered });
        return;
      }
    }

    if (profile.gapStatus === 'onBreak') {
      const kept = sessionsInMonth(progress, monthKey(date));
      if (kept !== plan.keepWarmSessionsThisMonth) setPlan({ keepWarmSessionsThisMonth: kept });
    }
  }, [hydrated, profile, plan, progressVersion, demand, setPlan, seedFromProfile, addRolledOver]);
}
