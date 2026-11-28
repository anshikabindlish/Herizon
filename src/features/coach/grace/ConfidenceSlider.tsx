/** Owner: Ishika. 1-5 confidence slider (no slider package needed): tap a stop or adjust with a screen reader. */
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, spacing } from '@/theme';

export const CONFIDENCE_LABELS = ['Shaky', 'Unsure', 'Okay', 'Good', 'Ready'];

export function ConfidenceSlider({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min: 1, max: 5, now: value, text: `${value} of 5, ${CONFIDENCE_LABELS[value - 1]}` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => onChange(Math.max(1, Math.min(5, value + (e.nativeEvent.actionName === 'increment' ? 1 : -1))))}
    >
      <Text style={styles.label}>{label}</Text>
      <View style={styles.trackWrap}>
        <View style={styles.track} />
        <View style={[styles.fill, { width: `${((value - 1) / 4) * 100}%` }]} />
        <View style={styles.stops}>
          {CONFIDENCE_LABELS.map((l, i) => {
            const v = i + 1;
            const on = v <= value;
            return (
              <Pressable key={l} onPress={() => onChange(v)} hitSlop={10} accessibilityLabel={`${v}, ${l}`} style={styles.stopHit}>
                <View style={[styles.stop, on && styles.stopOn, v === value && styles.stopCurrent]} />
              </Pressable>
            );
          })}
        </View>
      </View>
      <View style={styles.labels}>
        {CONFIDENCE_LABELS.map((l, i) => (
          <Pressable key={l} onPress={() => onChange(i + 1)} hitSlop={6} accessibilityElementsHidden>
            <Text style={[styles.stopLabel, i + 1 === value && { color: colors.goldLight }]}>{l}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const STOP = 18;
const styles = StyleSheet.create({
  label: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text, marginBottom: spacing.md },
  trackWrap: { height: STOP + 12, justifyContent: 'center', marginHorizontal: STOP / 2 },
  track: { position: 'absolute', left: 0, right: 0, height: 4, borderRadius: 2, backgroundColor: 'rgba(246, 238, 247, 0.12)' },
  fill: { position: 'absolute', left: 0, height: 4, borderRadius: 2, backgroundColor: colors.gold },
  stops: { flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: -STOP / 2 },
  stopHit: { width: STOP + 12, height: STOP + 12, alignItems: 'center', justifyContent: 'center' },
  stop: { width: STOP, height: STOP, borderRadius: STOP / 2, borderWidth: 2, borderColor: 'rgba(246, 238, 247, 0.3)', backgroundColor: colors.bg },
  stopOn: { borderColor: colors.gold },
  stopCurrent: { backgroundColor: colors.gold, transform: [{ scale: 1.15 }] },
  labels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xs },
  stopLabel: { fontFamily: fonts.body, fontSize: 11, color: colors.muted, width: 52, textAlign: 'center', marginHorizontal: -8 },
});
