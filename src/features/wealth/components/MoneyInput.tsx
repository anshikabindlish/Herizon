import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, fonts, radius, spacing } from '@/theme';

interface Props {
  label: string;
  value: number;
  onChange: (n: number) => void;
  suffix?: string;
}

/** Editable whole-dollar input. Commits only valid non-negative numbers. */
export function MoneyInput({ label, value, onChange, suffix }: Props) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.field}>
        <Text style={styles.dollar}>$</Text>
        <TextInput
          value={text}
          onChangeText={(t) => {
            const clean = t.replace(/[^0-9]/g, '').slice(0, 7);
            setText(clean);
            if (clean !== '') onChange(Number(clean));
          }}
          onBlur={() => text === '' && setText(String(value))}
          keyboardType="number-pad"
          inputMode="numeric"
          accessibilityLabel={label}
          style={styles.input}
          selectionColor={colors.gold}
        />
        {suffix ? <Text style={styles.suffix}>{suffix}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, gap: spacing.xs },
  label: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: 'rgba(20, 11, 28, 0.45)',
    paddingHorizontal: spacing.md,
  },
  dollar: { fontFamily: fonts.bodyMedium, color: colors.gold, fontSize: 16 },
  input: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.bodySemiBold,
    color: colors.text,
    fontSize: 16,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.xs,
    outlineStyle: 'none',
  } as object,
  suffix: { fontFamily: fonts.body, color: colors.muted, fontSize: 12 },
});
