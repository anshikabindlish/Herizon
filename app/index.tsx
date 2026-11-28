/** Entry redirect (shared). First launch (no gapStatus) -> onboarding, otherwise Home. */
import { Redirect } from 'expo-router';

import { useGapStatus } from '@/state/store';

export default function Index() {
  const gapStatus = useGapStatus();
  return <Redirect href={gapStatus ? '/home' : '/onboarding'} />;
}
