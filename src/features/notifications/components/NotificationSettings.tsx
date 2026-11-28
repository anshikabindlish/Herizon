import { useEffect, useMemo, useState } from 'react';
import { Platform, StyleSheet, Switch, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';

import { Chip, GlassCard, PrimaryButton } from '@/components/ui';
import { useActions, useNotifications, usePlan, useProfile } from '@/state/store';
import { colors, fonts, spacing } from '@/theme';

import { fetchNehaExcerpts } from '../excerpts';
import type { NotificationMessage } from '../library';
import { getPermission, requestPermission, sendTest, type PermissionResult } from '../native';
import { formatTime, messageForDate, planNotifications } from '../planner';
import { TimePicker } from './TimePicker';

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Time, frequency, pause, upcoming preview and the demo test button. */
export function NotificationSettings() {
  const n = useNotifications();
  const plan = usePlan();
  const profile = useProfile();
  const { setNotifications } = useActions();
  const gapStatus = profile.gapStatus ?? 'returning';
  const [permission, setPermission] = useState<PermissionResult | null>(null);
  const [excerpts, setExcerpts] = useState<string[]>([]);
  const [preview, setPreview] = useState<NotificationMessage | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    getPermission().then(setPermission);
    fetchNehaExcerpts().then(setExcerpts);
  }, []);

  const input = { gapStatus, frequency: n.frequency, hour: n.hour, minute: n.minute, plan, excerpts, direction: profile.directions?.[0] };
  const upcoming = useMemo(() => planNotifications({ ...input, days: 7 }).slice(0, 3), [JSON.stringify(input)]); // eslint-disable-line react-hooks/exhaustive-deps

  const turnOn = async () => {
    const p = await requestPermission();
    setPermission(p);
    setNotifications({ enabled: p !== 'denied', paused: false });
    if (p === 'denied') setStatus('Notifications are off for HERIZON in your phone settings. You can allow them there any time.');
  };

  const test = async () => {
    const msg = messageForDate(new Date(), { ...input, frequency: 'daily' }) ?? messageForDate(new Date(), input)!;
    if (Platform.OS === 'web') {
      setPreview(msg);
      setTimeout(() => setPreview(null), 5000);
      return;
    }
    const p = await sendTest(msg);
    setStatus(p === 'granted' ? 'Sent: it arrives in a couple of seconds. Try locking your phone.' : 'Allow notifications for HERIZON to see the test.');
  };

  const on = n.enabled && !n.paused;

  return (
    <View style={{ gap: spacing.lg }}>
      {preview && (
        <Animated.View entering={FadeInDown} exiting={FadeOut}>
          <GlassCard strong style={styles.preview}>
            <Text style={styles.previewApp}>HERIZON · now</Text>
            <Text style={styles.previewTitle}>{preview.title}</Text>
            <Text style={styles.previewBody}>{preview.body}</Text>
            <Text style={styles.previewNote}>Web preview. On a phone this arrives as a real notification.</Text>
          </GlassCard>
        </Animated.View>
      )}

      <GlassCard>
        <View style={styles.headRow}>
          <Text style={styles.h}>Daily reminders</Text>
          <Text style={[styles.state, on && { color: colors.gold }]}>{!n.enabled ? 'Off' : n.paused ? 'Paused' : 'On'}</Text>
        </View>
        <Text style={styles.body}>
          One gentle notification a day, at most. {gapStatus === 'onBreak' ? 'Lighter while you’re on a break.' : 'Focused on your return.'}
        </Text>
        {!n.enabled && (
          <View style={{ marginTop: spacing.md }}>
            <PrimaryButton label="Turn on reminders" onPress={turnOn} />
          </View>
        )}
        {n.enabled && (
          <View style={styles.switchRow}>
            <Text style={styles.label}>Pause notifications</Text>
            <Switch
              value={n.paused}
              onValueChange={(paused) => setNotifications({ paused })}
              trackColor={{ true: colors.gold, false: 'rgba(244, 236, 230,0.2)' }}
              thumbColor={colors.text}
              {...({ activeThumbColor: colors.text } as object)}
              accessibilityLabel="Pause notifications"
            />
          </View>
        )}
        {n.paused && <Text style={styles.small}>Paused. Nothing will arrive until you switch this back. Take all the time you need.</Text>}
        {permission === 'denied' && n.enabled && (
          <Text style={styles.small}>Notifications are blocked in your phone settings, so nothing can arrive yet.</Text>
        )}
      </GlassCard>

      <GlassCard>
        <Text style={styles.h}>Time</Text>
        <View style={{ marginTop: spacing.md }}>
          <TimePicker hour={n.hour} minute={n.minute} onChange={(hour, minute) => setNotifications({ hour, minute })} />
        </View>
      </GlassCard>

      <GlassCard>
        <Text style={styles.h}>How often</Text>
        <View style={styles.chips}>
          <Chip label="Daily" selected={n.frequency === 'daily'} onPress={() => setNotifications({ frequency: 'daily' })} />
          <Chip label="3 a week (Mon, Wed, Fri)" selected={n.frequency === '3week'} onPress={() => setNotifications({ frequency: '3week' })} />
        </View>
      </GlassCard>

      <GlassCard>
        <Text style={styles.h}>Coming up</Text>
        {upcoming.map((u) => (
          <View key={u.date.toISOString()} style={styles.upRow}>
            <Text style={styles.upDay}>
              {DAY[u.date.getDay()]} {formatTime(u.date.getHours(), u.date.getMinutes())}
            </Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.upTitle}>{u.title}</Text>
              <Text style={styles.upBody} numberOfLines={2}>{u.body}</Text>
            </View>
          </View>
        ))}
        <View style={{ marginTop: spacing.md }}>
          <PrimaryButton label="Send a test notification" onPress={test} />
        </View>
        {status && <Text style={[styles.small, { marginTop: spacing.sm }]}>{status}</Text>}
      </GlassCard>
    </View>
  );
}

const styles = StyleSheet.create({
  headRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  h: { fontFamily: fonts.serif, fontSize: 22, color: colors.text },
  state: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.muted },
  body: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted, marginTop: spacing.xs },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.md },
  label: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.text },
  small: { fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: colors.muted, marginTop: spacing.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  upRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  upDay: { width: 74, fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.gold, marginTop: 2 },
  upTitle: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.text },
  upBody: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.muted },
  preview: { borderColor: 'rgba(245, 168, 119, 0.4)' },
  previewApp: { fontFamily: fonts.bodyMedium, fontSize: 11, color: colors.muted, letterSpacing: 0.4 },
  previewTitle: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.text, marginTop: 4 },
  previewBody: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.text, marginTop: 2 },
  previewNote: { fontFamily: fonts.body, fontSize: 11, color: colors.muted, marginTop: spacing.sm },
});
