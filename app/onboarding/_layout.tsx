/** Owner: Reva. Welcome -> "Where are you right now?" -> Intake -> Goals. No tab bar here. */
import { Stack } from 'expo-router';

export default function OnboardingLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
