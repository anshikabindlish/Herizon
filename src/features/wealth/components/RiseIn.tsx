import type { ReactNode } from 'react';
import Animated, { FadeInDown } from 'react-native-reanimated';

/** Calm rise-in for cards. */
export function RiseIn({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  return <Animated.View entering={FadeInDown.duration(600).delay(delay)}>{children}</Animated.View>;
}
