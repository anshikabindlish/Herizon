import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { Chip, GlassCard } from '@/components/ui';
import { meeraRoles } from '@/data/meera';
import type { MyTerms } from '@/state/types';
import { colors, fonts, radius, spacing } from '@/theme';

import { Kicker } from './TermFaces';

interface Props {
  terms: MyTerms;
  onChange: (patch: Partial<MyTerms>) => void;
}

function Input({ label, value, onCommit }: { label: string; value: string; onCommit: (v: string) => void }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return (
    <View style={{ gap: 4 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={text}
        onChangeText={setText}
        onBlur={() => text.trim() && text !== value && onCommit(text.trim())}
        onSubmitEditing={() => text.trim() && onCommit(text.trim())}
        style={styles.input}
        placeholderTextColor="rgba(181, 169, 198,0.5)"
        accessibilityLabel={label}
        selectionColor={colors.gold}
      />
    </View>
  );
}

/** Fill in / edit her terms (works in both modes). */
export function TermsEditor({ terms, onChange }: Props) {
  const toggleRole = (title: string) => {
    const has = terms.targetRoles.includes(title);
    const next = has ? terms.targetRoles.filter((r) => r !== title) : [...terms.targetRoles, title];
    if (next.length) onChange({ targetRoles: next });
  };
  const must = [...terms.mustHaves, '', '', '', '', ''].slice(0, 5);
  return (
    <GlassCard>
      <Kicker>Edit my terms</Kicker>
      <Text style={[styles.label, { marginTop: spacing.md }]}>Target roles</Text>
      <View style={styles.chips}>
        {meeraRoles.map((r) => (
          <Chip key={r.id} label={r.title} selected={terms.targetRoles.includes(r.title)} onPress={() => toggleRole(r.title)} />
        ))}
      </View>
      <View style={{ gap: spacing.md, marginTop: spacing.md }}>
        <Input label="Hours" value={terms.hours} onCommit={(hours) => onChange({ hours })} />
        <Input label="Location" value={terms.location} onCommit={(location) => onChange({ location })} />
        <Text style={styles.label}>Pay</Text>
        <Text style={styles.pay}>[placeholder] · ranges are added once agreed</Text>
        <Text style={styles.label}>Your 5 must-haves</Text>
        {must.map((m, i) => (
          <Input
            key={i}
            label={`Must-have ${i + 1}`}
            value={m}
            onCommit={(v) => {
              const next = [...must];
              next[i] = v;
              onChange({ mustHaves: next.filter(Boolean) });
            }}
          />
        ))}
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  label: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  input: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: 'rgba(18, 14, 34, 0.45)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.text,
  },
  pay: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, marginTop: -spacing.sm },
});
