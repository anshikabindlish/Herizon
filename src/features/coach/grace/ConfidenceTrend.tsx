/**
 * Owner: Ishika. Confidence before vs after each practice session (last 6), as a small line chart.
 * Colours validated for the dark surface (#140B1C): before #8A7AEE, after #C98E3F. Lines are also
 * direct-labelled and "before" is dashed, so it never relies on colour alone. Tap a session for its values.
 */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';

import { colors, fonts, spacing, type } from '@/theme';

import { parseISODate } from '../dates';
import type { ConfidencePoint } from '../progress';
import { CONFIDENCE_LABELS } from './ConfidenceSlider';

const BEFORE = '#8A7AEE';
const AFTER = '#C98E3F';
const W = 300;
const H = 150;
const PAD = { l: 26, r: 58, t: 12, b: 22 };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const short = (d: string) => `${parseISODate(d).getDate()} ${MONTHS[parseISODate(d).getMonth()]}`;

export function ConfidenceTrend({ points }: { points: ConfidencePoint[] }) {
  const [sel, setSel] = useState<number | null>(null);
  if (!points.length) return null;

  const n = points.length;
  const x = (i: number) => PAD.l + (n === 1 ? (W - PAD.l - PAD.r) / 2 : (i * (W - PAD.l - PAD.r)) / (n - 1));
  const y = (v: number) => PAD.t + ((5 - v) * (H - PAD.t - PAD.b)) / 4;
  const path = (key: 'before' | 'after') => points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p[key])}`).join(' ');
  const last = points[n - 1];
  const shown = sel ?? n - 1;
  const summary = points.map((p) => `${short(p.date)}: before ${p.before}, after ${p.after}`).join('; ');

  return (
    <View accessible accessibilityLabel={`Confidence trend. ${summary}`}>
      <View style={styles.legend}>
        <View style={[styles.swatch, { backgroundColor: BEFORE }]} />
        <Text style={type.caption}>Before</Text>
        <View style={[styles.swatch, { backgroundColor: AFTER, marginLeft: spacing.md }]} />
        <Text style={type.caption}>After</Text>
      </View>
      <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
        {[1, 3, 5].map((v) => (
          <Line key={v} x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} stroke="rgba(246,238,247,0.08)" strokeWidth={1} />
        ))}
        {[1, 3, 5].map((v) => (
          <SvgText key={`t${v}`} x={PAD.l - 8} y={y(v) + 4} fontSize={10} fill={colors.muted} textAnchor="end">
            {v}
          </SvgText>
        ))}
        {sel !== null && <Line x1={x(sel)} x2={x(sel)} y1={PAD.t} y2={H - PAD.b} stroke="rgba(246,238,247,0.25)" strokeWidth={1} />}
        <Path d={path('before')} stroke={BEFORE} strokeWidth={2} strokeDasharray="5 4" fill="none" />
        <Path d={path('after')} stroke={AFTER} strokeWidth={2} fill="none" />
        {points.map((p, i) => (
          <Circle key={`b${i}`} cx={x(i)} cy={y(p.before)} r={4.5} fill={BEFORE} stroke={colors.bg} strokeWidth={2} />
        ))}
        {points.map((p, i) => (
          <Circle key={`a${i}`} cx={x(i)} cy={y(p.after)} r={4.5} fill={AFTER} stroke={colors.bg} strokeWidth={2} />
        ))}
        <SvgText x={x(n - 1) + 9} y={y(last.after) + (last.after === last.before ? -6 : 4)} fontSize={11} fill={colors.text}>
          After {last.after}
        </SvgText>
        <SvgText x={x(n - 1) + 9} y={y(last.before) + (last.after === last.before ? 12 : 4)} fontSize={11} fill={colors.muted}>
          Before {last.before}
        </SvgText>
        {points.map((p, i) => (
          <SvgText key={`d${i}`} x={x(i)} y={H - 6} fontSize={10} fill={colors.muted} textAnchor="middle">
            {short(p.date)}
          </SvgText>
        ))}
      </Svg>
      {/* Hit targets wider than the marks: one column per session. */}
      <View style={[StyleSheet.absoluteFill, styles.hits]} pointerEvents="box-none">
        {points.map((p, i) => (
          <Pressable
            key={p.practiceId}
            onPress={() => setSel(sel === i ? null : i)}
            accessibilityLabel={`${short(p.date)}: before ${p.before}, after ${p.after}`}
            style={{ flex: 1 }}
          />
        ))}
      </View>
      <Text style={styles.readout}>
        {short(points[shown].date)} · before {points[shown].before} ({CONFIDENCE_LABELS[points[shown].before - 1]}) → after{' '}
        {points[shown].after} ({CONFIDENCE_LABELS[points[shown].after - 1]})
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginBottom: spacing.sm },
  swatch: { width: 10, height: 10, borderRadius: 5 },
  hits: { flexDirection: 'row', top: 24, bottom: 24 },
  readout: { fontFamily: fonts.body, fontSize: 12, color: colors.text, marginTop: spacing.xs },
});
