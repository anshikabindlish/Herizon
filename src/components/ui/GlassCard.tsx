import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, spacing } from '../../theme/tokens';

interface Props {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Blur strength (iOS/web). Android falls back to a translucent fill. */
  intensity?: number;
  padded?: boolean;
  strong?: boolean;
}

/** Frosted glass card: translucent fill, thin light border, radius 20. */
export function GlassCard({ children, style, intensity = 30, padded = true, strong = false }: Props) {
  return (
    <View style={[styles.card, style]}>
      {Platform.OS !== 'android' && (
        <BlurView intensity={intensity} tint="dark" style={StyleSheet.absoluteFill} />
      )}
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: strong ? colors.glassFillStrong : colors.glassFill }]}
      />
      <View style={padded ? styles.padded : undefined}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.glassBorder,
    overflow: 'hidden',
    backgroundColor: Platform.OS === 'android' ? 'rgba(40, 24, 52, 0.72)' : 'transparent',
  },
  padded: { padding: spacing.lg },
});
