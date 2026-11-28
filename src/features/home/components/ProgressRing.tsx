import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, LinearGradient, RadialGradient, Stop } from 'react-native-svg';

import { colors, fonts } from '@/theme';

const SIZE = 210;
const STROKE = 16;
const R = (SIZE - STROKE) / 2 - 6;
const C = 2 * Math.PI * R;

function useAnimatedProgress(target: number) {
  const [p, setP] = useState(0);
  useEffect(() => {
    const start = Date.now();
    let frame: number;
    const tick = () => {
      const t = Math.min(1, (Date.now() - start) / 1300);
      setP(target * (1 - Math.pow(1 - t, 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return p;
}

interface Props {
  /** 0..1 */
  progress: number;
  big: string;
  small: string;
  caption?: string;
  tone?: 'gold' | 'rose';
}

/** A tilted, gently swaying ring with a soft floor shadow: "3D-feeling" progress. */
export function ProgressRing({ progress, big, small, caption, tone = 'gold' }: Props) {
  const p = useAnimatedProgress(Math.max(0, Math.min(1, progress)));
  const sway = useSharedValue(0);
  useEffect(() => {
    sway.value = withRepeat(withTiming(1, { duration: 5200, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [sway]);
  const tilt = useAnimatedStyle(() => ({
    transform: [
      { perspective: 700 },
      { rotateX: '28deg' },
      { rotateY: `${-7 + sway.value * 14}deg` },
    ],
  }));
  const float = useAnimatedStyle(() => ({ transform: [{ translateY: -3 + sway.value * 6 }] }));

  const [c0, c1] = tone === 'gold' ? [colors.goldLight, colors.rose] : [colors.rose, colors.gold];

  return (
    <View style={styles.wrap} accessibilityRole="progressbar" accessibilityLabel={`${big} ${small}`} accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}>
      {/* floor shadow */}
      <Svg width={SIZE} height={40} style={styles.floor}>
        <Defs>
          <RadialGradient id="ring-floor" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={colors.gold} stopOpacity={0.35} />
            <Stop offset="1" stopColor={colors.gold} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={SIZE / 2} cy={20} rx={SIZE / 2.3} ry={14} fill="url(#ring-floor)" />
      </Svg>

      <Animated.View style={[styles.ringLayer, float]}>
        <Animated.View style={tilt}>
          <Svg width={SIZE} height={SIZE}>
            <Defs>
              <LinearGradient id="ring-grad" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={c0} />
                <Stop offset="1" stopColor={c1} />
              </LinearGradient>
            </Defs>
            {/* depth: a darker copy offset below gives the ring thickness */}
            <Circle cx={SIZE / 2} cy={SIZE / 2 + 7} r={R} stroke="rgba(10,5,14,0.6)" strokeWidth={STROKE} fill="none" />
            <Circle cx={SIZE / 2} cy={SIZE / 2 + 3.5} r={R} stroke="rgba(201,162,116,0.35)" strokeWidth={STROKE} fill="none" />
            {/* track */}
            <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke="rgba(246,238,247,0.10)" strokeWidth={STROKE} fill="none" />
            {/* progress */}
            <Circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={R}
              stroke="url(#ring-grad)"
              strokeWidth={STROKE}
              strokeLinecap="round"
              fill="none"
              strokeDasharray={`${C} ${C}`}
              strokeDashoffset={C * (1 - p)}
              transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
            />
            {/* specular highlight */}
            <Circle cx={SIZE / 2} cy={SIZE / 2} r={R - STROKE / 2 + 1} stroke="rgba(255,255,255,0.12)" strokeWidth={1} fill="none" />
          </Svg>
        </Animated.View>
      </Animated.View>

      <View pointerEvents="none" style={styles.center}>
        <Text style={styles.big}>{big}</Text>
        <Text style={styles.small}>{small}</Text>
      </View>
      {caption ? <Text style={styles.caption}>{caption}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', height: SIZE + 44 },
  ringLayer: { position: 'absolute', top: 0 },
  floor: { position: 'absolute', top: SIZE - 18 },
  center: { position: 'absolute', top: 0, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  big: { fontFamily: fonts.serif, fontSize: 46, lineHeight: 50, color: colors.text },
  small: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  caption: { position: 'absolute', bottom: 0, fontFamily: fonts.body, fontSize: 13, color: colors.muted, textAlign: 'center' },
});
