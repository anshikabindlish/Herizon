import { StyleSheet, Text } from 'react-native';

import { GlassCard, PrimaryButton } from '@/components/ui';
import { colors, fonts, spacing } from '@/theme';

import { useStartReturn } from '../useStartReturn';

/** ON BREAK: the switch into returning mode. Nothing she logged is lost. */
export function ReadyToReturnCard() {
  const startReturn = useStartReturn();
  return (
    <GlassCard style={styles.card}>
      <Text style={styles.h}>I'm ready to return</Text>
      <Text style={styles.body}>
        When the time feels right, we'll build your return plan. Every break skill and keep-warm session comes with you.
      </Text>
      <PrimaryButton label="Start my return plan" onPress={startReturn} style={{ marginTop: spacing.md }} />
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  card: { borderColor: 'rgba(245, 168, 119, 0.35)' },
  h: { fontFamily: fonts.serif, fontSize: 24, color: colors.goldLight },
  body: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted, marginTop: spacing.xs },
});
