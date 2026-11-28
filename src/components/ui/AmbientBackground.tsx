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
import { Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  makeMutable,
  useAnimatedStyle,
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

/**
 * One clock (in seconds) shared by every background on every screen. A newly opened screen's
 * background is therefore in exactly the same state as the one it replaces, so navigating never
 * makes the glows, motes or floor jump back to their start (which looked like a blink).
 */
const LOOP_S = 360; // every period used below divides this, so wrapping around is seamless
const sceneClock = makeMutable(0);
let clockUsers = 0;

function useSceneClock(): SharedValue<number> {
  useEffect(() => {
    if (clockUsers++ === 0) {
      sceneClock.value = 0;
      sceneClock.value = withRepeat(withTiming(LOOP_S, { duration: LOOP_S * 1000, easing: Easing.linear }), -1, false);
    }
    return () => {
      if (--clockUsers === 0) cancelAnimation(sceneClock);
    };
  }, []);
  return sceneClock;
}

/** 0 → 1 → 0, eased, over `period` seconds. */
function swing(t: number, period: number) {
  'worklet';
  return (Math.sin((2 * Math.PI * t) / period - Math.PI / 2) + 1) / 2;
}

/** 0 → 1 sawtooth over `period` seconds. */
function saw(t: number, period: number) {
  'worklet';
  return (t % period) / period;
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

function Glow({ color, size, top, left, dx, dy, period, opacity }: { color: string; size: number; top: number; left: number; dx: number; dy: number; period: number; opacity: number }) {
  const clock = useSceneClock();
  const gid = `glow${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const style = useAnimatedStyle(() => {
    const t = swing(clock.value, period);
    return { transform: [{ translateX: t * dx }, { translateY: t * dy }, { scale: 1 + t * 0.1 }] };
  });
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
function Motes({ W, H, count, seed, size, color, glow, period, depth }: { W: number; H: number; count: number; seed: number; size: [number, number]; color: string; glow: boolean; period: number; depth: number }) {
  const clock = useSceneClock();
  const [lo, hi] = size;
  const pts = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: count }, () => ({ x: r() * W, y: r() * H, s: lo + r() * (hi - lo), o: 0.25 + r() * 0.65 }));
  }, [W, H, count, seed, lo, hi]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -saw(clock.value, period) * H }] }));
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
function ReticleRing({ clock, phase, size }: { clock: SharedValue<number>; phase: number; size: number }) {
  const style = useAnimatedStyle(() => {
    const p = (saw(clock.value, PULSE_S) + phase) % 1;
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

/**
 * Web uses a lighter build of the same scene. Large animated layers become huge GPU textures on
 * big high-DPI screens (a 3x-wide floor plane was ~8800px wide on a Retina Mac), and when Chrome
 * runs out of GPU memory it drops tiles: whole layers flash blank. So on web the whole scene
 * (glows, stars, AR floor + reticle) is one static SVG, with no parallax and no big moving layers;
 * only a few tiny motes drift up. Phones keep the full, animated 3D version.
 */
const LITE = Platform.OS === 'web';

const CELL = 46;
const GLIDE_S = 3; // one grid cell every 3 s
const PULSE_S = 2.4; // reticle ring pulse
/** Where the reticle sits on the floor plane (0 = far edge, 1 = near edge). */
const RETICLE_AT = 0.82;

/** AR floor: a grid plane in perspective, gliding towards the viewer and tilting with the device. */
function ArFloor({ W, H }: { W: number; H: number }) {
  const { x, y } = useParallax();
  const clock = useSceneClock();
  const floorH = H * 0.42;
  const pw = LITE ? W * 1.4 : W * 3;
  const ph = LITE ? H * 1.2 : H * 1.4;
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
  const grid = useAnimatedStyle(() => ({ transform: [{ translateY: saw(clock.value, GLIDE_S) * CELL }] }));

  return (
    <View pointerEvents="none" style={[styles.floorWrap, { height: floorH }]}>
      <Animated.View style={[{ position: 'absolute', left: (W - pw) / 2, bottom: 0, width: pw, height: ph }, plane]}>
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
          <ReticleRing clock={clock} phase={0} size={reticle} />
          <ReticleRing clock={clock} phase={0.5} size={reticle} />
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

/** Web: the three glows and the faint far stars as one static layer (no per-frame compositing). */
function StaticGlows({ W, H, s }: { W: number; H: number; s: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const stars = useMemo(() => {
    const r = rng(3);
    return Array.from({ length: 36 }, () => ({ x: r() * W, y: r() * H, s: 0.5 + r() * 0.6, o: 0.25 + r() * 0.6 }));
  }, [W, H]);
  const glows = [
    { c: colors.plum, size: s * 1.15, top: -s * 0.45, left: -s * 0.45, o: 0.6 },
    { c: colors.sunGlow, size: s * 1.0, top: H * 0.28, left: s * 0.35, o: 0.35 },
    { c: colors.roseGlow, size: s * 0.8, top: H * 0.08, left: s * 0.5, o: 0.25 },
  ];
  return (
    <Svg width={W} height={H} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        {glows.map((g, i) => (
          <RadialGradient key={i} id={`sg${i}${uid}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={g.c} stopOpacity={0.85 * g.o} />
            <Stop offset="0.45" stopColor={g.c} stopOpacity={0.3 * g.o} />
            <Stop offset="1" stopColor={g.c} stopOpacity={0} />
          </RadialGradient>
        ))}
      </Defs>
      {glows.map((g, i) => (
        <Rect key={i} x={g.left} y={g.top} width={g.size} height={g.size} fill={`url(#sg${i}${uid})`} />
      ))}
      {stars.map((p, i) => (
        <Circle key={`s${i}`} cx={p.x} cy={p.y} r={p.s} fill={colors.muted} opacity={p.o} />
      ))}
    </Svg>
  );
}

/**
 * Web: the AR floor drawn flat (already in perspective) in one static SVG, so the browser paints
 * it once instead of animating a huge 3D-transformed layer every frame.
 */
function StaticFloor({ W, H }: { W: number; H: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const horizonY = H * 0.68;
  const vpX = W / 2;
  const vpY = horizonY - H * 0.06; // vanishing point, just above the horizon
  const rays = Array.from({ length: 25 }, (_, i) => {
    const bx = vpX + (i - 12) * Math.max(W, 390) * 0.11;
    const t = (horizonY - vpY) / (H - vpY); // where the ray crosses the horizon
    return { x1: vpX + (bx - vpX) * t, x2: bx };
  });
  const rows = Array.from({ length: 10 }, (_, i) => horizonY + (H - horizonY) * Math.pow((i + 1) / 10, 1.8));
  const rx = Math.min(W, 420) * 0.22;
  const ry = rx * 0.26;
  const cy = horizonY + (H - horizonY) * 0.55;
  return (
    <Svg width={W} height={H} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id={`sf${uid}`} x1="0" y1={horizonY} x2="0" y2={H} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={colors.gold} stopOpacity={0} />
          <Stop offset="1" stopColor={colors.gold} stopOpacity={0.36} />
        </LinearGradient>
        <RadialGradient id={`sh${uid}`} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={colors.sunGlow} stopOpacity={0.26} />
          <Stop offset="1" stopColor={colors.sunGlow} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx={W / 2} cy={horizonY} rx={W * 0.7} ry={H * 0.12} fill={`url(#sh${uid})`} />
      {rays.map((r, i) => (
        <Line key={`r${i}`} x1={r.x1} y1={horizonY} x2={r.x2} y2={H} stroke={`url(#sf${uid})`} strokeWidth={1} />
      ))}
      {rows.map((y, i) => (
        <Line key={`h${i}`} x1={0} y1={y} x2={W} y2={y} stroke={`url(#sf${uid})`} strokeWidth={1} />
      ))}
      {/* AR placement reticle lying on the floor */}
      <Ellipse cx={W / 2} cy={cy} rx={rx} ry={ry} fill="none" stroke={colors.goldLight} strokeOpacity={0.45} strokeWidth={1.5} />
      <Ellipse cx={W / 2} cy={cy} rx={rx * 0.45} ry={ry * 0.45} fill="rgba(245, 168, 119, 0.12)" stroke={colors.gold} strokeOpacity={0.8} strokeWidth={1.5} />
      <Ellipse cx={W / 2} cy={cy} rx={4} ry={1.6} fill={colors.goldLight} />
    </Svg>
  );
}

/** Web: a handful of small motes, each its own tiny layer (cheap), drifting up on the shared clock. */
function LiteMote({ x, H, size, color, period, offset }: { x: number; H: number; size: number; color: string; period: number; offset: number }) {
  const clock = useSceneClock();
  const style = useAnimatedStyle(() => {
    const p = (saw(clock.value, period) + offset) % 1;
    return { opacity: Math.sin(p * Math.PI) * 0.9, transform: [{ translateY: (1 - p) * H }] };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', left: x, top: 0, width: size, height: size, borderRadius: size / 2, backgroundColor: color }, style]}
    />
  );
}

function LiteMotes({ W, H }: { W: number; H: number }) {
  const motes = useMemo(() => {
    const r = rng(17);
    return Array.from({ length: 12 }, (_, i) => ({
      x: r() * W,
      size: 2 + r() * 2.5,
      color: i % 3 === 0 ? colors.gold : colors.goldLight,
      period: [30, 36, 40, 45, 60][i % 5],
      offset: r(),
    }));
  }, [W]);
  return (
    <>
      {motes.map((m, i) => (
        <LiteMote key={i} x={m.x} H={H} size={m.size} color={m.color} period={m.period} offset={m.offset} />
      ))}
    </>
  );
}

/** Dusk background with depth motes and an AR floor. Place first inside a screen. */
export function AmbientBackground({ plain = false }: { plain?: boolean }) {
  const { width: W, height: H } = useWindowDimensions();
  const s = Math.max(W, 390);
  if (plain) {
    return (
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.bg]}>
        <ExpoLinearGradient colors={[colors.skyTop, colors.skyMid, colors.bg]} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
        <StaticGlows W={W} H={H} s={s} />
      </View>
    );
  }
  if (LITE) {
    return (
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.bg]}>
        <ExpoLinearGradient colors={[colors.skyTop, colors.skyMid, colors.bg]} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
        <StaticGlows W={W} H={H} s={s} />
        <StaticFloor W={W} H={H} />
        <LiteMotes W={W} H={H} />
      </View>
    );
  }
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.bg]}>
      <ExpoLinearGradient colors={[colors.skyTop, colors.skyMid, colors.bg]} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />

      {LITE ? (
        <StaticGlows W={W} H={H} s={s} />
      ) : (
        <>
          <Depth depth={3}>
            <Glow color={colors.plum} size={s * 1.15} top={-s * 0.45} left={-s * 0.45} dx={40} dy={30} period={30} opacity={0.6} />
            <Glow color={colors.sunGlow} size={s * 1.0} top={H * 0.28} left={s * 0.35} dx={-45} dy={-35} period={40} opacity={0.35} />
            <Glow color={colors.roseGlow} size={s * 0.8} top={H * 0.08} left={s * 0.5} dx={-30} dy={40} period={36} opacity={0.25} />
          </Depth>
          <Motes W={W} H={H} count={36} seed={3} size={[0.5, 1.1]} color={colors.muted} glow={false} period={90} depth={3} />
        </>
      )}
      <Motes W={W} H={H} count={18} seed={9} size={[1, 1.8]} color={colors.goldLight} glow period={60} depth={9} />

      <ArFloor W={W} H={H} />

      <Motes W={W} H={H} count={8} seed={21} size={[1.8, 2.8]} color={colors.gold} glow period={36} depth={18} />
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { backgroundColor: colors.bg, overflow: 'hidden' },
  floorWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, overflow: 'hidden' },
});
