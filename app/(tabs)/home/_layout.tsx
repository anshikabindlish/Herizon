/** Owner: Anshika. Home stack. Also hosts the notification scheduler + deep links (Home is always mounted under the tabs). */
import { Stack } from 'expo-router';

import { NotificationDeepLinks, useNotificationScheduler } from '@/features/notifications';

export default function HomeLayout() {
  useNotificationScheduler();
  return (
    <>
      <NotificationDeepLinks />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }} />
    </>
  );
}
