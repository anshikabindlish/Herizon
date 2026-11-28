/**
 * Glowing line-art lotus (replaces the horizon sphere on Welcome).
 * Two rows of petals drawn as gold outlines with a soft peach/rose fill; each petal "breathes"
 * (its length and width swell slightly, offset in time) so the flower feels alive.
 * A rose-pearl glows in the cup. Driven by the scene clock (seconds), like the rest of Welcome.
 */
import Animated, { useAnimatedProps, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { StyleSheet, View } from 'react-native';

import { colors } from '@/theme';

import { wave } from './motion';

const AnimatedPath = Animated.createAnimatedComponent(Path);

interface PetalSpec {
  /** degrees from straight up; negative = left */
  angle: number;
  /** length as a fraction of R */
  length: number;
  /** half-width as a fraction of R */
  width: number;
  /** breathing phase offset (0..1) */
  phase: number;
}

// Back row: wide, open petals. Front row: shorter, cupped petals drawn on top.
const BACK: PetalSpec[] = [
  { angle: -82, length: 0.66, width: 0.2, phase: 0.0 },
  { angle: -52, length: 0.8, width: 0.23, phase: 0.15 },
  { angle: -22, length: 0.94, width: 0.24, phase: 0.3 },
  { angle: 22, length: 0.94, width: 0.24, phase: 0.45 },
  { angle: 52, length: 0.8, width: 0.23, phase: 0.6 },
  { angle: 82, length: 0.66, width: 0.2, phase: 0.75 },
];
const MIDDLE: PetalSpec = { angle: 0, length: 1.0, width: 0.26, phase: 0.9 };
const FRONT: PetalSpec[] = [
  { angle: -38, length: 0.62, width: 0.22, phase: 0.2 },
  { angle: 0, length: 0.7, width: 0.24, phase: 0.5 },
  { angle: 38, length: 0.62, width: 0.22, phase: 0.8 },
];

const BREATHE_S = 6;

/** Petal outline from the base (bx, by), pointing at `angle`, as a closed pair of curves. */
function petalPath(bx: number, by: number, R: number, p: PetalSpec, swell: number) {
  'worklet';
  const a = (p.angle * Math.PI) / 180;
  const L = R * p.length * (1 + 0.04 * swell);
  const W = R * p.width * (1 + 0.06 * swell);
  // local coords: up = -y. rotate (x, y) by a.
  const rot = (x: number, y: number) => {
    'worklet';
    return [bx + x * Math.cos(a) - y * Math.sin(a), by + x * Math.sin(a) + y * Math.cos(a)];
  };
  const [tx, ty] = rot(0, -L);
  const [l1x, l1y] = rot(-W * 1.15, -L * 0.42);
  const [l2x, l2y] = rot(-W * 0.55, -L * 0.92);
  const [r1x, r1y] = rot(W * 0.55, -L * 0.92);
  const [r2x, r2y] = rot(W * 1.15, -L * 0.42);
  return `M ${bx} ${by} C ${l1x} ${l1y} ${l2x} ${l2y} ${tx} ${ty} C ${r1x} ${r1y} ${r2x} ${r2y} ${bx} ${by} Z`;
}

function Petal({ spec, bx, by, R, clock, front }: { spec: PetalSpec; bx: number; by: number; R: number; clock: SharedValue<number>; front: boolean }) {
  const props = useAnimatedProps(() => ({ d: petalPath(bx, by, R, spec, wave(clock.value, BREATHE_S, spec.phase)) }));
  return (
    <AnimatedPath
      animatedProps={props}
      fill={front ? 'url(#lotusFront)' : 'url(#lotusBack)'}
      stroke={colors.gold}
      strokeOpacity={front ? 0.95 : 0.7}
      strokeWidth={front ? 1.2 : 1}
      strokeLinejoin="round"
    />
  );
}

export function LotusBloom({ size, clock }: { size: number; clock: SharedValue<number> }) {
  const c = size / 2;
  const R = size * 0.46;
  const bx = c;
  const by = size * 0.8; // petals grow up from here

  const glow = useAnimatedStyle(() => {
    const p = (wave(clock.value, 4) + 1) / 2;
    return { opacity: 0.7 + 0.3 * p, transform: [{ scale: 1 + 0.06 * p }] };
  });

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="lotusHalo" cx="50%" cy="60%" r="50%">
            <Stop offset="0" stopColor={colors.sunGlow} stopOpacity={0.35} />
            <Stop offset="1" stopColor={colors.sunGlow} stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id="lotusBack" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.rose} stopOpacity={0.28} />
            <Stop offset="1" stopColor={colors.gold} stopOpacity={0.06} />
          </LinearGradient>
          <LinearGradient id="lotusFront" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.goldLight} stopOpacity={0.45} />
            <Stop offset="1" stopColor={colors.gold} stopOpacity={0.16} />
          </LinearGradient>
        </Defs>
        <Ellipse cx={c} cy={size * 0.62} rx={R * 1.15} ry={R * 0.95} fill="url(#lotusHalo)" />
        {/* soft reflection on the water line */}
        <Ellipse cx={bx} cy={by + 4} rx={R * 0.85} ry={R * 0.1} fill="none" stroke={colors.gold} strokeOpacity={0.35} strokeWidth={1} />

        {BACK.map((p) => (
          <Petal key={`b${p.angle}`} spec={p} bx={bx} by={by} R={R} clock={clock} front={false} />
        ))}
        <Petal spec={MIDDLE} bx={bx} by={by} R={R} clock={clock} front={false} />
        {FRONT.map((p) => (
          <Petal key={`f${p.angle}`} spec={p} bx={bx} by={by} R={R} clock={clock} front />
        ))}
      </Svg>

      {/* Rose-pearl glowing in the cup: its own view, so only the glow re-renders. */}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, glow]}>
        <Svg width={size} height={size}>
          <Defs>
            <RadialGradient id="lotusCore" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={colors.rose} stopOpacity={0.8} />
              <Stop offset="0.5" stopColor={colors.roseGlow} stopOpacity={0.3} />
              <Stop offset="1" stopColor={colors.roseGlow} stopOpacity={0} />
            </RadialGradient>
            <RadialGradient id="lotusPearl" cx="42%" cy="38%" r="62%">
              <Stop offset="0" stopColor="#FFF1E6" />
              <Stop offset="0.55" stopColor={colors.goldLight} />
              <Stop offset="1" stopColor={colors.rose} />
            </RadialGradient>
          </Defs>
          <Circle cx={bx} cy={by - R * 0.42} r={R * 0.36} fill="url(#lotusCore)" />
          <Circle cx={bx} cy={by - R * 0.42} r={R * 0.1} fill="url(#lotusPearl)" />
          <Circle cx={bx - R * 0.035} cy={by - R * 0.46} r={R * 0.025} fill="#FFFFFF" opacity={0.85} />
        </Svg>
      </Animated.View>
    </View>
  );
}
