/** Owner: Ishika. Small building blocks for the Gap Coach plan views. */
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { colors, fonts, radius, spacing, type } from '@/theme';

import type { CoachTask, CoachWeek, PhaseName } from '../planEngine';
import type { Skill } from '../progress';

export const PHASE_COLOR: Record<PhaseName, string> = {
  Refresh: colors.gold,
  'Build portfolio': colors.rose,
  Launch: '#B9A7F2',
  'Stay ready': colors.rose,
};

/** Calm, rising progress bar (0-1). */
export function Bar({ value, color = colors.gold, height = 8 }: { value: number; color?: string; height?: number }) {
  const w = useSharedValue(0);
  useEffect(() => {
    w.value = withTiming(Math.max(0, Math.min(1, value)), { duration: 900, easing: Easing.out(Easing.cubic) });
  }, [value, w]);
  const fill = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return (
    <View style={[styles.track, { height, borderRadius: height / 2 }]}>
      <Animated.View style={[{ height, borderRadius: height / 2, backgroundColor: color }, fill]} />
    </View>
  );
}

export function SectionLabel({ children }: { children: string }) {
  return <Text style={styles.kicker}>{children}</Text>;
}

export function SkillBars({ skills }: { skills: Skill[] }) {
  if (!skills.length) return <Text style={type.bodyMuted}>Skills appear here once your plan is set up.</Text>;
  return (
    <View style={{ gap: spacing.md }}>
      {skills.map((s) => (
        <View key={s.id} style={{ gap: spacing.xs }}>
          <View style={styles.row}>
            <Text style={styles.skillName}>{s.name}</Text>
            <Text style={styles.meta}>{s.alreadyRefreshed ? 'Refreshed' : s.source === 'addOn' ? 'New tool' : 'Rebuilding'}</Text>
          </View>
          <Bar value={s.level / 100} color={s.source === 'addOn' ? colors.rose : colors.gold} height={6} />
        </View>
      ))}
    </View>
  );
}

export function PhaseBars({ phases }: { phases: { phase: PhaseName; done: number; total: number }[] }) {
  return (
    <View style={{ gap: spacing.md }}>
      {phases.map((p) => (
        <View key={p.phase} style={{ gap: spacing.xs }}>
          <View style={styles.row}>
            <Text style={styles.skillName}>{p.phase}</Text>
            <Text style={styles.meta}>
              {p.done} of {p.total} tasks
            </Text>
          </View>
          <Bar value={p.total ? p.done / p.total : 0} color={PHASE_COLOR[p.phase]} />
        </View>
      ))}
    </View>
  );
}

/** Horizontal week strip. The current week glows gold; tap any week to look inside. */
export function WeekTimeline({
  weeks,
  currentWeek,
  selected,
  onSelect,
  prefix = 'Week',
}: {
  weeks: CoachWeek[];
  currentWeek: number;
  selected: number;
  onSelect: (week: number) => void;
  prefix?: string;
}) {
  const ref = useRef<ScrollViewInstance>(null);
  useEffect(() => {
    // Bring the current week into view.
    const t = setTimeout(() => ref.current?.scrollTo({ x: Math.max(0, (currentWeek - 2) * 64), animated: true }), 250);
    return () => clearTimeout(t);
  }, [currentWeek]);

  return (
    <ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
      {weeks.map((w) => {
        const done = w.tasks.length > 0 && w.tasks.every((t) => t.done);
        const isCurrent = w.week === currentWeek;
        const isSelected = w.week === selected;
        return (
          <Pressable
            key={w.week}
            onPress={() => onSelect(w.week)}
            accessibilityRole="button"
            accessibilityLabel={`${prefix} ${w.week}, ${w.phase}${isCurrent ? ', this week' : ''}${done ? ', done' : ''}`}
            accessibilityState={{ selected: isSelected }}
            style={[
              styles.pill,
              { borderColor: isCurrent ? colors.gold : isSelected ? colors.muted : colors.glassBorder },
              isCurrent && styles.pillCurrent,
            ]}
          >
            <View style={[styles.phaseDot, { backgroundColor: PHASE_COLOR[w.phase] }]} />
            <Text style={[styles.pillNum, isCurrent && { color: colors.goldLight }]}>{w.week}</Text>
            {done ? (
              <Ionicons name="checkmark" size={12} color={colors.success} />
            ) : (
              <Text style={styles.pillSub}>{isCurrent ? 'now' : ' '}</Text>
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function TaskList({ tasks }: { tasks: CoachTask[] }) {
  return (
    <View style={{ gap: spacing.sm }}>
      {tasks.map((t) => (
        <View key={t.id} style={styles.task}>
          <Ionicons
            name={t.done ? 'checkmark-circle' : 'ellipse-outline'}
            size={18}
            color={t.done ? colors.success : colors.muted}
          />
          <Text style={[styles.taskTitle, t.done && styles.taskDone]}>{t.title}</Text>
          {t.minutes > 0 && <Text style={styles.meta}>{t.minutes} min</Text>}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { width: '100%', backgroundColor: 'rgba(246, 238, 247, 0.08)', overflow: 'hidden' },
  kicker: { fontFamily: fonts.bodyMedium, fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase', color: colors.muted, marginBottom: spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  skillName: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text },
  meta: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  strip: { gap: spacing.sm, paddingVertical: spacing.xs, paddingRight: spacing.lg },
  pill: {
    width: 56,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    gap: 2,
    backgroundColor: colors.glassFill,
  },
  pillCurrent: {
    backgroundColor: 'rgba(232, 201, 160, 0.14)',
    shadowColor: colors.gold,
    shadowOpacity: 0.45,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
  },
  phaseDot: { width: 6, height: 6, borderRadius: 3 },
  pillNum: { fontFamily: fonts.serif, fontSize: 22, color: colors.text },
  pillSub: { fontFamily: fonts.body, fontSize: 10, color: colors.gold, height: 13 },
  task: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  taskTitle: { flex: 1, fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.text },
  taskDone: { color: colors.muted, textDecorationLine: 'line-through' },
});
