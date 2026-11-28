import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { useGapStatus, type GapStatus } from '../../state/store';
import { colors, fonts, radius, spacing } from '../../theme/tokens';

/** "Returning" / "On a break" badge. Reads gapStatus from the store unless `status` is passed. */
export function ModeBadge({ status, style }: { status?: GapStatus | null; style?: StyleProp<ViewStyle> }) {
  const stored = useGapStatus();
  const s = status === undefined ? stored : status;
  if (!s) return null;
  const returning = s === 'returning';
  const tint = returning ? colors.gold : colors.rose;
  return (
    <View style={[styles.badge, { borderColor: tint }, style]}>
      <View style={[styles.dot, { backgroundColor: tint }]} />
      <Text style={[styles.label, { color: tint }]}>{returning ? 'Returning' : 'On a break'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    borderWidth: 1,
    backgroundColor: 'rgba(20, 11, 28, 0.4)',
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  label: { fontFamily: fonts.bodyMedium, fontSize: 12, letterSpacing: 0.3 },
});
