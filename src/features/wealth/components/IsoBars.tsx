import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, LinearGradient, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';

import { colors, fonts, spacing } from '@/theme';

import { formatMoney } from '../format';

export interface IsoBarDatum<T extends string> {
  id: T;
  label: string;
  value: number;
}

interface Props<T extends string> {
  data: IsoBarDatum<T>[];
  selected: T;
  onSelect: (id: T) => void;
}

const W = 54; // front face width
const D = 20; // isometric depth
const POS = 140; // height available above the zero line
const NEG = 56; // depth available below the zero line
const TOP = D / 2;
const SVG_H = TOP + POS + NEG;

function Bar<T extends string>({ d, scale, selected, onPress }: { d: IsoBarDatum<T>; scale: number; selected: boolean; onPress: () => void }) {
  const lift = useSharedValue(0);
  const fade = useSharedValue(selected ? 1 : 0.65);
  useEffect(() => {
    lift.value = withSpring(selected ? -16 : 0, { damping: 11, stiffness: 140, mass: 0.9 });
    fade.value = withTiming(selected ? 1 : 0.65, { duration: 350 });
  }, [selected, lift, fade]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: lift.value }], opacity: fade.value }));

  const negative = d.value < 0;
  const h = negative
    ? Math.min(NEG - 4, Math.max(6, (Math.abs(d.value) / scale) * POS))
    : Math.max(6, (d.value / scale) * POS);
  const base = TOP + POS; // y of the zero line
  // Positive bars grow up from the zero line; a shortfall hangs below it.
  const yTop = negative ? base : base - h;
  const yBottom = negative ? base + h : base;
  const front = negative ? ['#F7C3D3', colors.rose] : [colors.goldLight, colors.gold];
  const side = negative ? '#B4476F' : colors.goldDeep;
  const topFace = negative ? '#FBD9E4' : '#FFF3E2';
  const gid = `iso-${d.id}`;

  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected }} accessibilityLabel={`${d.label}: lowest savings ${formatMoney(d.value)}`} style={styles.col}>
      <Animated.View style={style}>
        <Svg width={W + D} height={SVG_H}>
          <Defs>
            <LinearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={front[0]} />
              <Stop offset="1" stopColor={front[1]} stopOpacity={0.85} />
            </LinearGradient>
            <RadialGradient id={`${gid}-glow`} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={negative ? colors.rose : colors.gold} stopOpacity={0.55} />
              <Stop offset="1" stopColor={negative ? colors.rose : colors.gold} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          {selected && <Ellipse cx={(W + D) / 2} cy={base + 4} rx={(W + D) / 1.6} ry={12} fill={`url(#${gid}-glow)`} />}
          {/* side face */}
          <Polygon points={`${W},${yTop} ${W + D},${yTop - D / 2} ${W + D},${yBottom - D / 2} ${W},${yBottom}`} fill={side} />
          {/* front face */}
          <Rect x={0} y={yTop} width={W} height={yBottom - yTop} fill={`url(#${gid})`} />
          {/* top face */}
          <Polygon points={`0,${yTop} ${D},${yTop - D / 2} ${W + D},${yTop - D / 2} ${W},${yTop}`} fill={topFace} />
        </Svg>
      </Animated.View>
      <Text style={[styles.value, negative && { color: colors.rose }, selected && styles.valueSelected]}>
        {negative ? `short ${formatMoney(-d.value)}` : formatMoney(d.value)}
      </Text>
      <Text style={[styles.label, selected && { color: colors.text }]}>{d.label}</Text>
    </Pressable>
  );
}

/** Isometric 3D-style bars of the lowest savings point. The selected bar lifts on a spring. */
export function IsoBars<T extends string>({ data, selected, onSelect }: Props<T>) {
  const scale = Math.max(1, ...data.map((d) => Math.abs(d.value)));
  return (
    <View>
      <View pointerEvents="none" style={styles.zeroLine} />
      <View style={styles.row}>
        {data.map((d) => (
          <Bar key={d.id} d={d} scale={scale} selected={d.id === selected} onPress={() => onSelect(d.id)} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-start' },
  col: { alignItems: 'center', gap: 2 },
  zeroLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: TOP + POS,
    borderTopWidth: 1,
    borderColor: 'rgba(246, 238, 247, 0.22)',
    borderStyle: 'dashed',
  },
  value: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.text, marginTop: spacing.xs },
  valueSelected: { color: colors.goldLight },
  label: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
});
