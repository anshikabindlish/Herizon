import { useEffect, useId } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { colors } from '../../theme/tokens';

interface GlowProps {
  color: string;
  size: number;
  top: number;
  left: number;
  dx: number;
  dy: number;
  duration: number;
  opacity?: number;
}

function Glow({ color, size, top, left, dx, dy, duration, opacity = 0.55 }: GlowProps) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [duration, t]);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: t.value * dx },
      { translateY: t.value * dy },
      { scale: 1 + t.value * 0.12 },
    ],
  }));

  // Unique per instance: on web, duplicate SVG ids across mounted screens break the gradient.
  const id = `glow${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', top, left, width: size, height: size, opacity }, style]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={0.9} />
            <Stop offset="0.45" stopColor={color} stopOpacity={0.35} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={size} height={size} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

/** Deep aubergine background with slow drifting plum / indigo / rose glows. Place first inside a screen. */
export function AmbientBackground() {
  const { width, height } = useWindowDimensions();
  const s = Math.max(width, 390);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.bg]}>
      <Glow color={colors.plum} size={s * 1.2} top={-s * 0.45} left={-s * 0.4} dx={40} dy={30} duration={14000} />
      <Glow color={colors.indigo} size={s * 1.1} top={height * 0.35} left={s * 0.25} dx={-50} dy={-40} duration={18000} />
      <Glow color={colors.roseGlow} size={s * 0.9} top={height * 0.7} left={-s * 0.3} dx={30} dy={-50} duration={16000} opacity={0.35} />
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { backgroundColor: colors.bg, overflow: 'hidden' },
});
