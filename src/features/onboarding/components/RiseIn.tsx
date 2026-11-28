import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';

/** Calm rise-in wrapper (our own copy of the idea in wealth/RiseIn; never import across features). */
export function RiseIn({
  children,
  delay = 0,
  style,
}: {
  children: ReactNode;
  delay?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Animated.View
      entering={FadeInDown.duration(600).delay(delay)}
      layout={LinearTransition.springify().damping(18)}
      style={style}
    >
      {children}
    </Animated.View>
  );
}
