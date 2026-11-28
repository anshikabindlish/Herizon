/**
 * Ambient background with a 3D "AR" feel:
 *  - a dusk gradient with slow drifting glows (plum, peach, rose);
 *  - light motes rising at three depths;
 *  - an AR floor: a perspective grid plane gliding towards you, with a pulsing placement reticle.
 * Every layer has its own depth and shifts with the pointer (web) or the phone's tilt (useParallax),
 * so the screen feels like a window into a space. Shared file: changes go through Anshika.
 */
import { LinearGradient as ExpoLinearGradient } from 'expo-linear-gradient';
import { useEffect, useId, useMemo } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, Line, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

import { colors } from '../../theme/tokens';
import { useParallax } from './useParallax';

function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function useLoop(duration: number, { reverse = true, delay = 0, linear = false } = {}) {
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withDelay(
      delay,
      withRepeat(withTiming(1, { duration, easing: linear ? Easing.linear : Easing.inOut(Easing.sin) }), -1, reverse),
    );
  }, [v, duration, reverse, delay, linear]);
  return v;
}

/** Shifts children with parallax; bigger depth = closer = moves more. */
function Depth({ depth, children }: { depth: number; children: React.ReactNode }) {
  const { x, y } = useParallax();
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: -x.value * depth * 1.4 }, { translateY: -y.value * depth }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      {children}
    </Animated.View>
  );
}

function Glow({ color, size, top, left, dx, dy, duration, opacity }: { color: string; size: number; top: number; left: number; dx: number; dy: number; duration: number; opacity: number }) {
  const t = useLoop(duration);
  const gid = `glow${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: t.value * dx }, { translateY: t.value * dy }, { scale: 1 + t.value * 0.1 }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', top, left, width: size, height: size, opacity }, style]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={gid} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={0.85} />
            <Stop offset="0.45" stopColor={color} stopOpacity={0.3} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={size} height={size} fill={`url(#${gid})`} />
      </Svg>
    </Animated.View>
  );
}

/** One layer of motes, drawn twice (stacked) so it can rise forever without a seam. */
function Motes({ W, H, count, seed, size, color, glow, duration, depth }: { W: number; H: number; count: number; seed: number; size: [number, number]; color: string; glow: boolean; duration: number; depth: number }) {
  const rise = useLoop(duration, { reverse: false, linear: true });
  const [lo, hi] = size;
  const pts = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: count }, () => ({ x: r() * W, y: r() * H, s: lo + r() * (hi - lo), o: 0.25 + r() * 0.65 }));
  }, [W, H, count, seed, lo, hi]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -rise.value * H }] }));
  const sheet = (key: string, offset: number) => (
    <Svg key={key} width={W} height={H} style={{ position: 'absolute', left: 0, top: offset }}>
      {glow && pts.map((p, i) => <Circle key={`g${i}`} cx={p.x} cy={p.y} r={p.s * 3.2} fill={color} opacity={p.o * 0.12} />)}
      {pts.map((p, i) => (
        <Circle key={i} cx={p.x} cy={p.y} r={p.s} fill={color} opacity={p.o} />
      ))}
    </Svg>
  );
  return (
    <Depth depth={depth}>
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: W, height: H * 2 }, style]}>
        {sheet('a', 0)}
        {sheet('b', H)}
      </Animated.View>
    </Depth>
  );
}

/** One expanding ring of the AR reticle; `phase` offsets it so two rings alternate. */
function ReticleRing({ pulse, phase, size }: { pulse: SharedValue<number>; phase: number; size: number }) {
  const style = useAnimatedStyle(() => {
    const p = (pulse.value + phase) % 1;
    return { opacity: 0.9 * (1 - p), transform: [{ scale: 0.35 + p * 1.3 }] };
  });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={size / 2 - 3} stroke={colors.goldLight} strokeWidth={3} fill="none" />
      </Svg>
    </Animated.View>
  );
}

const CELL = 46;
/** Where the reticle sits on the floor plane (0 = far edge, 1 = near edge). */
const RETICLE_AT = 0.82;

/** AR floor: a grid plane in perspective, gliding towards the viewer and tilting with the device. */
function ArFloor({ W, H }: { W: number; H: number }) {
  const { x, y } = useParallax();
  const glide = useLoop(2600, { reverse: false, linear: true });
  const pulse = useLoop(2400, { reverse: false, linear: true });
  const floorH = H * 0.42;
  const pw = W * 3;
  const ph = H * 1.4;
  const cols = Math.ceil(pw / CELL);
  const rows = Math.ceil(ph / CELL) + 1;
  const reticle = Math.min(W, 420) * 0.5;

  // The plane pivots on its bottom edge and tilts *away* from the viewer, so every part of it stays
  // behind the screen's content (on iOS, 3D layers that come towards the viewer cut through siblings).
  // Horizon height above the bottom edge ≈ perspective × cot(tilt) ≈ 800 × cot 68° ≈ 320px.
  const plane = useAnimatedStyle(() => ({
    transformOrigin: 'bottom',
    transform: [{ perspective: 800 }, { rotateX: `${68 + y.value * 3}deg` }, { rotateZ: `${x.value * 4}deg` }],
  }));
  const grid = useAnimatedStyle(() => ({ transform: [{ translateY: glide.value * CELL }] }));

  return (
    <View pointerEvents="none" style={[styles.floorWrap, { height: floorH }]}>
      <Animated.View style={[{ position: 'absolute', left: -W, bottom: 0, width: pw, height: ph }, plane]}>
        <Animated.View style={[{ position: 'absolute', left: 0, top: -CELL, width: pw, height: ph + CELL }, grid]}>
          <Svg width={pw} height={ph + CELL}>
            <Defs>
              {/* Lines fade out towards the far edge of the floor */}
              <LinearGradient id="arGridFade" x1="0" y1={0} x2="0" y2={ph * 0.55} gradientUnits="userSpaceOnUse">
                <Stop offset="0" stopColor={colors.gold} stopOpacity={0} />
                <Stop offset="1" stopColor={colors.gold} stopOpacity={0.38} />
              </LinearGradient>
            </Defs>
            {Array.from({ length: cols + 1 }, (_, i) => (
              <Line key={`c${i}`} x1={i * CELL} y1={0} x2={i * CELL} y2={ph + CELL} stroke="url(#arGridFade)" strokeWidth={1.2} />
            ))}
            {Array.from({ length: rows + 1 }, (_, i) => (
              <Line key={`r${i}`} x1={0} y1={i * CELL} x2={pw} y2={i * CELL} stroke={colors.gold} strokeOpacity={Math.min(0.38, Math.max(0, ((i * CELL) / (ph * 0.55)) * 0.38))} strokeWidth={1.2} />
            ))}
          </Svg>
        </Animated.View>
        {/* AR placement reticle lying on the floor */}
        <View style={{ position: 'absolute', left: pw / 2 - reticle / 2, top: ph * RETICLE_AT - reticle / 2, width: reticle, height: reticle }}>
          <ReticleRing pulse={pulse} phase={0} size={reticle} />
          <ReticleRing pulse={pulse} phase={0.5} size={reticle} />
          <Svg width={reticle} height={reticle} style={StyleSheet.absoluteFill}>
            <Circle cx={reticle / 2} cy={reticle / 2} r={reticle * 0.2} stroke={colors.gold} strokeWidth={3} fill="rgba(245, 168, 119, 0.12)" />
            <Circle cx={reticle / 2} cy={reticle / 2} r={6} fill={colors.goldLight} />
          </Svg>
        </View>
      </Animated.View>
      {/* A soft warm glow where the floor meets the sky */}
      <Svg width={W} height={floorH} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="arHorizon" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={colors.sunGlow} stopOpacity={0.28} />
            <Stop offset="1" stopColor={colors.sunGlow} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={W / 2} cy={floorH * 0.3} rx={W * 0.7} ry={floorH * 0.3} fill="url(#arHorizon)" />
      </Svg>
    </View>
  );
}

/** Dusk background with depth motes and an AR floor. Place first inside a screen. */
export function AmbientBackground() {
  const { width: W, height: H } = useWindowDimensions();
  const s = Math.max(W, 390);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.bg]}>
      <ExpoLinearGradient colors={[colors.skyTop, colors.skyMid, colors.bg]} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />

      <Depth depth={3}>
        <Glow color={colors.plum} size={s * 1.15} top={-s * 0.45} left={-s * 0.45} dx={40} dy={30} duration={15000} opacity={0.6} />
        <Glow color={colors.sunGlow} size={s * 1.0} top={H * 0.28} left={s * 0.35} dx={-45} dy={-35} duration={19000} opacity={0.35} />
        <Glow color={colors.roseGlow} size={s * 0.8} top={H * 0.08} left={s * 0.5} dx={-30} dy={40} duration={17000} opacity={0.25} />
      </Depth>

      <Motes W={W} H={H} count={36} seed={3} size={[0.5, 1.1]} color={colors.muted} glow={false} duration={90000} depth={3} />
      <Motes W={W} H={H} count={18} seed={9} size={[1, 1.8]} color={colors.goldLight} glow duration={55000} depth={9} />

      <ArFloor W={W} H={H} />

      <Motes W={W} H={H} count={8} seed={21} size={[1.8, 2.8]} color={colors.gold} glow duration={32000} depth={18} />
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { backgroundColor: colors.bg, overflow: 'hidden' },
  floorWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, overflow: 'hidden' },
});
