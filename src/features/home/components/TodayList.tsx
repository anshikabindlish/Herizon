import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassCard } from '@/components/ui';
import type { PlanTask } from '@/state/types';
import { colors, fonts, spacing } from '@/theme';

interface Props {
  title?: string;
  items: PlanTask[];
  onToggle: (id: string) => void;
  footnote?: string;
}

/** "Today" checklist. No counts, no streaks: just what's next. */
export function TodayList({ title = 'Today', items, onToggle, footnote }: Props) {
  return (
    <GlassCard>
      <Text style={styles.h}>{title}</Text>
      <View style={{ marginTop: spacing.sm }}>
        {items.map((t) => (
          <Pressable
            key={t.id}
            onPress={() => onToggle(t.id)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: t.done }}
            aria-checked={t.done}
            accessibilityLabel={t.title}
            style={styles.row}
          >
            <View style={[styles.box, t.done && styles.boxDone]}>{t.done && <Text style={styles.tick}>✓</Text>}</View>
            <Text style={[styles.label, t.done && styles.labelDone]}>{t.title}</Text>
          </Pressable>
        ))}
      </View>
      {footnote ? <Text style={styles.foot}>{footnote}</Text> : null}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  h: { fontFamily: fonts.serif, fontSize: 24, color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm + 2 },
  box: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: 'rgba(232, 201, 160, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxDone: { backgroundColor: colors.gold, borderColor: colors.gold },
  tick: { color: colors.onGold, fontFamily: fonts.bodySemiBold, fontSize: 14, lineHeight: 16 },
  label: { flex: 1, fontFamily: fonts.body, fontSize: 15, color: colors.text },
  labelDone: { color: colors.muted, textDecorationLine: 'line-through' },
  foot: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, marginTop: spacing.sm },
});
