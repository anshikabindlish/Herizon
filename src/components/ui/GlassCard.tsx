import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { colors, radius, spacing } from '../../theme/tokens';

interface Props {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Blur strength (iOS/web). Android falls back to a translucent fill. */
  intensity?: number;
  padded?: boolean;
  strong?: boolean;
}

/**
 * Frosted dusk glass: translucent violet fill, thin warm border, a faint top sheen.
 * Real blur on iOS only. On web, backdrop-filter over our constantly animating background makes
 * Chrome flicker, and Android has no cheap blur, so both use a denser translucent fill instead.
 */
export function GlassCard({ children, style, intensity = 30, padded = true, strong = false }: Props) {
  return (
    <View style={[styles.card, style]}>
      {Platform.OS === 'ios' && <BlurView intensity={intensity} tint="dark" style={StyleSheet.absoluteFill} />}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: strong ? colors.glassFillStrong : colors.glassFill }]} />
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(255, 236, 220, 0.07)', 'rgba(255, 236, 220, 0)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 0.5 }}
        style={StyleSheet.absoluteFill}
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
    backgroundColor: Platform.OS === 'ios' ? 'transparent' : Platform.OS === 'web' ? 'rgba(30, 23, 54, 0.6)' : 'rgba(30, 23, 54, 0.86)',
  },
  padded: { padding: spacing.lg },
});
