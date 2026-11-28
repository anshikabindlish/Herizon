/**
 * Shared parallax input for the "AR" depth effect, as two values in [-1, 1].
 * Web: follows the pointer. Phone: follows how the device is tilted (expo-sensors DeviceMotion),
 * re-centring slowly so any comfortable holding angle is "level".
 * One subscription is shared by every screen (ref-counted).
 */
import { DeviceMotion } from 'expo-sensors';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { makeMutable } from 'react-native-reanimated';

export const parallaxX = makeMutable(0);
export const parallaxY = makeMutable(0);

const clamp = (n: number) => Math.max(-1, Math.min(1, n));
let users = 0;
let stop: (() => void) | null = null;

function start(): () => void {
  let x = 0;
  let y = 0;
  const ease = (tx: number, ty: number) => {
    x = x * 0.82 + tx * 0.18;
    y = y * 0.82 + ty * 0.18;
    parallaxX.value = x;
    parallaxY.value = y;
  };

  if (Platform.OS === 'web') {
    if (typeof window === 'undefined') return () => {};
    const onMove = (e: PointerEvent) => ease(clamp((e.clientX / window.innerWidth) * 2 - 1), clamp((e.clientY / window.innerHeight) * 2 - 1));
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }

  let sub: { remove: () => void } | null = null;
  let cancelled = false;
  let baseBeta: number | null = null;
  DeviceMotion.isAvailableAsync()
    .then((ok) => {
      if (!ok || cancelled) return;
      DeviceMotion.setUpdateInterval(50);
      sub = DeviceMotion.addListener(({ rotation }) => {
        if (!rotation) return;
        baseBeta = baseBeta === null ? rotation.beta : baseBeta * 0.985 + rotation.beta * 0.015;
        ease(clamp(rotation.gamma / 0.5), clamp((rotation.beta - baseBeta) / 0.35));
      });
    })
    .catch(() => {});
  return () => {
    cancelled = true;
    sub?.remove();
  };
}

/** Subscribe while mounted; returns the shared values. */
export function useParallax() {
  useEffect(() => {
    if (users++ === 0) stop = start();
    return () => {
      if (--users === 0) {
        stop?.();
        stop = null;
      }
    };
  }, []);
  return { x: parallaxX, y: parallaxY };
}
