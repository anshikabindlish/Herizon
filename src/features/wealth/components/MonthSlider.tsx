import { useRef, useState } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radius, spacing } from '@/theme';

interface Props {
  min: number;
  max: number;
  value: number;
  onChange: (n: number) => void;
  label?: string;
}

/** Simple whole-number slider built on PanResponder (works on native + web, no extra package). */
export function MonthSlider({ min, max, value, onChange, label }: Props) {
  const [width, setWidth] = useState(0);
  const widthRef = useRef(0);
  const valueRef = useRef(value);
  valueRef.current = value;
  const cb = useRef(onChange);
  cb.current = onChange;

  const setFromX = (x: number) => {
    const w = widthRef.current;
    if (!w) return;
    const ratio = Math.min(1, Math.max(0, x / w));
    const next = Math.round(min + ratio * (max - min));
    if (next !== valueRef.current) cb.current(next);
  };

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => setFromX(e.nativeEvent.locationX),
      onPanResponderMove: (e) => setFromX(e.nativeEvent.locationX),
    }),
  ).current;

  const ratio = (value - min) / (max - min);
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min, max, now: value }}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === 'increment') onChange(Math.min(max, value + 1));
        if (e.nativeEvent.actionName === 'decrement') onChange(Math.max(min, value - 1));
      }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
    >
      <View
        style={styles.hit}
        onLayout={(e) => {
          widthRef.current = e.nativeEvent.layout.width;
          setWidth(e.nativeEvent.layout.width);
        }}
        {...pan.panHandlers}
      >
        <View pointerEvents="none" style={styles.track}>
          <View style={[styles.fill, { width: ratio * width }]} />
        </View>
        <View pointerEvents="none" style={[styles.thumb, { left: ratio * width - 13 }]} />
      </View>
      <View style={styles.ticks} pointerEvents="none">
        <Text style={styles.tick}>month {min}</Text>
        <Text style={styles.tick}>month {max}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hit: { height: 36, justifyContent: 'center' },
  track: { height: 6, borderRadius: radius.pill, backgroundColor: 'rgba(246, 238, 247, 0.12)', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.gold },
  thumb: {
    position: 'absolute',
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.goldLight,
    borderWidth: 3,
    borderColor: colors.gold,
    shadowColor: colors.gold,
    shadowOpacity: 0.6,
    shadowRadius: 10,
  },
  ticks: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xs },
  tick: { fontFamily: fonts.body, fontSize: 11, color: colors.muted },
});
