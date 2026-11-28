import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { useNotifications, usePlan, useProfile } from '@/state/store';

import { fetchNehaExcerpts } from './excerpts';
import { applySchedule, cancelDaily, notificationsSupported } from './native';
import { planNotifications } from './planner';

let queue: Promise<unknown> = Promise.resolve();
const serial = (job: () => Promise<unknown>) => (queue = queue.then(job, job).catch(() => {}));

/**
 * Keeps the next 14 days of notifications in sync with the store.
 * Reschedules when gapStatus, time, frequency, pause or her plan changes, and when the app returns to the foreground.
 */
export function useNotificationScheduler() {
  const n = useNotifications();
  const plan = usePlan();
  const profile = useProfile();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const gapStatus = profile.gapStatus;
  const direction = profile.directions?.[0];
  const active = n.enabled && !n.paused && !!gapStatus;

  useEffect(() => {
    if (!notificationsSupported) return;
    const run = () =>
      serial(async () => {
        if (!active || !gapStatus) return cancelDaily();
        const excerpts = await fetchNehaExcerpts();
        await applySchedule(
          planNotifications({ gapStatus, frequency: n.frequency, hour: n.hour, minute: n.minute, plan, excerpts, direction }),
        );
      });
    clearTimeout(timer.current);
    timer.current = setTimeout(run, 400);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && run());
    return () => {
      clearTimeout(timer.current);
      sub.remove();
    };
  }, [active, gapStatus, n.frequency, n.hour, n.minute, plan, direction]);
}
