import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { radius } from '@/theme';

export interface Segment {
  key: string;
  value: number;
  color: string;
}

function Seg({ seg, total, width }: { seg: Segment; total: number; width: number }) {
  const w = useSharedValue(0);
  useEffect(() => {
    w.value = withTiming(total > 0 ? (seg.value / total) * width : 0, { duration: 800, easing: Easing.out(Easing.cubic) });
  }, [seg.value, total, width, w]);
  const style = useAnimatedStyle(() => ({ width: w.value }));
  return <Animated.View style={[styles.seg, { backgroundColor: seg.color }, style]} />;
}

/** Horizontal stacked bar; segment widths animate when values change. */
export function StackedBar({ segments, height = 18 }: { segments: Segment[]; height?: number }) {
  const [width, setWidth] = useState(0);
  const total = segments.reduce((s, x) => s + Math.max(0, x.value), 0);
  return (
    <View style={[styles.track, { height }]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && segments.map((s) => <Seg key={s.key} seg={s} total={total} width={width} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    borderRadius: radius.pill,
    overflow: 'hidden',
    backgroundColor: 'rgba(244, 236, 230, 0.06)',
  },
  seg: { height: '100%', borderRightWidth: 1, borderColor: 'rgba(18, 14, 34, 0.6)' },
});
