/**
 * Owner: Ishika. Interview prep tab: Interview Sprint ("I have an interview on [date] for [role]").
 * Company is optional and typed by her; the app never states facts about it.
 * Gap Story Coach and question practice arrive in part 3.
 */
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Chip, GlassCard, PrimaryButton } from '@/components/ui';
import { meeraRoles } from '@/data/meera';
import { useGapStatus, useProfile } from '@/state/store';
import type { Timeline } from '@/state/types';
import { colors, fonts, radius, spacing, type } from '@/theme';

import { addDays, daysBetween, parseISODate, todayISO } from '../dates';
import { sprintDays, sprintStart, type SprintDay } from '../planEngine';
import { useProgressStore } from '../progressStore';
import { useCoachActions } from '../useCoachActions';
import { SectionLabel, TaskList } from './PlanParts';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function dayLabel(date: string, today = todayISO()) {
  const diff = daysBetween(today, date);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  const d = parseISODate(date);
  return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function InterviewPrep() {
  const sprint = useProgressStore((s) => s.sprint);
  const today = todayISO();
  if (!sprint) return <SprintSetup />;
  if (today >= sprint.date) return <AfterSprint />;
  return <SprintPlan />;
}

function SprintSetup() {
  const profile = useProfile();
  const onBreak = useGapStatus() === 'onBreak';
  const { startSprint } = useCoachActions();
  const today = todayISO();
  const defaultRole = meeraRoles.find((r) => r.id === profile.targetRoleId)?.title ?? '';
  const [date, setDate] = useState(addDays(today, 5));
  const [role, setRole] = useState<string>(defaultRole);
  const [company, setCompany] = useState('');
  const dates = Array.from({ length: 15 }, (_, i) => addDays(today, i));

  return (
    <View style={{ gap: spacing.lg }}>
      <GlassCard strong>
        <SectionLabel>Interview Sprint</SectionLabel>
        <Text style={styles.lede}>
          {onBreak
            ? 'Booked an interview while on your break? A short sprint gets you ready, then you decide what comes next.'
            : 'Got an interview booked? We will build a calm, day-by-day plan up to the day.'}
        </Text>

        <Text style={styles.label}>I have an interview on</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {dates.map((d) => (
            <Chip key={d} label={dayLabel(d, today)} selected={d === date} onPress={() => setDate(d)} />
          ))}
        </ScrollView>

        <Text style={styles.label}>for the role</Text>
        <View style={styles.wrapRow}>
          {meeraRoles.map((r) => (
            <Chip key={r.id} label={r.title} selected={role === r.title} onPress={() => setRole(r.title)} />
          ))}
        </View>
        <TextInput
          value={role}
          onChangeText={setRole}
          placeholder="Or type the role"
          placeholderTextColor={colors.muted}
          style={styles.input}
          accessibilityLabel="Role"
        />

        <Text style={styles.label}>Company (optional)</Text>
        <TextInput
          value={company}
          onChangeText={setCompany}
          placeholder="Type it yourself, if you like"
          placeholderTextColor={colors.muted}
          style={styles.input}
          accessibilityLabel="Company, optional"
        />
        <Text style={[type.caption, { marginTop: spacing.xs }]}>
          We never look anything up or state facts about a company. The research task is yours, in your own notes.
        </Text>

        <PrimaryButton
          label="Build my sprint"
          disabled={!role.trim()}
          onPress={() => startSprint({ date, role: role.trim(), company })}
          style={{ marginTop: spacing.lg }}
        />
      </GlassCard>

      <GlassCard>
        <SectionLabel>Coming next</SectionLabel>
        <Text style={type.bodyMuted}>Gap Story Coach with feedback, STAR practice and technical questions.</Text>
      </GlassCard>
    </View>
  );
}

function SprintPlan() {
  const sprint = useProgressStore((s) => s.sprint)!;
  const { endSprint } = useCoachActions();
  const today = todayISO();
  const days = sprintDays(sprint);
  const daysToGo = daysBetween(today, sprint.date);
  const starts = sprintStart(sprint);

  return (
    <View style={{ gap: spacing.lg }}>
      <GlassCard strong>
        <SectionLabel>Interview Sprint</SectionLabel>
        <Text style={styles.sprintTitle}>
          {sprint.role}
          {sprint.company ? ` · ${sprint.company}` : ''}
        </Text>
        <Text style={type.bodyMuted}>
          {dayLabel(sprint.date, today)} · {daysToGo} day{daysToGo === 1 ? '' : 's'} to go.{' '}
          {today >= starts ? 'Your Today list follows this plan until then.' : `The sprint starts ${dayLabel(starts, today)}.`}
        </Text>
      </GlassCard>

      {days.map((d) => (
        <SprintDayCard key={d.date} day={d} isToday={d.date === today} />
      ))}

      <Text style={styles.cancel} onPress={endSprint} accessibilityRole="button">
        Plans changed? End the sprint
      </Text>
    </View>
  );
}

function SprintDayCard({ day, isToday }: { day: SprintDay; isToday: boolean }) {
  const title = day.type === 'rest' ? 'Rest day' : day.type === 'interview' ? 'Interview day' : 'Prep day';
  return (
    <GlassCard strong={isToday} style={isToday ? { borderColor: colors.gold } : undefined}>
      <Text style={[styles.dayTag, { color: day.type === 'rest' ? colors.rose : colors.gold }]}>
        {dayLabel(day.date)} · {title}
        {isToday ? ' · today' : ''}
      </Text>
      <TaskList tasks={day.tasks.map((t, i) => ({ ...t, id: `${day.date}-${i}`, done: false }))} />
    </GlassCard>
  );
}

const TIMELINES: { id: Timeline; label: string }[] = [
  { id: 'asap', label: 'As soon as possible' },
  { id: 'upskill3', label: 'Upskill ~3 months' },
  { id: 'retrain6', label: 'Retrain 6+ months' },
];

function AfterSprint() {
  const sprint = useProgressStore((s) => s.sprint)!;
  const onBreak = useGapStatus() === 'onBreak';
  const { endSprint, switchToReturning } = useCoachActions();
  const [asking, setAsking] = useState(false);
  const [timeline, setTimeline] = useState<Timeline>('upskill3');
  const isToday = sprint.date === todayISO();

  return (
    <View style={{ gap: spacing.lg }}>
      <GlassCard strong>
        <SectionLabel>{isToday ? 'Interview day' : 'Sprint complete'}</SectionLabel>
        <Text style={styles.sprintTitle}>{isToday ? 'You prepared for this.' : 'However it went, you showed up.'}</Text>
        <Text style={type.bodyMuted}>
          {isToday
            ? `One slow breath, then your gap story once. Good luck with the ${sprint.role} interview.`
            : 'Every rep you did is still yours, whatever comes next.'}
        </Text>
      </GlassCard>

      {onBreak ? (
        <GlassCard>
          <SectionLabel>What next?</SectionLabel>
          {!asking ? (
            <>
              <Text style={styles.lede}>Ready to switch to returning? Your logged skills and keep-warm progress all come with you.</Text>
              <PrimaryButton label="Yes, I'm ready to return" onPress={() => setAsking(true)} style={{ marginTop: spacing.lg }} />
              <Text style={styles.cancel} onPress={endSprint} accessibilityRole="button">
                Not yet, keep staying ready
              </Text>
            </>
          ) : (
            <>
              <Text style={styles.lede}>How would you like to return?</Text>
              <View style={[styles.wrapRow, { marginTop: spacing.md }]}>
                {TIMELINES.map((t) => (
                  <Chip key={t.id} label={t.label} selected={timeline === t.id} onPress={() => setTimeline(t.id)} />
                ))}
              </View>
              <PrimaryButton label="Build my return plan" onPress={() => switchToReturning(timeline)} style={{ marginTop: spacing.lg }} />
            </>
          )}
        </GlassCard>
      ) : (
        <PrimaryButton label={isToday ? 'Done for today' : 'Back to my plan'} onPress={endSprint} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  lede: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.text },
  label: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.muted, marginTop: spacing.lg, marginBottom: spacing.sm },
  chipRow: { gap: spacing.sm, paddingRight: spacing.lg },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  input: {
    marginTop: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: 'rgba(20, 11, 28, 0.45)',
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 15,
  },
  sprintTitle: { fontFamily: fonts.serif, fontSize: 26, lineHeight: 30, color: colors.text, marginBottom: spacing.xs },
  dayTag: { fontFamily: fonts.bodyMedium, fontSize: 12, letterSpacing: 0.4, marginBottom: spacing.md },
  cancel: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.muted, textAlign: 'center', marginTop: spacing.md },
});
