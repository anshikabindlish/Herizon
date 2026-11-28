import { forwardRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { GlassCard } from '@/components/ui';
import { useActions, useProfile } from '@/state/store';
import { colors, fonts, radius, spacing } from '@/theme';

/** "Log something from this week": writes to profile.breakActivities. */
export const QuickLog = forwardRef<ComponentRef<typeof TextInput>>(function QuickLog(_, ref) {
  const { logBreakActivity } = useActions();
  const { breakActivities } = useProfile();
  const [text, setText] = useState('');
  const [saved, setSaved] = useState<string | null>(null);
  const recent = [...(breakActivities ?? [])].reverse().slice(0, 3);

  const save = () => {
    const v = text.trim();
    if (!v) return;
    logBreakActivity(v);
    setText('');
    setSaved(v);
    setTimeout(() => setSaved(null), 3500);
  };

  return (
    <GlassCard>
      <Text style={styles.h}>Log something from this week</Text>
      <Text style={styles.sub}>Caring, organising, volunteering, learning: it all counts.</Text>
      <View style={styles.row}>
        <TextInput
          ref={ref}
          value={text}
          onChangeText={setText}
          onSubmitEditing={save}
          placeholder="e.g. Organised the school fundraiser"
          placeholderTextColor="rgba(201, 187, 214, 0.55)"
          returnKeyType="done"
          style={styles.input}
          accessibilityLabel="Something you did this week"
          selectionColor={colors.gold}
        />
        <Pressable onPress={save} accessibilityRole="button" disabled={!text.trim()} style={[styles.add, !text.trim() && { opacity: 0.45 }]}>
          <Text style={styles.addText}>Add</Text>
        </Pressable>
      </View>
      {saved && (
        <Animated.Text entering={FadeInDown} style={styles.saved}>
          Logged. It counts, and it's on your Professional DNA.
        </Animated.Text>
      )}
      {recent.length > 0 && (
        <Animated.View entering={FadeIn} style={{ marginTop: spacing.md, gap: spacing.xs }}>
          {recent.map((a, i) => (
            <Text key={`${a.loggedAt}-${i}`} style={styles.item} numberOfLines={1}>
              ·  {a.activity}
              {a.skill ? <Text style={{ color: colors.gold }}>  →  {a.skill}</Text> : null}
            </Text>
          ))}
        </Animated.View>
      )}
    </GlassCard>
  );
});

const styles = StyleSheet.create({
  h: { fontFamily: fonts.serif, fontSize: 22, color: colors.text },
  sub: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginTop: 2 },
  row: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  input: {
    flex: 1,
    minWidth: 0,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: 'rgba(20, 11, 28, 0.45)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.text,
  },
  add: { borderRadius: radius.md, backgroundColor: colors.gold, paddingHorizontal: spacing.lg, justifyContent: 'center' },
  addText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.onGold },
  saved: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.goldLight, marginTop: spacing.sm },
  item: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
});
