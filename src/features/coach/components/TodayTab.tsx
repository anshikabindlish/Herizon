/** Owner: Ishika. Today: 3 tasks from the loop (or the sprint's day), the streak, and the daily refresh. */
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassCard } from '@/components/ui';
import { useGapStatus, usePlan } from '@/state/store';
import { colors, fonts, radius, spacing, type } from '@/theme';

import { daysBetween, todayISO } from '../dates';
import { asCoachTasks, sprintActiveOn, type CoachTask } from '../planEngine';
import { useProgressStore } from '../progressStore';
import { useCoachActions } from '../useCoachActions';
import { Celebration } from './Celebration';
import { SectionLabel } from './PlanParts';
import { RestDayButton, StreakSummary, WeekStrip } from './Streak';

const SLOT_LABEL: Record<NonNullable<CoachTask['slot']>, string> = {
  refresh: 'Refresh',
  rep: 'Practice rep',
  plan: 'From your plan',
  sprint: 'Interview Sprint',
};

export function TodayTab({ onOpenPrep }: { onOpenPrep: () => void }) {
  const plan = usePlan();
  const onBreak = useGapStatus() === 'onBreak';
  const sprint = useProgressStore((s) => s.sprint);
  const lastRollover = useProgressStore((s) => s.lastRollover);
  const { tickTask, takeRestDay } = useCoachActions();

  const today = todayISO();
  const tasks = asCoachTasks(plan.today).filter((t) => t.date === today);
  const allDone = tasks.length > 0 && tasks.every((t) => t.done);
  const left = tasks.filter((t) => !t.done).length;
  const minutes = tasks.reduce((n, t) => n + t.minutes, 0);
  const sprintOn = sprintActiveOn(sprint, today);
  const moved = lastRollover?.date === today ? lastRollover.count : 0;

  return (
    <View style={{ gap: spacing.lg }}>
      {moved > 0 && (
        <Text style={styles.notice}>
          We moved {moved} task{moved === 1 ? '' : 's'} from yesterday to today. No rush.
        </Text>
      )}

      {sprintOn && sprint && (
        <Pressable onPress={onOpenPrep} accessibilityRole="button">
          <GlassCard strong style={{ borderColor: colors.gold }}>
            <Text style={styles.sprintKicker}>Interview Sprint</Text>
            <Text style={styles.sprintTitle}>
              {sprint.role}
              {sprint.company ? ` · ${sprint.company}` : ''}
            </Text>
            <Text style={type.bodyMuted}>
              {daysBetween(today, sprint.date) === 0
                ? 'Interview day. You are ready for this.'
                : `${daysBetween(today, sprint.date)} day${daysBetween(today, sprint.date) === 1 ? '' : 's'} to go. Today follows your sprint plan.`}
            </Text>
          </GlassCard>
        </Pressable>
      )}

      <GlassCard>
        <View style={styles.headRow}>
          <SectionLabel>{sprintOn ? 'Today · sprint day' : onBreak ? (tasks.length > 1 ? 'Today · about 15 minutes' : 'Today · a light day') : 'Today'}</SectionLabel>
          <Text style={styles.meta}>{minutes} min</Text>
        </View>
        {tasks.length === 0 ? (
          <Text style={type.bodyMuted}>Setting up today…</Text>
        ) : (
          <View style={{ gap: spacing.sm }}>
            {tasks.map((t) => (
              <Pressable
                key={t.id}
                onPress={() => tickTask(t.id)}
                disabled={t.done}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: t.done }}
                style={({ pressed }) => [styles.task, t.done && styles.taskDone, pressed && { opacity: 0.85 }]}
              >
                <Ionicons
                  name={t.done ? 'checkmark-circle' : 'ellipse-outline'}
                  size={24}
                  color={t.done ? colors.gold : colors.muted}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.slot}>{SLOT_LABEL[t.slot ?? 'plan']}</Text>
                  <Text style={[styles.taskTitle, t.done && styles.taskTitleDone]}>{t.title}</Text>
                </View>
                {t.minutes > 0 && <Text style={styles.meta}>{t.minutes} min</Text>}
              </Pressable>
            ))}
          </View>
        )}
        {!allDone && left > 0 && (
          <Text style={[type.caption, { marginTop: spacing.md }]}>Anything left simply moves to tomorrow. No rush.</Text>
        )}
      </GlassCard>

      {allDone && <Celebration onBreak={onBreak} />}

      <GlassCard>
        <StreakSummary />
        <WeekStrip />
        <RestDayButton onRest={takeRestDay} />
      </GlassCard>

      <Pressable onPress={() => router.push('/grow/refresh')} accessibilityRole="button">
        <GlassCard>
          <View style={styles.linkRow}>
            <View style={styles.linkIcon}>
              <Ionicons name="sparkles" size={18} color={colors.gold} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.linkTitle}>Daily refresh</Text>
              <Text style={type.caption}>One question, about 2 minutes · your calendar and skills</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </View>
        </GlassCard>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  headRow: { flexDirection: 'row', justifyContent: 'space-between' },
  meta: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  task: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: 'rgba(20, 11, 28, 0.35)',
  },
  taskDone: { borderColor: 'rgba(232, 201, 160, 0.35)', backgroundColor: 'rgba(232, 201, 160, 0.07)' },
  slot: { fontFamily: fonts.bodyMedium, fontSize: 11, letterSpacing: 0.6, color: colors.gold, textTransform: 'uppercase' },
  taskTitle: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: colors.text },
  taskTitleDone: { color: colors.muted },
  sprintKicker: { fontFamily: fonts.bodyMedium, fontSize: 12, letterSpacing: 1, color: colors.gold, textTransform: 'uppercase' },
  sprintTitle: { fontFamily: fonts.serif, fontSize: 24, color: colors.text, marginVertical: spacing.xs },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  linkIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(232, 201, 160, 0.12)',
  },
  linkTitle: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.text },
});
