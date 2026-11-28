/**
 * Gold wireframe "horizon sphere" with a glowing rose-pearl core (recipe 4).
 * Latitudes don't change as it turns, so they're static. Only the 12 half-meridians animate:
 * each is a pole-to-pole arc with rx = R·sin(λ + spin), bright when it faces us (cos > 0).
 */
import Animated, { useAnimatedProps, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, Path, RadialGradient, Stop } from 'react-native-svg';
import { StyleSheet, View } from 'react-native';

import { colors } from '@/theme';

import { wave } from './motion';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const SPIN_S = 24;
const LATITUDES = [-52, -26, 0, 26, 52].map((d) => (d * Math.PI) / 180);
const HALF_MERIDIANS = Array.from({ length: 12 }, (_, k) => (k * Math.PI) / 6);
const TILT = 0.28; // ry / rx of latitude rings: we look at it from slightly above
const FRONT = 0.78;
const BACK = 0.2;

function Meridian({ lambda, c, R, clock }: { lambda: number; c: number; R: number; clock: SharedValue<number> }) {
  const props = useAnimatedProps(() => {
    const a = lambda + (clock.value / SPIN_S) * Math.PI * 2;
    const sin = Math.sin(a);
    const rx = Math.max(0.01, Math.abs(R * sin));
    const sweep = sin > 0 ? 1 : 0; // top -> bottom through the right side when sin > 0
    return {
      d: `M ${c} ${c - R} A ${rx} ${R} 0 0 ${sweep} ${c} ${c + R}`,
      strokeOpacity: Math.cos(a) > 0 ? FRONT : BACK,
    };
  });
  return <AnimatedPath fill="none" stroke={colors.gold} strokeWidth={0.8} animatedProps={props} />;
}

interface Props {
  size: number;
  clock: SharedValue<number>;
}

export function HorizonSphere({ size, clock }: Props) {
  const c = size / 2;
  const R = size * 0.44;

  const coreStyle = useAnimatedStyle(() => {
    const p = (wave(clock.value, 4) + 1) / 2;
    return { opacity: 0.7 + 0.3 * p, transform: [{ scale: 1 + 0.06 * p }] };
  });

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="sphereHalo" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={colors.roseGlow} stopOpacity={0.35} />
            <Stop offset="1" stopColor={colors.roseGlow} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={c} cy={c} r={R * 1.1} fill="url(#sphereHalo)" />

        {/* Back halves of the latitude rings (upper arcs), then the silhouette. */}
        {LATITUDES.map((phi) => {
          const rx = R * Math.cos(phi);
          const ry = rx * TILT;
          const cy = c - R * Math.sin(phi);
          return (
            <Path
              key={`lb${phi}`}
              d={`M ${c - rx} ${cy} A ${rx} ${ry} 0 0 1 ${c + rx} ${cy}`}
              fill="none"
              stroke={colors.gold}
              strokeOpacity={BACK}
              strokeWidth={0.8}
            />
          );
        })}
        <Ellipse cx={c} cy={c} rx={R} ry={R} fill="none" stroke={colors.gold} strokeOpacity={0.55} strokeWidth={0.9} />

        {HALF_MERIDIANS.map((l) => (
          <Meridian key={l} lambda={l} c={c} R={R} clock={clock} />
        ))}

        {/* Front halves of the latitude rings (lower arcs). */}
        {LATITUDES.map((phi) => {
          const rx = R * Math.cos(phi);
          const ry = rx * TILT;
          const cy = c - R * Math.sin(phi);
          return (
            <Path
              key={`lf${phi}`}
              d={`M ${c - rx} ${cy} A ${rx} ${ry} 0 0 0 ${c + rx} ${cy}`}
              fill="none"
              stroke={colors.gold}
              strokeOpacity={FRONT}
              strokeWidth={0.8}
            />
          );
        })}
      </Svg>

      {/* Rose-pearl core: pulses on its own view so the wireframe isn't re-rendered. */}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, coreStyle]}>
        <Svg width={size} height={size}>
          <Defs>
            <RadialGradient id="coreGlow" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={colors.rose} stopOpacity={0.75} />
              <Stop offset="0.45" stopColor={colors.roseGlow} stopOpacity={0.35} />
              <Stop offset="1" stopColor={colors.roseGlow} stopOpacity={0} />
            </RadialGradient>
            <RadialGradient id="pearl" cx="42%" cy="38%" r="62%">
              <Stop offset="0" stopColor="#FFE9F1" />
              <Stop offset="0.55" stopColor={colors.rose} />
              <Stop offset="1" stopColor={colors.roseGlow} />
            </RadialGradient>
          </Defs>
          <Circle cx={c} cy={c} r={R * 0.5} fill="url(#coreGlow)" />
          <Circle cx={c} cy={c} r={R * 0.17} fill="url(#pearl)" />
          <Circle cx={c - R * 0.06} cy={c - R * 0.07} r={R * 0.04} fill="#FFFFFF" opacity={0.85} />
        </Svg>
      </Animated.View>
    </View>
  );
}
