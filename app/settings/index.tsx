/**
 * Owner: Anshika. Settings (reached from My terms): gap status, notifications, demo controls.
 */
import { router } from 'expo-router';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { Chip, GlassCard, ModeBadge, PrimaryButton, Screen, SerifHeadline } from '@/components/ui';
import { useStartReturn } from '@/features/home';
import { cancelDaily, clearOptInSeen, NotificationSettings } from '@/features/notifications';
import { useActions, useGapStatus, useNotifications } from '@/state/store';
import { colors, fonts, spacing } from '@/theme';

export default function SettingsScreen() {
  const gapStatus = useGapStatus();
  const notifications = useNotifications();
  const { setGapStatus, resetDemo, setNotifications } = useActions();
  const startReturn = useStartReturn();
  const onBreak = gapStatus === 'onBreak';

  /** Demo toggle: load the persona but keep her notification choices. */
  const demoSwitch = (toOnBreak: boolean) => {
    const keep = { ...notifications };
    resetDemo(toOnBreak ? 'meeraOnBreak' : 'meera');
    setNotifications(keep);
  };

  const resetAll = async () => {
    await cancelDaily().catch(() => {});
    await clearOptInSeen();
    resetDemo('blank');
    router.replace('/onboarding');
  };

  return (
    <Screen>
      <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/terms'))} accessibilityRole="button">
        <Text style={styles.back}>‹ Back</Text>
      </Pressable>
      <View style={styles.headRow}>
        <SerifHeadline text="Settings" accent="Settings" size={40} />
        <ModeBadge />
      </View>

      <GlassCard>
        <Text style={styles.h}>Where are you right now?</Text>
        <Text style={styles.body}>Switch any time. Everything you've logged comes with you.</Text>
        <View style={styles.chips}>
          <Chip
            label="I'm ready to return"
            selected={gapStatus === 'returning'}
            onPress={() => gapStatus !== 'returning' && startReturn()}
          />
          <Chip label="I'm on a break right now" selected={onBreak} onPress={() => setGapStatus('onBreak')} />
        </View>
      </GlassCard>

      <NotificationSettings />

      <GlassCard style={styles.demo}>
        <Text style={styles.kicker}>Demo</Text>
        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Demo: switch mode</Text>
            <Text style={styles.small}>
              {onBreak ? 'Meera, 2 years into her break' : 'Meera, returning after a 5-year break'}
            </Text>
          </View>
          <Switch
            value={onBreak}
            onValueChange={demoSwitch}
            trackColor={{ true: colors.rose, false: colors.gold }}
            thumbColor={colors.text}
              {...({ activeThumbColor: colors.text } as object)}
            accessibilityLabel="Demo: switch mode"
          />
        </View>
        <PrimaryButton label="Reset demo" onPress={resetAll} style={{ marginTop: spacing.lg }} />
        <Text style={[styles.small, { textAlign: 'center', marginTop: spacing.sm }]}>
          Clears everything and starts again from Welcome.
        </Text>
      </GlassCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { fontFamily: fonts.bodyMedium, color: colors.muted, fontSize: 15 },
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  h: { fontFamily: fonts.serif, fontSize: 22, color: colors.text },
  body: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted, marginTop: spacing.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  demo: { borderStyle: 'dashed' },
  kicker: { fontFamily: fonts.bodyMedium, fontSize: 12, letterSpacing: 0.6, textTransform: 'uppercase', color: colors.muted },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.sm },
  label: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.text },
  small: { fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: colors.muted },
});
