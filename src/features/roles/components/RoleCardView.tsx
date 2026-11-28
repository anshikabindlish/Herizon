import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassCard } from '@/components/ui';
import { colors, fonts, radius, spacing } from '@/theme';

import { SKILL_GROUPS, type RoleCard } from '../roles';

interface Props {
  role: RoleCard;
  onBreak: boolean;
  selected: boolean;
  onSelect: () => void;
}

const FIT_TONE: Record<string, string> = {
  'Strong fit': colors.gold,
  'Good fit': colors.goldLight,
  'Adjacent path': colors.rose,
};

export function RoleCardView({ role, onBreak, selected, onSelect }: Props) {
  const tone = FIT_TONE[role.fit] ?? colors.gold;
  return (
    <GlassCard strong intensity={50} style={[styles.card, selected && styles.selected]}>
      <View style={styles.head}>
        <View style={[styles.fit, { borderColor: tone }]}>
          <Text style={[styles.fitText, { color: tone }]}>{role.fit}</Text>
        </View>
        {selected && <Text style={styles.target}>✓ Your target role</Text>}
      </View>
      <Text style={styles.title}>{role.title}</Text>

      <Text style={styles.label}>Why it fits</Text>
      <Text style={styles.body}>{role.whyItFits}</Text>

      {SKILL_GROUPS.map((g) => (
        <View key={g.id} style={{ marginTop: spacing.md }}>
          <Text style={styles.label}>
            <Text style={styles.symbol}>{g.symbol} </Text>
            {g.label}
          </Text>
          <View style={styles.chips}>
            {role.skills[g.id].map((s) => (
              <View key={s} style={[styles.chip, g.id === 'relevant' && styles.chipRelevant, g.id === 'learn' && styles.chipLearn]}>
                <Text style={styles.chipText}>{s}</Text>
              </View>
            ))}
          </View>
        </View>
      ))}

      <View style={styles.payRow}>
        <Text style={styles.label}>Pay</Text>
        <Text style={styles.pay}>{role.pay}</Text>
      </View>

      {onBreak && (
        <View style={styles.keepWarm}>
          <Text style={styles.keepWarmLabel}>Keep warm</Text>
          <Text style={styles.keepWarmText}>{role.keepWarm}</Text>
        </View>
      )}

      <Pressable
        onPress={onSelect}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        style={({ pressed }) => [styles.choose, selected && styles.chooseOn, pressed && { opacity: 0.85 }]}
      >
        <Text style={[styles.chooseText, selected && { color: colors.onGold }]}>
          {selected ? (onBreak ? 'Watching this role' : 'Target role') : onBreak ? 'Watch this role' : 'Make this my target role'}
        </Text>
      </Pressable>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  card: { flexGrow: 1, borderColor: 'rgba(232, 201, 160, 0.25)' },
  selected: { borderColor: colors.gold },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  fit: { borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: spacing.sm + 2, paddingVertical: 2 },
  fitText: { fontFamily: fonts.bodySemiBold, fontSize: 12 },
  target: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.goldLight },
  title: { fontFamily: fonts.serif, fontSize: 30, lineHeight: 34, color: colors.text, marginTop: spacing.sm },
  label: { fontFamily: fonts.bodySemiBold, fontSize: 11, letterSpacing: 0.5, textTransform: 'uppercase', color: colors.muted, marginTop: spacing.md },
  symbol: { color: colors.gold },
  body: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.text, marginTop: spacing.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs + 2, marginTop: spacing.xs + 2 },
  chip: { borderRadius: radius.pill, borderWidth: 1, borderColor: colors.glassBorder, paddingHorizontal: spacing.sm + 2, paddingVertical: 4 },
  chipRelevant: { backgroundColor: 'rgba(232, 201, 160, 0.14)', borderColor: 'rgba(232, 201, 160, 0.45)' },
  chipLearn: { borderStyle: 'dashed' },
  chipText: { fontFamily: fonts.body, fontSize: 13, color: colors.text },
  payRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  pay: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.muted },
  keepWarm: { marginTop: spacing.md, borderRadius: radius.md, padding: spacing.md, backgroundColor: 'rgba(243, 167, 191, 0.08)', borderWidth: 1, borderColor: 'rgba(243, 167, 191, 0.3)' },
  keepWarmLabel: { fontFamily: fonts.bodySemiBold, fontSize: 11, letterSpacing: 0.5, textTransform: 'uppercase', color: colors.rose },
  keepWarmText: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.text, marginTop: 2 },
  choose: { marginTop: spacing.lg, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.gold, paddingVertical: spacing.md, alignItems: 'center' },
  chooseOn: { backgroundColor: colors.gold },
  chooseText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.goldLight },
});
