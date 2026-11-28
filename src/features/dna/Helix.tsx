/**
 * Spinning 3D double helix of skill beads (react-native-svg + reanimated).
 * 3D is faked: each bead is projected with s = F / (F - z), which drives its x, radius and opacity.
 *
 * Depth order: SVG has no z-index, and in a double helix the only beads that overlap are the two
 * of the same rung. So each rung has a "back" slot and a "front" slot, and each slot shows whichever
 * strand is currently nearer/further (switching colour). 8 rungs x (2 halos + 2 cores + 1 rung) + 1
 * pulse ring = 41 animated nodes, all driven by one derived angle on the UI thread.
 *
 * Strand A = career skills (gold, solid pearl). Strand B = break skills (rose pearl with a light
 * ring), so the two differ by shape as well as colour. The legend and cards label them in text.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedProps,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Line } from 'react-native-svg';

import { colors } from '@/theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedLine = Animated.createAnimatedComponent(Line);

export type DnaFilter = 'all' | 'career' | 'break';

const HEIGHT = 300;
const ROWS = 8;
const PAD_Y = 26;
const GAP = (HEIGHT - PAD_Y * 2) / (ROWS - 1);
const TWIST = 0.78; // radians per rung
const FOCAL = 320;
const BEAD_R = 7.5;
const SPIN_MS = 16000;
const STAGGER_MS = 80; // per rung, i.e. ~40 ms per bead
const FADE_MS = 300;
const ENTRY_MS = (ROWS - 1) * STAGGER_MS + FADE_MS;
const DIM = 0.15;
/** Rung where the newest break skill lands, so a fresh bead is always visible. */
const NEW_ROW = 3;

const GOLD = colors.gold;
const ROSE = colors.rose;
const RING = colors.text;
const RUNG = 'rgba(246, 238, 247, 0.38)';

interface Shared {
  angle: SharedValue<number>;
  careerOp: SharedValue<number>;
  breakOp: SharedValue<number>;
  entry: SharedValue<number>;
  grow: SharedValue<number>;
  cx: number;
  R: number;
  hasA: boolean;
  hasB: boolean;
}

/** Position, scale and depth of the bead in rung i's front or back slot, and which strand it is. */
function project(i: number, front: boolean, angle: number, cx: number, R: number) {
  'worklet';
  const a = i * TWIST + angle;
  const zA = R * Math.sin(a);
  const isA = front === zA >= 0;
  const z = front ? Math.abs(zA) : -Math.abs(zA);
  const s = FOCAL / (FOCAL - z);
  const x = cx + (isA ? 1 : -1) * R * Math.cos(a) * s;
  const depth = 0.35 + (0.65 * (z + R)) / (2 * R);
  return { x, s, depth, isA };
}

function appear(i: number, entry: number) {
  'worklet';
  // Fade in bottom to top.
  const t = (entry * ENTRY_MS - (ROWS - 1 - i) * STAGGER_MS) / FADE_MS;
  return Math.min(1, Math.max(0, t));
}

function bead(i: number, front: boolean, sh: Shared, newB: boolean) {
  'worklet';
  const p = project(i, front, sh.angle.value, sh.cx, sh.R);
  const mult = p.isA ? (sh.hasA ? sh.careerOp.value : 0) : sh.hasB ? sh.breakOp.value : 0;
  const g = !p.isA && newB ? sh.grow.value : 1;
  return {
    x: p.x,
    s: p.s,
    isA: p.isA,
    r: Math.max(0, BEAD_R * p.s * g),
    opacity: p.depth * mult * appear(i, sh.entry.value) * Math.min(1, Math.max(0, g)),
  };
}

function Halo({ i, front, sh, newB }: { i: number; front: boolean; sh: Shared; newB: boolean }) {
  const y = PAD_Y + i * GAP;
  const props = useAnimatedProps(() => {
    const b = bead(i, front, sh, newB);
    return { cx: b.x, r: b.r * 2.3, fill: b.isA ? GOLD : ROSE, opacity: b.opacity * 0.2 };
  });
  return <AnimatedCircle cy={y} animatedProps={props} />;
}

function Rung({ i, sh, newBRow }: { i: number; sh: Shared; newBRow: boolean }) {
  const y = PAD_Y + i * GAP;
  const core = (front: boolean) => () => {
    'worklet';
    const b = bead(i, front, sh, newBRow);
    return {
      cx: b.x,
      r: b.r,
      fill: b.isA ? GOLD : ROSE,
      stroke: b.isA ? GOLD : RING,
      strokeWidth: b.isA ? 0 : 1.4 * b.s,
      opacity: b.opacity,
    };
  };
  const backProps = useAnimatedProps(core(false));
  const frontProps = useAnimatedProps(core(true));
  const lineProps = useAnimatedProps(() => {
    const back = bead(i, false, sh, newBRow);
    const fr = bead(i, true, sh, newBRow);
    return { x1: back.x, x2: fr.x, opacity: Math.min(back.opacity, fr.opacity) * 0.9 };
  });
  return (
    <>
      <AnimatedCircle cy={y} animatedProps={backProps} />
      <AnimatedLine y1={y} y2={y} stroke={RUNG} strokeWidth={1} animatedProps={lineProps} />
      <AnimatedCircle cy={y} animatedProps={frontProps} />
    </>
  );
}

function PulseRing({ row, sh, pulse }: { row: number; sh: Shared; pulse: SharedValue<number> }) {
  const props = useAnimatedProps(() => {
    if (row < 0) return { cx: 0, cy: 0, r: 0, opacity: 0 };
    let p = project(row, true, sh.angle.value, sh.cx, sh.R);
    if (p.isA) p = project(row, false, sh.angle.value, sh.cx, sh.R);
    const t = pulse.value;
    return { cx: p.x, cy: PAD_Y + row * GAP, r: (7 + 15 * t) * p.s, opacity: t > 0 && t < 1 ? 0.6 * (1 - t) : 0 };
  });
  return <AnimatedCircle fill="none" stroke={ROSE} strokeWidth={1.5} animatedProps={props} />;
}

interface Props {
  careerCount: number;
  breakCount: number;
  filter: DnaFilter;
  /** Index (in the break-skill list) of a skill that just joined. Change `newToken` to replay. */
  newBreakIndex: number | null;
  newToken: number;
  accessibilityLabel: string;
}

export function Helix({ careerCount, breakCount, filter, newBreakIndex, newToken, accessibilityLabel }: Props) {
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(342);

  const spin = useSharedValue(0.6);
  const drag = useSharedValue(0);
  const sway = useSharedValue(0);
  const entry = useSharedValue(0);
  const careerOp = useSharedValue(1);
  const breakOp = useSharedValue(1);
  const grow = useSharedValue(1);
  const pulse = useSharedValue(0);
  const angle = useDerivedValue(() => spin.value + drag.value);

  // Entry, then the slow spin and ambient sway. Reduced motion: static helix.
  useEffect(() => {
    if (reduced) {
      entry.value = withTiming(1, { duration: FADE_MS });
      return;
    }
    entry.value = withTiming(1, { duration: ENTRY_MS, easing: Easing.out(Easing.quad) });
    spin.value = withDelay(
      ENTRY_MS,
      withRepeat(withTiming(0.6 + Math.PI * 2, { duration: SPIN_MS, easing: Easing.linear }), -1, false),
    );
    sway.value = withRepeat(withTiming(1, { duration: 8000, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => {
      cancelAnimation(spin);
      cancelAnimation(sway);
    };
  }, [reduced, entry, spin, sway]);

  useEffect(() => {
    const t = { duration: 300 };
    careerOp.value = withTiming(filter === 'break' ? DIM : 1, t);
    breakOp.value = withTiming(filter === 'career' ? DIM : 1, t);
  }, [filter, careerOp, breakOp]);

  useEffect(() => {
    if (!newToken) return;
    grow.value = 0;
    pulse.value = 0;
    grow.value = reduced ? withTiming(1, { duration: 300 }) : withSpring(1, { damping: 11, stiffness: 140 });
    if (!reduced) pulse.value = withDelay(120, withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) }));
  }, [newToken, reduced, grow, pulse]);

  // Which break skill sits on each rung. Arranged so the newest skill lands on NEW_ROW.
  const bIndex = (i: number) => (breakCount ? (((breakCount - 1 + i - NEW_ROW) % breakCount) + breakCount) % breakCount : -1);
  const rows = Array.from({ length: ROWS }, (_, i) => i);
  const newRows = rows.map((i) => newBreakIndex != null && bIndex(i) === newBreakIndex);
  const pulseRow = newRows.indexOf(true);

  const sh: Shared = {
    angle,
    careerOp,
    breakOp,
    entry,
    grow,
    cx: width / 2,
    R: Math.min(80, width * 0.24),
    hasA: careerCount > 0,
    hasB: breakCount > 0,
  };

  // Horizontal drag adds to the spin; vertical drags stay with the ScrollView.
  const dragStart = useRef(0);
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
        onPanResponderGrant: () => {
          dragStart.current = drag.value;
        },
        onPanResponderMove: (_, g) => {
          drag.value = dragStart.current + g.dx * 0.012;
        },
        onPanResponderTerminationRequest: () => true,
      }),
    [drag],
  );

  const swayStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (sway.value * 2 - 1) * 4 }, { rotateZ: `${(sway.value * 2 - 1) * 3}deg` }],
  }));

  return (
    <View
      style={styles.wrap}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      {...pan.panHandlers}
    >
      <Animated.View style={swayStyle}>
        <Svg width={width} height={HEIGHT}>
          {rows.map((i) => (
            <Halo key={`hb${i}`} i={i} front={false} sh={sh} newB={newRows[i]} />
          ))}
          {rows.map((i) => (
            <Halo key={`hf${i}`} i={i} front sh={sh} newB={newRows[i]} />
          ))}
          {rows.map((i) => (
            <Rung key={`r${i}`} i={i} sh={sh} newBRow={newRows[i]} />
          ))}
          <PulseRing row={pulseRow} sh={sh} pulse={pulse} />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: HEIGHT, width: '100%' },
});
