/**
 * "Your experience / never expired." with the gold italic line shimmering (recipe 5a):
 * an identical copy sits on top with only the accent visible, in goldLight, fading 0 -> 0.6 -> 0.
 */
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { SerifHeadline } from '@/components/ui';
import { colors, fonts } from '@/theme';

import { wave } from './motion';

const SIZE = 44;
const LINE_1 = 'Your experience\n';
const ACCENT = 'never expired.';
const SHIMMER_S = 4; // ~3.5 s in the notes; 4 divides the scene clock

export function ShimmerHeadline({ clock }: { clock: SharedValue<number> }) {
  const shimmer = useAnimatedStyle(() => ({ opacity: 0.3 * (1 + wave(clock.value, SHIMMER_S, -0.25)) }));
  return (
    <View>
      <SerifHeadline text={LINE_1 + ACCENT} accent={ACCENT} size={SIZE} align="center" />
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, shimmer]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Text style={styles.base}>
          <Text style={styles.hidden}>{LINE_1}</Text>
          <Text style={styles.accent}>{ACCENT}</Text>
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Must match SerifHeadline's metrics so the copy lines up exactly.
  base: { fontFamily: fonts.serif, fontSize: SIZE, lineHeight: SIZE * 1.12, letterSpacing: -0.3, textAlign: 'center' },
  hidden: { color: 'transparent' },
  accent: {
    fontFamily: fonts.serifItalic,
    color: colors.goldLight,
    textShadowColor: 'rgba(247, 230, 207, 0.6)',
    textShadowRadius: 12,
  },
});
