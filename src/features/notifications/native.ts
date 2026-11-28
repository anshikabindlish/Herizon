/**
 * Thin wrapper over expo-notifications. LOCAL scheduled notifications only (works in Expo Go).
 * On web every call is a safe no-op: the UI shows an in-app preview instead.
 */
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { NotificationMessage } from './library';
import type { PlannedNotification } from './planner';

export const notificationsSupported = Platform.OS !== 'web';

const TAG = 'herizon-daily';

if (notificationsSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

async function ensureChannel() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('daily', {
      name: 'Daily nudges',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
}

export type PermissionResult = 'granted' | 'denied' | 'unsupported';

export async function getPermission(): Promise<PermissionResult> {
  if (!notificationsSupported) return 'unsupported';
  try {
    const { granted } = await Notifications.getPermissionsAsync();
    return granted ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

export async function requestPermission(): Promise<PermissionResult> {
  if (!notificationsSupported) return 'unsupported';
  try {
    await ensureChannel();
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return 'granted';
    const { granted } = await Notifications.requestPermissionsAsync();
    return granted ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

/** Cancels only HERIZON's daily notifications. */
export async function cancelDaily(): Promise<void> {
  if (!notificationsSupported) return;
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    all
      .filter((n) => n.content.data?.tag === TAG)
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
}

/** Replaces the schedule with `items` (one per day, DATE triggers). */
export async function applySchedule(items: PlannedNotification[]): Promise<number> {
  if (!notificationsSupported) return 0;
  if ((await getPermission()) !== 'granted') return 0;
  await ensureChannel();
  await cancelDaily();
  for (const n of items) {
    await Notifications.scheduleNotificationAsync({
      content: { title: n.title, body: n.body, data: { url: n.url, kind: n.kind, tag: TAG } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.date, channelId: 'daily' },
    });
  }
  return items.length;
}

/** Demo button: fires in ~2 seconds (background the app to see the banner). */
export async function sendTest(msg: NotificationMessage): Promise<PermissionResult> {
  const permission = await requestPermission();
  if (permission !== 'granted') return permission;
  await Notifications.scheduleNotificationAsync({
    content: { title: msg.title, body: msg.body, data: { url: msg.url, kind: msg.kind, tag: 'herizon-test' } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 2, channelId: 'daily' },
  });
  return 'granted';
}
