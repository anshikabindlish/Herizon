/**
 * Owner: Anshika. Placeholder settings with the demo controls everyone needs while building:
 * "Demo: switch mode" flips gapStatus; reset loads a persona.
 */
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Chip, GlassCard, ModeBadge, Screen, SerifHeadline } from '@/components/ui';
import { useActions, useGapStatus } from '@/state/store';
import { colors, fonts, spacing } from '@/theme';

export default function SettingsScreen() {
  const gapStatus = useGapStatus();
  const { setGapStatus, switchToReturning, resetDemo } = useActions();
  return (
    <Screen>
      <Text style={styles.back} onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}>
        ‹ Back
      </Text>
      <SerifHeadline text="Settings" accent="Settings" />
      <ModeBadge />
      <GlassCard>
        <Text style={styles.label}>Demo: switch mode</Text>
        <View style={styles.row}>
          <Chip label="Returning" selected={gapStatus === 'returning'} onPress={() => (gapStatus === 'onBreak' ? switchToReturning() : setGapStatus('returning'))} />
          <Chip label="On a break" selected={gapStatus === 'onBreak'} onPress={() => setGapStatus('onBreak')} />
        </View>
      </GlassCard>
      <GlassCard>
        <Text style={styles.label}>Reset demo</Text>
        <View style={styles.row}>
          <Chip label="Meera (returning)" onPress={() => resetDemo('meera')} />
          <Chip label="Meera (on break)" onPress={() => resetDemo('meeraOnBreak')} />
          <Chip
            label="First launch"
            onPress={() => {
              resetDemo('blank');
              router.replace('/onboarding');
            }}
          />
        </View>
      </GlassCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { fontFamily: fonts.bodyMedium, color: colors.muted, fontSize: 15 },
  label: { fontFamily: fonts.bodyMedium, color: colors.text, fontSize: 14, marginBottom: spacing.md },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
