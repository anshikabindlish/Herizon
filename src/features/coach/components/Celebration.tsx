/** Owner: Ishika. A small, calm celebration when today's goal is done: a soft glow that rises and breathes. */
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { colors, fonts, spacing, type } from '@/theme';

const SPARKS = [
  { x: -70, y: -26, d: 0 },
  { x: 64, y: -34, d: 120 },
  { x: -40, y: 30, d: 240 },
  { x: 78, y: 22, d: 360 },
  { x: 4, y: -46, d: 480 },
];

function Spark({ x, y, d }: { x: number; y: number; d: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(d, withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [d, t]);
  const style = useAnimatedStyle(() => ({
    opacity: 0.25 + t.value * 0.6,
    transform: [{ translateX: x }, { translateY: y - t.value * 8 }, { scale: 0.7 + t.value * 0.5 }],
  }));
  return <Animated.View style={[styles.spark, style]} />;
}

export function Celebration({ onBreak }: { onBreak: boolean }) {
  const enter = useSharedValue(0);
  const glow = useSharedValue(0);
  useEffect(() => {
    enter.value = withSpring(1, { damping: 14, stiffness: 120 });
    glow.value = withSequence(withTiming(1, { duration: 700 }), withRepeat(withTiming(0.4, { duration: 2200, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [enter, glow]);

  const cardStyle = useAnimatedStyle(() => ({ opacity: enter.value, transform: [{ translateY: (1 - enter.value) * 16 }, { scale: 0.96 + enter.value * 0.04 }] }));
  const glowStyle = useAnimatedStyle(() => ({ opacity: glow.value * 0.55, transform: [{ scale: 0.9 + glow.value * 0.25 }] }));

  return (
    <Animated.View style={[styles.wrap, cardStyle]} accessibilityLiveRegion="polite">
      <View style={styles.badgeArea}>
        <Animated.View style={[styles.glow, glowStyle]} />
        {SPARKS.map((s, i) => (
          <Spark key={i} {...s} />
        ))}
        <View style={styles.badge}>
          <Ionicons name="checkmark" size={26} color={colors.onGold} />
        </View>
      </View>
      <Text style={styles.title}>Today's goal is done.</Text>
      <Text style={[type.bodyMuted, { textAlign: 'center' }]}>
        {onBreak ? 'Fifteen calm minutes. That keeps you ready.' : 'One more day of steady progress. Lovely work.'}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: spacing.lg, gap: spacing.xs },
  badgeArea: { width: 180, height: 96, alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', width: 96, height: 96, borderRadius: 48, backgroundColor: colors.gold },
  badge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.goldLight,
  },
  spark: { position: 'absolute', width: 6, height: 6, borderRadius: 3, backgroundColor: colors.goldLight },
  title: { fontFamily: fonts.serifItalic, fontSize: 24, color: colors.gold },
});
