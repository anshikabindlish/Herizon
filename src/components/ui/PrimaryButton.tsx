import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { colors, fonts, radius, spacing } from '../../theme/tokens';

interface Props {
  label: string;
  onPress?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

const SHEEN_WIDTH = 60;

/** Champagne pill button with a slow sweeping sheen. */
export function PrimaryButton({ label, onPress, disabled, style }: Props) {
  const [width, setWidth] = useState(0);
  const x = useSharedValue(0);

  useEffect(() => {
    if (!width) return;
    x.value = -SHEEN_WIDTH;
    x.value = withRepeat(
      withDelay(1800, withTiming(width + SHEEN_WIDTH, { duration: 1400, easing: Easing.inOut(Easing.quad) })),
      -1,
      false,
    );
  }, [width, x]);

  const sheenStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { skewX: '-20deg' }],
  }));

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={({ pressed }) => [styles.wrap, pressed && { transform: [{ scale: 0.98 }] }, disabled && { opacity: 0.5 }, style]}
    >
      <LinearGradient
        colors={[colors.goldLight, colors.gold, colors.goldDeep]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Animated.View pointerEvents="none" style={[styles.sheen, sheenStyle]}>
        <LinearGradient
          colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.55)', 'rgba(255,255,255,0)']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      <View style={styles.content}>
        <Text style={styles.label}>{label}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: radius.pill,
    overflow: 'hidden',
    minHeight: 54,
    justifyContent: 'center',
    shadowColor: colors.gold,
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
  },
  sheen: { position: 'absolute', top: 0, bottom: 0, left: 0, width: SHEEN_WIDTH },
  content: { paddingHorizontal: spacing.xl, paddingVertical: spacing.md, alignItems: 'center' },
  label: { fontFamily: fonts.bodySemiBold, fontSize: 16, color: colors.onGold, letterSpacing: 0.2, textAlign: 'center' },
});
