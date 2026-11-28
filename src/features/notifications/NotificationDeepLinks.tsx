import * as Notifications from 'expo-notifications';
import { router, type Href } from 'expo-router';
import { useEffect } from 'react';

import { notificationsSupported } from './native';

const handled = new Set<string>();

function NativeDeepLinks() {
  const response = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const id = response.notification.request.identifier + response.notification.date;
    if (handled.has(id)) return;
    handled.add(id);
    const url = response.notification.request.content.data?.url;
    if (typeof url === 'string' && url.startsWith('/')) router.push(url as Href);
  }, [response]);
  return null;
}

/** Tapping a notification opens the right screen (also on cold start). Renders nothing. */
export function NotificationDeepLinks() {
  return notificationsSupported ? <NativeDeepLinks /> : null;
}
