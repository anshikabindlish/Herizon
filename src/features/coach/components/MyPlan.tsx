/** Owner: Ishika. "My plan": the 12-week return plan, or the stay-ready month when she's on a break. */
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { GlassCard } from '@/components/ui';
import { usePlan, useProfile } from '@/state/store';
import { colors, fonts, spacing, type } from '@/theme';

import { addDays, monthName, todayISO, weekday } from '../dates';
import { asCoachWeeks, phaseProgress, returnCountdown, sessionsPerWeek } from '../planEngine';
import { useMarketSignals } from '../marketSignals';
import { useProgressStore, useSkills } from '../progressStore';
import { WhyThisOrder } from './WhyThisOrder';
import { PhaseBars, PHASE_COLOR, SectionLabel, SkillBars, TaskList, WeekTimeline } from './PlanParts';

export function MyPlan() {
  const profile = useProfile();
  const plan = usePlan();
  return profile.gapStatus === 'onBreak' || plan.mode === 'stayReady' ? <StayReadyMonth /> : <ReturnPlan />;
}

function useSelectedWeek(currentWeek: number) {
  const [selected, setSelected] = useState(currentWeek);
  useEffect(() => setSelected(currentWeek), [currentWeek]);
  return [selected, setSelected] as const;
}

function ReturnPlan() {
  const plan = usePlan();
  const skills = useSkills();
  const { signals, demand } = useMarketSignals(useProfile().targetRoleId);
  const weeks = asCoachWeeks(plan.weeks);
  const [selected, setSelected] = useSelectedWeek(plan.currentWeek);
  const week = weeks.find((w) => w.week === selected);
  const phases = useMemo(() => phaseProgress(plan), [plan]);

  if (!weeks.length || !week) return <Text style={type.bodyMuted}>Setting up your plan…</Text>;

  return (
    <View style={styles.stack}>
      <View>
        <Text style={styles.big}>
          Week {plan.currentWeek} <Text style={styles.bigMuted}>of {weeks.length}</Text>
        </Text>
        <Text style={type.bodyMuted}>
          {weeks.find((w) => w.week === plan.currentWeek)?.phase} phase · anything unfinished simply moves forward
        </Text>
      </View>

      <WeekTimeline weeks={weeks} currentWeek={plan.currentWeek} selected={selected} onSelect={setSelected} />

      <GlassCard strong={selected === plan.currentWeek}>
        <Text style={[styles.phaseTag, { color: PHASE_COLOR[week.phase] }]}>
          Week {week.week} · {week.phase}
          {week.week === plan.currentWeek ? ' · this week' : ''}
        </Text>
        <Text style={styles.milestone}>{week.milestone}</Text>
        <TaskList tasks={week.tasks} />
      </GlassCard>

      <WhyThisOrder signals={signals} demand={demand} skills={skills} onBreak={false} />

      <GlassCard>
        <SectionLabel>Phases</SectionLabel>
        <PhaseBars phases={phases} />
      </GlassCard>

      <GlassCard>
        <SectionLabel>Skills you're rebuilding</SectionLabel>
        <SkillBars skills={skills} />
      </GlassCard>
    </View>
  );
}

function StayReadyMonth() {
  const plan = usePlan();
  const profile = useProfile();
  const skills = useSkills();
  const sessions = useProgressStore((s) => s.sessions);
  const { signals, demand } = useMarketSignals(profile.targetRoleId);
  const weeks = asCoachWeeks(plan.weeks);
  const [selected, setSelected] = useSelectedWeek(plan.currentWeek);
  const week = weeks.find((w) => w.week === selected);

  const today = todayISO();
  const monday = addDays(today, -((weekday(today) + 6) % 7));
  const thisWeek = sessions.filter((s) => s.date >= monday && s.date <= today).length;
  const perWeek = sessionsPerWeek(profile.stayReadyPace);
  const countdown = returnCountdown(profile.expectedReturn);
  const paceLabel = profile.stayReadyPace === 'steady' ? 'Steady: 15 min daily' : 'Light: 15 min, 3x a week';

  if (!weeks.length || !week) return <Text style={type.bodyMuted}>Setting up your stay-ready plan…</Text>;

  return (
    <View style={styles.stack}>
      <GlassCard strong>
        <SectionLabel>Your stay-ready plan</SectionLabel>
        <Text style={styles.milestone}>{paceLabel}</Text>
        <Text style={type.bodyMuted}>
          No end date. {countdown ? `${countdown}, whenever you're ready.` : 'Return whenever you are ready.'}
        </Text>
      </GlassCard>

      <GlassCard>
        <SectionLabel>{`${monthName(today)} at a glance`}</SectionLabel>
        <View style={styles.monthRow}>
          <Text style={styles.big}>{plan.keepWarmSessionsThisMonth}</Text>
          <Text style={[type.bodyMuted, { flex: 1 }]}>
            keep-warm session{plan.keepWarmSessionsThisMonth === 1 ? '' : 's'} this month
          </Text>
        </View>
        <View style={styles.dots} accessibilityLabel={`${Math.min(thisWeek, perWeek)} of ${perWeek} sessions this week`}>
          {Array.from({ length: perWeek }, (_, i) => (
            <View key={i} style={[styles.dot, i < thisWeek && styles.dotOn]} />
          ))}
          <Text style={[type.caption, { marginLeft: spacing.sm }]}>this week · every session counts, rest counts too</Text>
        </View>
      </GlassCard>

      <WeekTimeline weeks={weeks} currentWeek={plan.currentWeek} selected={selected} onSelect={setSelected} />

      <GlassCard strong={selected === plan.currentWeek}>
        <Text style={[styles.phaseTag, { color: colors.rose }]}>
          {monthName(today)} · week {week.week}
          {week.week === plan.currentWeek ? ' · this week' : ''}
        </Text>
        <Text style={styles.milestone}>{week.milestone}</Text>
        <TaskList tasks={week.tasks} />
      </GlassCard>

      <WhyThisOrder signals={signals} demand={demand} skills={skills} onBreak />

      <GlassCard>
        <SectionLabel>Skills you're keeping warm</SectionLabel>
        <SkillBars skills={skills} />
      </GlassCard>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.lg },
  big: { fontFamily: fonts.serif, fontSize: 34, lineHeight: 38, color: colors.text },
  bigMuted: { fontFamily: fonts.serifItalic, color: colors.gold },
  phaseTag: { fontFamily: fonts.bodyMedium, fontSize: 12, letterSpacing: 0.4, marginBottom: spacing.xs },
  milestone: { fontFamily: fonts.serif, fontSize: 22, lineHeight: 27, color: colors.text, marginBottom: spacing.md },
  monthRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  dots: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: spacing.md },
  dot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1, borderColor: colors.rose },
  dotOn: { backgroundColor: colors.rose },
});
