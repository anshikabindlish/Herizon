/**
 * Welcome scene: stars, a glowing lotus, horizon line + glint, AR floor grid, rising motes and
 * three frosted chips at different depths. Tilts with the pointer (web) or a drag (phone).
 *
 * Budget (Expo Go, 60fps): everything reads one clock + one tilt on the UI thread.
 * Animated nodes: 10 lotus petals, 6 grid lines, 3 star layers, 8 motes, 3 chips, glint, sphere,
 * core, 4 parallax layers + the scene: ~40.
 */
import { LinearGradient } from 'expo-linear-gradient';
import { useState, type ReactNode } from 'react';
import { Platform, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';

const IS_WEB = Platform.OS === 'web';
import Animated, { useAnimatedProps, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, Line, LinearGradient as SvgLinearGradient, RadialGradient, Stop } from 'react-native-svg';

import { GlassCard } from '@/components/ui';
import { colors, fonts, radius, spacing, type } from '@/theme';

import { LotusBloom } from './LotusBloom';
import { cycle, wave, type Tilt } from './motion';

const AnimatedLine = Animated.createAnimatedComponent(Line);

const HORIZON = 0.74; // horizon line, as a fraction of scene height
const SHIFT_X = 14; // parallax travel at depth 1 (recipe 2)
const SHIFT_Y = 10;

/** Small seeded RNG so stars and motes sit in the same places on every render. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const rand = seeded(27);
const STARS = Array.from({ length: 18 }, (_, i) => ({
  layer: i % 3,
  x: rand(),
  y: rand() * 0.6,
  r: 0.8 + rand() * 0.8,
}));
const MOTES = Array.from({ length: 8 }, (_, i) => ({
  x: 0.12 + rand() * 0.76,
  size: 2 + rand(),
  period: [6, 8, 10, 12][i % 4],
  offset: rand(),
  color: i % 2 ? colors.rose : colors.gold,
}));
const STAR_PERIODS = [3, 4, 5];

const CHIPS = [
  { label: 'Your skills, recognised', depth: 0.3, scale: 0.9, opacity: 0.75, bob: 5, pos: { top: 0.02, left: 0.02 } },
  { label: 'Stories from women like you', depth: 1, scale: 1.05, opacity: 1, bob: 6, pos: { top: 0.15, right: 0.0 } },
  { label: 'Offers on your terms', depth: 0.6, scale: 0.97, opacity: 0.88, bob: 4, pos: { top: 0.28, left: 0.04 } },
] as const;

interface LayerProps {
  tilt: Tilt;
  depth: number;
  style?: object;
  children: ReactNode;
  pointerEvents?: 'none' | 'box-none';
}

/** Moves its children by `depth` (0 far, 1 near) as the scene tilts. */
function Parallax({ tilt, depth, style, children, pointerEvents = 'none' }: LayerProps) {
  const a = useAnimatedStyle(() => ({
    transform: [{ translateX: tilt.x.value * depth * SHIFT_X }, { translateY: tilt.y.value * depth * SHIFT_Y }],
  }));
  return (
    <Animated.View pointerEvents={pointerEvents} style={[StyleSheet.absoluteFill, style, a]}>
      {children}
    </Animated.View>
  );
}

function StarLayer({ layer, w, h, clock }: { layer: number; w: number; h: number; clock: SharedValue<number> }) {
  const period = STAR_PERIODS[layer];
  const a = useAnimatedStyle(() => ({ opacity: 0.55 + 0.35 * wave(clock.value, period, layer / 3) }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, a]}>
      <Svg width={w} height={h}>
        {STARS.filter((s) => s.layer === layer).map((s, i) => (
          <Circle key={i} cx={s.x * w} cy={s.y * h} r={s.r} fill={colors.text} />
        ))}
      </Svg>
    </Animated.View>
  );
}

const GRID_ROWS = 6;
const GRID_PERIOD = 8;

function GridRow({ i, w, h, clock }: { i: number; w: number; h: number; clock: SharedValue<number> }) {
  const props = useAnimatedProps(() => {
    // Lines drift toward the viewer and wrap; spacing grows toward the bottom (y ∝ k²).
    const k = (i + cycle(clock.value, GRID_PERIOD)) / GRID_ROWS;
    const y = h * k * k;
    return { y1: y, y2: y, strokeOpacity: Math.min(1, k * 4) };
  });
  return <AnimatedLine x1={0} x2={w} stroke="url(#gridFade)" strokeWidth={0.8} animatedProps={props} />;
}

function FloorGrid({ w, h, clock }: { w: number; h: number; clock: SharedValue<number> }) {
  const vx = w / 2;
  const vy = -h * 0.6; // vanishing point above the horizon; the SVG clips it
  return (
    <Svg width={w} height={h}>
      <Defs>
        <SvgLinearGradient id="gridFade" x1="0" y1="0" x2="0" y2={h} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={colors.gold} stopOpacity={0.4} />
          <Stop offset="1" stopColor={colors.gold} stopOpacity={0} />
        </SvgLinearGradient>
      </Defs>
      {Array.from({ length: 9 }, (_, i) => {
        const spread = (i - 4) * w * 0.42;
        return <Line key={`v${i}`} x1={vx} y1={vy} x2={vx + spread} y2={h} stroke="url(#gridFade)" strokeWidth={0.8} />;
      })}
      {Array.from({ length: GRID_ROWS }, (_, i) => (
        <GridRow key={`h${i}`} i={i} w={w} h={h} clock={clock} />
      ))}
    </Svg>
  );
}

const GLINT_W = 60;
const GLINT_PERIOD = 5; // 2.2 s sweep, then a rest
const GLINT_SWEEP = 2.2;

function HorizonLine({ w, y, clock }: { w: number; y: number; clock: SharedValue<number> }) {
  const glint = useAnimatedStyle(() => {
    const s = cycle(clock.value, GLINT_PERIOD) * GLINT_PERIOD;
    const p = Math.min(1, s / GLINT_SWEEP);
    return { opacity: s < GLINT_SWEEP ? 1 : 0, transform: [{ translateX: -GLINT_W + (w + GLINT_W) * p }] };
  });
  return (
    <View pointerEvents="none" style={[styles.horizon, { top: y - 12, width: w }]}>
      {/* Soft 24 px glow band: a radial ellipse fades both along and across the line. */}
      <Svg width={w} height={24} style={styles.glowBand}>
        <Defs>
          <RadialGradient id="horizonGlow" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={colors.gold} stopOpacity={0.3} />
            <Stop offset="1" stopColor={colors.gold} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={w / 2} cy={12} rx={w / 2} ry={12} fill="url(#horizonGlow)" />
      </Svg>
      <LinearGradient
        colors={['rgba(232,201,160,0)', colors.gold, 'rgba(232,201,160,0)']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.line}
      />
      <Animated.View style={[styles.glint, glint]}>
        <LinearGradient
          colors={['rgba(255,255,255,0)', colors.goldLight, '#FFFFFF', 'rgba(255,255,255,0)']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}

function Mote({ m, w, floorY, rise, clock }: { m: (typeof MOTES)[number]; w: number; floorY: number; rise: number; clock: SharedValue<number> }) {
  const a = useAnimatedStyle(() => {
    const p = cycle(clock.value, m.period, m.offset);
    return {
      opacity: Math.sin(Math.PI * p) * 0.9,
      transform: [{ translateX: Math.sin(p * Math.PI * 3) * 8 }, { translateY: -p * rise }],
    };
  });
  return (
    <Animated.View
      style={[
        styles.mote,
        {
          left: m.x * w,
          top: floorY,
          width: m.size,
          height: m.size,
          borderRadius: m.size,
          backgroundColor: m.color,
          boxShadow: `0 0 6px 2px ${m.color}`,
        },
        a,
      ]}
    />
  );
}

function DepthChip({ chip, w, h, tilt, clock }: { chip: (typeof CHIPS)[number]; w: number; h: number; tilt: Tilt; clock: SharedValue<number> }) {
  const a = useAnimatedStyle(() => ({
    transform: [
      { translateX: tilt.x.value * chip.depth * SHIFT_X * 1.6 },
      { translateY: tilt.y.value * chip.depth * SHIFT_Y * 1.6 + 4 * wave(clock.value, chip.bob, chip.depth) },
      { scale: chip.scale },
    ],
  }));
  const pos = chip.pos as { top: number; left?: number; right?: number };
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.chip,
        { top: pos.top * h, opacity: chip.opacity },
        pos.left != null ? { left: pos.left * w } : { right: (pos.right ?? 0) * w },
        a,
      ]}
    >
      <GlassCard padded={false} intensity={20 + chip.depth * 20} strong={chip.depth > 0.9} style={styles.chipCard}>
        <View style={styles.chipInner}>
          <View style={[styles.chipDot, { backgroundColor: chip.depth > 0.9 ? colors.rose : colors.gold }]} />
          <Text style={styles.chipLabel}>{chip.label}</Text>
        </View>
      </GlassCard>
    </Animated.View>
  );
}

interface Props {
  clock: SharedValue<number>;
  tilt: Tilt;
}

export function WelcomeScene({ clock, tilt }: Props) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width !== size.w || height !== size.h) setSize({ w: width, h: height });
  };

  // Web: a gentle 2D drift instead of a 3D tilt. A 3D-tilted scene full of layers made Chrome
  // drop GPU tiles (the page flashed blank) on large screens. Phones keep the 3D tilt.
  const sceneStyle = useAnimatedStyle(() =>
    IS_WEB
      ? { transform: [{ translateX: tilt.x.value * 6 }, { translateY: tilt.y.value * 4 }] }
      : { transform: [{ perspective: 900 }, { rotateX: `${-tilt.y.value * 8}deg` }, { rotateY: `${tilt.x.value * 10}deg` }] },
  );

  const { w, h } = size;
  const horizonY = h * HORIZON;
  const sphere = Math.max(150, Math.min(300, w * 0.78, h * 0.6));
  const sphereTop = horizonY - sphere * 0.8 - 2; // the lotus's base sits on the horizon line

  const sway = useAnimatedStyle(() => ({
    transform: [{ translateY: 4 * wave(clock.value, 8) }, { rotateZ: `${2 * wave(clock.value, 8, 0.25)}deg` }],
  }));

  return (
    <View
      style={styles.root}
      onLayout={onLayout}
      accessible
      accessibilityRole="image"
      accessibilityLabel="A glowing lotus on the horizon. Your skills, recognised. Stories from women like you. Offers on your terms."
      {...tilt.handlers}
    >
      {w > 0 && (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, sceneStyle]}>
          <Parallax tilt={tilt} depth={0.1}>
            {[0, 1, 2].map((l) => (
              <StarLayer key={l} layer={l} w={w} h={h} clock={clock} />
            ))}
          </Parallax>

          <Parallax tilt={tilt} depth={0.2} style={{ top: horizonY }}>
            <FloorGrid w={w} h={h - horizonY} clock={clock} />
          </Parallax>

          <HorizonLine w={w} y={horizonY} clock={clock} />

          <Parallax tilt={tilt} depth={0.5}>
            <Animated.View style={[{ position: 'absolute', top: sphereTop, left: (w - sphere) / 2 }, sway]}>
              <LotusBloom size={sphere} clock={clock} />
            </Animated.View>
          </Parallax>

          <Parallax tilt={tilt} depth={0.7}>
            {MOTES.map((m, i) => (
              <Mote key={i} m={m} w={w} floorY={horizonY + 10} rise={h * 0.6} clock={clock} />
            ))}
          </Parallax>

          {CHIPS.map((c) => (
            <DepthChip key={c.label} chip={c} w={w} h={h} tilt={tilt} clock={clock} />
          ))}
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, minHeight: 300, marginHorizontal: -spacing.xl, overflow: 'hidden' },
  horizon: { position: 'absolute', left: 0, height: 24, justifyContent: 'center', overflow: 'hidden' },
  glowBand: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 },
  line: { height: 1.5, width: '100%' },
  glint: { position: 'absolute', top: 10.5, left: 0, width: GLINT_W, height: 3, borderRadius: 2 },
  mote: { position: 'absolute' },
  chip: { position: 'absolute', marginHorizontal: spacing.lg },
  chipCard: { borderRadius: radius.pill },
  chipInner: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm + 2 },
  chipDot: { width: 7, height: 7, borderRadius: 4 },
  chipLabel: { fontFamily: fonts.script, fontSize: 21, lineHeight: 26, color: colors.text },
});
