/** Builds the anonymous CandidateProfile payload from her store data. Pure + unit-tested. */
import { meeraSkills, meeraTerms } from '@/data/meera';
import type { MyTerms, ProfileState } from '@/state/types';

import type { CandidateProfileData } from './types';

export const DEFAULT_CANDIDATE_CODE = 'A27';

/** Her terms with Meera's demo values filling any gaps (empty store). */
export function withTermDefaults(my: Partial<MyTerms> | null | undefined): MyTerms {
  const d = meeraTerms.myTerms;
  const list = (v: string[] | undefined, fb: string[]) => (v && v.filter(Boolean).length ? v.filter(Boolean) : fb);
  return {
    targetRoles: list(my?.targetRoles, d.targetRoles),
    pay: my?.pay?.trim() || d.pay,
    hours: my?.hours?.trim() || d.hours,
    location: my?.location?.trim() || d.location,
    mustHaves: list(my?.mustHaves, d.mustHaves).slice(0, 5),
    visibleToEmployers: my?.visibleToEmployers ?? d.visibleToEmployers,
    hideNameUntilAccept: my?.hideNameUntilAccept ?? d.hideNameUntilAccept,
  };
}

export function buildCandidateProfile(
  myTerms: MyTerms,
  profile: Pick<ProfileState, 'gapStatus' | 'workStyles' | 'breakActivities'>,
  candidateCode: string = DEFAULT_CANDIDATE_CODE,
): CandidateProfileData {
  const gapStatus = profile.gapStatus === 'onBreak' ? 'onBreak' : 'returning';
  const breakSkills = (profile.breakActivities ?? []).map((a) => ({ skill: a.skill ?? a.activity, sourceActivity: a.activity }));
  return {
    candidateCode,
    targetRoles: myTerms.targetRoles,
    hoursPerWeek: myTerms.hours,
    workStyle: profile.workStyles?.length ? profile.workStyles.join(', ') : 'Hybrid',
    location: myTerms.location,
    mustHaves: myTerms.mustHaves.slice(0, 5),
    payRange: '[placeholder]',
    relevantSkills: [...meeraSkills.career],
    breakSkills: breakSkills.length ? breakSkills : meeraSkills.fromBreak.map((b) => ({ skill: b.skill, sourceActivity: b.source })),
    gapStatus,
    // On a break she is never visible to employers.
    visible: gapStatus === 'returning' && myTerms.visibleToEmployers,
  };
}
