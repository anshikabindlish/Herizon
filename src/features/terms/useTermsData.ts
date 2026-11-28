import { useMemo } from 'react';

import { useActions, useProfile, useTerms } from '@/state/store';
import type { MyTerms } from '@/state/types';

import { buildCandidateProfile, DEFAULT_CANDIDATE_CODE, withTermDefaults } from './candidate';

/** Her terms (with Meera fallbacks), the anonymous payload, and setters. */
export function useTermsData() {
  const terms = useTerms();
  const profile = useProfile();
  const { setTerms } = useActions();
  const myTerms = useMemo(() => withTermDefaults(terms?.myTerms), [terms?.myTerms]);
  const candidateCode = terms?.candidateCode || DEFAULT_CANDIDATE_CODE;
  const candidate = useMemo(() => buildCandidateProfile(myTerms, profile, candidateCode), [myTerms, profile, candidateCode]);
  return {
    onBreak: profile.gapStatus === 'onBreak',
    myTerms,
    candidate,
    candidateCode,
    published: !!terms?.published,
    updateTerms: (patch: Partial<MyTerms>) => setTerms({ myTerms: { ...myTerms, ...patch } }),
    setPublished: (published: boolean) => setTerms({ published, candidateCode }),
  };
}
