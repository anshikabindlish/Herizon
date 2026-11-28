/** Owner: Anshika. Nested stack so this tab can push its own screens with the tab bar visible. */
import { Stack } from 'expo-router';

export default function Layout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }} />;
}
