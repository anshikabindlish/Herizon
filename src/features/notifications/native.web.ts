/**
 * Web stub: expo-notifications isn't loaded on web (avoids its push-token warnings).
 * The UI shows an in-app preview instead. Must export the same API as native.ts.
 */
import type { NotificationMessage } from './library';
import type { PlannedNotification } from './planner';

export const notificationsSupported = false;
export type PermissionResult = 'granted' | 'denied' | 'unsupported';

export async function getPermission(): Promise<PermissionResult> {
  return 'unsupported';
}
export async function requestPermission(): Promise<PermissionResult> {
  return 'unsupported';
}
export async function cancelDaily(): Promise<void> {}
export async function applySchedule(_items: PlannedNotification[]): Promise<number> {
  return 0;
}
export async function sendTest(_msg: NotificationMessage): Promise<PermissionResult> {
  return 'unsupported';
}
