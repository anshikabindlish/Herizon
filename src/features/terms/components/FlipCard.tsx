import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

interface Props {
  front: ReactNode;
  back: ReactNode;
  flipped: boolean;
  onToggle: () => void;
  label?: string;
}

/** Card that flips in 3D (reanimated rotateY). Height follows the taller face. */
export function FlipCard({ front, back, flipped, onToggle, label }: Props) {
  const [h, setH] = useState({ front: 0, back: 0 });
  const rot = useSharedValue(flipped ? 180 : 0);
  useEffect(() => {
    rot.value = withSpring(flipped ? 180 : 0, { damping: 16, stiffness: 90, mass: 1 });
  }, [flipped, rot]);

  const frontStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 1200 }, { rotateY: `${rot.value}deg` }, { scale: interpolate(Math.abs(rot.value - 90), [0, 90], [0.94, 1]) }],
    opacity: rot.value < 90 ? 1 : 0,
  }));
  const backStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 1200 }, { rotateY: `${rot.value - 180}deg` }, { scale: interpolate(Math.abs(rot.value - 90), [0, 90], [0.94, 1]) }],
    opacity: rot.value >= 90 ? 1 : 0,
  }));

  return (
    <Pressable onPress={onToggle} accessibilityRole="button" accessibilityLabel={label} accessibilityHint="Flips the card">
      <View style={{ height: Math.max(h.front, h.back) || undefined }}>
        <Animated.View
          style={[styles.face, frontStyle]}
          pointerEvents={flipped ? 'none' : 'auto'}
          onLayout={(e) => setH((s) => ({ ...s, front: e.nativeEvent.layout.height }))}
        >
          {front}
        </Animated.View>
        <Animated.View
          style={[styles.face, backStyle]}
          pointerEvents={flipped ? 'auto' : 'none'}
          onLayout={(e) => setH((s) => ({ ...s, back: e.nativeEvent.layout.height }))}
        >
          {back}
        </Animated.View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  face: { position: 'absolute', top: 0, left: 0, right: 0, backfaceVisibility: 'hidden' },
});
