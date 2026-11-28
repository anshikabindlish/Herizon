/** "See your worth" stack (shared). No tab bar here: it sits outside app/(tabs). */
import { Stack } from 'expo-router';

export default function WorthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
