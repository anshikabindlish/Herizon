import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radius, spacing } from '@/theme';

interface Props {
  value: number;
  min?: number;
  max?: number;
  onChange: (v: number) => void;
  format: (v: number) => string;
  accessibilityLabel?: string;
}

/** − value + control. */
export function Stepper({ value, min = 0, max = 15, onChange, format, accessibilityLabel }: Props) {
  const btn = (label: string, next: number, disabled: boolean, a11y: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      disabled={disabled}
      onPress={() => onChange(next)}
      hitSlop={6}
      style={({ pressed }) => [styles.btn, pressed && { opacity: 0.7 }, disabled && { opacity: 0.35 }]}
    >
      <Text style={styles.btnText}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={styles.row} accessibilityLabel={accessibilityLabel} accessibilityValue={{ text: format(value) }}>
      {btn('−', value - 1, value <= min, 'Less')}
      <Text style={styles.value}>{format(value)}</Text>
      {btn('+', value + 1, value >= max, 'More')}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  btn: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.glassFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { fontFamily: fonts.bodyMedium, fontSize: 22, color: colors.gold, lineHeight: 26 },
  value: { flex: 1, textAlign: 'center', fontFamily: fonts.serif, fontSize: 26, color: colors.text },
});
