/** Owner: Ishika. Temporary Today / Interview prep views (Gap Coach part 1 of 3). */
import { StyleSheet, Text, View } from 'react-native';

import { GlassCard } from '@/components/ui';
import { useGapStatus, usePlan } from '@/state/store';
import { colors, fonts, spacing, type } from '@/theme';

import { asCoachTasks } from '../planEngine';
import { useStreak } from '../progressStore';
import { SectionLabel, TaskList } from './PlanParts';

export function TodayPlaceholder({ notice }: { notice: string | null }) {
  const plan = usePlan();
  const streak = useStreak();
  const onBreak = useGapStatus() === 'onBreak';
  const tasks = asCoachTasks(plan.today);
  return (
    <View style={{ gap: spacing.lg }}>
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      <GlassCard>
        <SectionLabel>{onBreak ? 'Today · about 15 minutes' : 'Today'}</SectionLabel>
        <TaskList tasks={tasks} />
        <Text style={[type.caption, { marginTop: spacing.md }]}>
          Streak: {streak.current} day{streak.current === 1 ? '' : 's'} · rest days count too
        </Text>
      </GlassCard>
      <Text style={type.caption}>Practice sessions with Grace, your coach, arrive in the next update.</Text>
    </View>
  );
}

export function InterviewPrepPlaceholder() {
  const onBreak = useGapStatus() === 'onBreak';
  return (
    <GlassCard>
      <SectionLabel>Interview prep</SectionLabel>
      <Text style={type.body}>
        {onBreak
          ? 'Early, no-pressure drafts of your gap story. Interview Sprint opens if you book an interview.'
          : 'Gap Story Coach, behavioural questions with STAR from your break, and technical QA questions.'}
      </Text>
      <Text style={[type.caption, { marginTop: spacing.md }]}>Coming in the next update.</Text>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  notice: { fontFamily: fonts.body, fontSize: 13, color: colors.goldLight },
});
