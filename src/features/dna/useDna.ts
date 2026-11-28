/**
 * Skills for the DNA screen. Merges, in this order of trust:
 *   1. the skill she typed herself (profile.breakActivities[].skill),
 *   2. the skill the server named for an activity she logged without one,
 *   3. "Skill to name" (left off the helix). Nothing is invented on-device.
 * Career skills come from the server, or Meera's sample skills when it's unreachable.
 * Re-runs whenever experienceText or breakActivities change.
 */
import { useEffect, useMemo, useRef, useState } from 'react';

import { meeraSkills } from '@/data/meera';
import { useProfile } from '@/state/store';

import { fetchDna, sampleDna, type DnaResult } from './api';

export interface BreakSkillRow {
  key: string;
  activity: string;
  /** null = not named yet ("Skill to name"), not shown on the helix. */
  skill: string | null;
  /** True when the server suggested the name rather than her. */
  suggested: boolean;
}

export function useDna() {
  const { experienceText, breakActivities } = useProfile();
  const [result, setResult] = useState<DnaResult>(sampleDna);
  const [loading, setLoading] = useState(false);
  const requestId = useRef(0);

  const activityNames = useMemo(() => breakActivities.map((a) => a.activity), [breakActivities]);
  const requestKey = JSON.stringify([experienceText, activityNames]);

  useEffect(() => {
    if (!experienceText.trim() && activityNames.length === 0) {
      setResult(sampleDna());
      return;
    }
    const id = ++requestId.current;
    setLoading(true);
    fetchDna(experienceText, activityNames).then((r) => {
      if (id !== requestId.current) return; // a newer call superseded this one
      setResult(r);
      setLoading(false);
    });
    // requestKey captures experienceText + activityNames
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey]);

  const careerSkills = result.careerSkills.length ? result.careerSkills : [...meeraSkills.career];

  const breakRows: BreakSkillRow[] = useMemo(() => {
    if (breakActivities.length === 0) {
      return meeraSkills.fromBreak.map((b) => ({
        key: `sample-${b.source}`,
        activity: b.source,
        skill: b.skill,
        suggested: false,
      }));
    }
    return breakActivities.map((a, i) => {
      const own = a.skill?.trim();
      const named = result.namedBreakSkills[a.activity.trim().toLowerCase()];
      return {
        key: `${i}-${a.loggedAt}-${a.activity}`,
        activity: a.activity,
        skill: own || named || null,
        suggested: !own && !!named,
      };
    });
  }, [breakActivities, result.namedBreakSkills]);

  const breakSkills = breakRows.filter((r) => r.skill).map((r) => r.skill as string);

  return { careerSkills, breakRows, breakSkills, loading, source: result.source };
}
