/**
 * One clock and one tilt drive the whole Welcome scene, so every layer is a cheap worklet that
 * reads two shared values instead of running its own animation.
 *
 * Clock: seconds, looping 0 -> LOOP_S. Every period used in the scene divides LOOP_S, so the
 * wrap is seamless. Reduced motion: the clock stays still (a static, nicely posed scene).
 *
 * Tilt (recipe 3 in docs/DESIGN_NOTES.md): pointer position on web, drag on a phone, and a slow
 * idle drift when nobody is touching. Values in [-1, 1].
 */
import { useEffect, useRef } from 'react';
import { Platform, type GestureResponderEvent, type ViewProps } from 'react-native';
import {
  Easing,
  cancelAnimation,
  useDerivedValue,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

export const LOOP_S = 120;
const STILL_POSE_S = 3.2;
const IDLE_PERIOD_S = 10;
const TOUCH_RANGE_PX = 120;

export function wave(t: number, period: number, phase = 0) {
  'worklet';
  return Math.sin(2 * Math.PI * (t / period + phase));
}

/** 0..1 sawtooth with the given period. */
export function cycle(t: number, period: number, offset = 0) {
  'worklet';
  const p = t / period + offset;
  return p - Math.floor(p);
}

export function useClock(reduced: boolean): SharedValue<number> {
  const t = useSharedValue(STILL_POSE_S);
  useEffect(() => {
    if (reduced) {
      cancelAnimation(t);
      t.value = STILL_POSE_S;
      return;
    }
    t.value = 0;
    t.value = withRepeat(withTiming(LOOP_S, { duration: LOOP_S * 1000, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(t);
  }, [reduced, t]);
  return t;
}

export interface Tilt {
  /** Combined tilt (input + idle drift), each in about [-1, 1]. */
  x: SharedValue<number>;
  y: SharedValue<number>;
  handlers: Partial<ViewProps>;
}

const clamp = (v: number) => Math.max(-1, Math.min(1, v));
const SPRING = { damping: 16, stiffness: 120 };

export function useTilt(clock: SharedValue<number>, reduced: boolean): Tilt {
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const idle = useSharedValue(reduced ? 0 : 1);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    idle.value = reduced ? 0 : 1;
    if (reduced) tx.value = ty.value = 0;
  }, [reduced, idle, tx, ty]);

  const x = useDerivedValue(() => tx.value + idle.value * 0.25 * wave(clock.value, IDLE_PERIOD_S));
  const y = useDerivedValue(() => ty.value + idle.value * 0.15 * wave(clock.value, IDLE_PERIOD_S, 0.25));

  const engage = () => {
    idle.value = withTiming(0, { duration: 400 });
  };
  const release = () => {
    tx.value = withSpring(0, SPRING);
    ty.value = withSpring(0, SPRING);
    if (!reduced) idle.value = withTiming(1, { duration: 1500 });
  };

  if (reduced) return { x, y, handlers: {} };

  const handlers: Partial<ViewProps> =
    Platform.OS === 'web'
      ? {
          // react-native-web hands us the DOM pointer event.
          onPointerMove: (e) => {
            const ne = e.nativeEvent as unknown as { clientX: number; clientY: number };
            const el = e.currentTarget as unknown as { getBoundingClientRect?: () => DOMRect };
            const r = el.getBoundingClientRect?.();
            if (!r || !r.width) return;
            engage();
            tx.value = clamp(((ne.clientX - r.left) / r.width) * 2 - 1);
            ty.value = clamp(((ne.clientY - r.top) / r.height) * 2 - 1);
          },
          onPointerLeave: release,
        }
      : {
          onTouchStart: (e: GestureResponderEvent) => {
            touchStart.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
            engage();
          },
          onTouchMove: (e: GestureResponderEvent) => {
            const s = touchStart.current;
            if (!s) return;
            tx.value = clamp((e.nativeEvent.pageX - s.x) / TOUCH_RANGE_PX);
            ty.value = clamp((e.nativeEvent.pageY - s.y) / TOUCH_RANGE_PX);
          },
          onTouchEnd: () => {
            touchStart.current = null;
            release();
          },
          onTouchCancel: () => {
            touchStart.current = null;
            release();
          },
        };

  return { x, y, handlers };
}
