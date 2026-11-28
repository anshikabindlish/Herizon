import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Chip } from '@/components/ui';
import { colors, fonts, radius, spacing } from '@/theme';

import { formatTime } from '../planner';

interface Props {
  hour: number;
  minute: number;
  onChange: (hour: number, minute: number) => void;
}

const MINUTES = [0, 15, 30, 45];

/** Hour stepper + quarter-hour chips. */
export function TimePicker({ hour, minute, onChange }: Props) {
  const step = (d: number) => onChange((hour + d + 24) % 24, minute);
  return (
    <View style={{ gap: spacing.md }}>
      <View style={styles.row}>
        <Pressable onPress={() => step(-1)} accessibilityRole="button" accessibilityLabel="Earlier" style={styles.step}>
          <Text style={styles.stepText}>−</Text>
        </Pressable>
        <Text style={styles.time} accessibilityLiveRegion="polite">{formatTime(hour, minute)}</Text>
        <Pressable onPress={() => step(1)} accessibilityRole="button" accessibilityLabel="Later" style={styles.step}>
          <Text style={styles.stepText}>+</Text>
        </Pressable>
      </View>
      <View style={styles.chips}>
        {MINUTES.map((m) => (
          <Chip key={m} label={`:${String(m).padStart(2, '0')}`} selected={m === minute} onPress={() => onChange(hour, m)} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  step: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.glassFill,
  },
  stepText: { fontFamily: fonts.bodyMedium, fontSize: 22, color: colors.goldLight, lineHeight: 26 },
  time: { fontFamily: fonts.serif, fontSize: 40, color: colors.text },
  chips: { flexDirection: 'row', gap: spacing.sm, justifyContent: 'center' },
});
