/** Tab layout (shared: changes go through Anshika). Floating glass tab bar. */
import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';

import { GlassTabBar } from '@/components/ui';
import { useGapStatus } from '@/state/store';

export default function TabsLayout() {
  const gapStatus = useGapStatus();
  if (!gapStatus) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      tabBar={(props) => <GlassTabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: 'transparent' } }}
    >
      <Tabs.Screen name="home" options={{ title: 'Home' }} />
      <Tabs.Screen name="grow" options={{ title: 'Grow' }} />
      <Tabs.Screen name="circle" options={{ title: 'Circle' }} />
      <Tabs.Screen name="wealth" options={{ title: 'Wealth' }} />
      <Tabs.Screen name="terms" options={{ title: 'My terms' }} />
    </Tabs>
  );
}
