/**
 * 3 · Goals & timeline. Adapts to gapStatus:
 *   returning (or ?mode=return from Home's "I'm ready to return"): timeline -> profile.timeline
 *   onBreak: stay-ready pace -> profile.stayReadyPace, optional target month (local only: no store field yet)
 * Both: directions + work styles. Goals only writes the profile; the coach builds the plan.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';

import { Chip, GlassCard, PrimaryButton, Screen, SerifHeadline } from '@/components/ui';
import { useActions, useGapStatus, useProfile, type StayReadyPace, type Timeline } from '@/state/store';
import { colors, fonts, radius, spacing, type } from '@/theme';

import { RiseIn, SectionLabel, SelectCard, StepHeader } from './components';
import { DIRECTIONS, nextMonths, PACES, planPhases, TIMELINES, TIMELINE_WEEKS, toggle, WORK_STYLES } from './options';

const layout = LinearTransition.springify().damping(18);
const PHASE_COLORS = [colors.gold, '#EDB8AF', colors.rose];

export function GoalsScreen() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const switching = mode === 'return';
  const gapStatus = useGapStatus();
  const profile = useProfile();
  const { updateProfile, switchToReturning } = useActions();

  const returning = switching || gapStatus !== 'onBreak';

  // Home's useStartReturn already switches, but make the URL alone enough too.
  useEffect(() => {
    if (switching && gapStatus !== 'returning') switchToReturning();
  }, [switching, gapStatus, switchToReturning]);

  const [timeline, setTimeline] = useState<Timeline | null>(profile.timeline);
  const [pace, setPace] = useState<StayReadyPace | null>(profile.stayReadyPace);
  const [knowsMonth, setKnowsMonth] = useState(false);
  const [targetMonth, setTargetMonth] = useState<string | null>(null);
  const [directions, setDirections] = useState<string[]>(profile.directions);
  const [workStyles, setWorkStyles] = useState<string[]>(profile.workStyles);

  const months = useMemo(() => nextMonths(12), []);
  const monthLabel = months.find((m) => m.value === targetMonth)?.label;

  const headline = switching
    ? { text: "Ready when you are. What's your timeline?", accent: 'timeline' }
    : returning
      ? { text: 'What does your return look like?', accent: 'return' }
      : { text: 'Stay ready, at your pace', accent: 'your pace' };

  const canContinue = returning ? timeline != null : pace != null;

  function onContinue() {
    if (returning) updateProfile({ timeline, directions, workStyles });
    else updateProfile({ stayReadyPace: pace, directions, workStyles });

    if (switching) router.replace('/home');
    else router.push('/worth/dna');
  }

  return (
    <Screen>
      <StepHeader step={switching ? undefined : 3} showBadge fallbackHref={switching ? '/home' : '/onboarding/intake'} />

      <RiseIn>
        <SerifHeadline text={headline.text} accent={headline.accent} />
      </RiseIn>

      {/* ---- Timeline (returning) or pace (onBreak) ---- */}
      <View style={styles.cards}>
        {returning
          ? TIMELINES.map((t, i) => (
              <RiseIn key={t.value} delay={80 + i * 80}>
                <SelectCard
                  title={t.title}
                  subtitle={t.subtitle}
                  selected={timeline === t.value}
                  dimmed={timeline != null && timeline !== t.value}
                  onPress={() => setTimeline(t.value)}
                />
              </RiseIn>
            ))
          : PACES.map((p, i) => (
              <RiseIn key={p.value} delay={80 + i * 80}>
                <SelectCard
                  title={p.title}
                  subtitle={p.subtitle}
                  selected={pace === p.value}
                  dimmed={pace != null && pace !== p.value}
                  onPress={() => setPace(p.value)}
                />
              </RiseIn>
            ))}
      </View>

      {/* ---- Live plan card ---- */}
      <RiseIn delay={320}>
        <Animated.View layout={layout}>
          <GlassCard strong>
            <Text style={styles.cardTitle}>{returning ? 'Your plan will include…' : 'Staying ready will include…'}</Text>
            {returning ? (
              <ReturnPlanPreview timeline={timeline} />
            ) : (
              <StayReadyPreview pace={pace} monthLabel={knowsMonth ? monthLabel : undefined} />
            )}
            <Text style={[type.caption, styles.footnote]}>Missed days roll forward. No catching up needed.</Text>
          </GlassCard>
        </Animated.View>
      </RiseIn>

      {/* ---- onBreak: optional target month ---- */}
      {!returning && (
        <Animated.View layout={layout} style={styles.block}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: knowsMonth }}
            onPress={() => setKnowsMonth((v) => !v)}
            hitSlop={8}
          >
            <Text style={styles.link}>{knowsMonth ? '− ' : '+ '}I know when I'm returning</Text>
          </Pressable>
          {knowsMonth && (
            <Animated.View entering={FadeInDown.duration(400)} exiting={FadeOut.duration(150)} style={styles.block}>
              <Text style={type.caption}>Target month</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.monthRow}>
                {months.map((m) => (
                  <Chip
                    key={m.value}
                    label={m.label}
                    selected={targetMonth === m.value}
                    onPress={() => setTargetMonth(targetMonth === m.value ? null : m.value)}
                  />
                ))}
              </ScrollView>
            </Animated.View>
          )}
        </Animated.View>
      )}

      {/* ---- Directions + work styles (both modes) ---- */}
      <Animated.View layout={layout} style={styles.block}>
        <SectionLabel title="Which direction interests you?" hint="Pick any." />
        <View style={styles.chips}>
          {DIRECTIONS.map((d) => (
            <Chip key={d} label={d} selected={directions.includes(d)} onPress={() => setDirections(toggle(directions, d))} />
          ))}
        </View>
      </Animated.View>

      <Animated.View layout={layout} style={styles.block}>
        <SectionLabel title="How would you like to work?" hint="Pick any." />
        <View style={styles.chips}>
          {WORK_STYLES.map((w) => (
            <Chip key={w} label={w} selected={workStyles.includes(w)} onPress={() => setWorkStyles(toggle(workStyles, w))} />
          ))}
        </View>
      </Animated.View>

      <Animated.View layout={layout} style={{ marginTop: spacing.md }}>
        <PrimaryButton
          label={switching ? 'Build my return plan' : returning ? 'Build my plan' : 'Start staying ready'}
          disabled={!canContinue}
          onPress={onContinue}
        />
      </Animated.View>
    </Screen>
  );
}

function ReturnPlanPreview({ timeline }: { timeline: Timeline | null }) {
  if (!timeline) {
    return <Text style={[type.bodyMuted, styles.preview]}>Pick a timeline to see your plan.</Text>;
  }
  const phases = planPhases(timeline);
  return (
    <Animated.View key={timeline} entering={FadeIn.duration(250)} exiting={FadeOut.duration(150)} style={styles.preview}>
      <Text style={type.body}>A {TIMELINE_WEEKS[timeline]}-week return plan, one step at a time.</Text>
      <View style={styles.bar}>
        {phases.map((p, i) => (
          <View key={p.name} style={{ flex: p.weeks, backgroundColor: PHASE_COLORS[i], opacity: 0.85 }} />
        ))}
      </View>
      {phases.map((p, i) => (
        <View key={p.name} style={styles.phaseRow}>
          <View style={[styles.phaseDot, { backgroundColor: PHASE_COLORS[i] }]} />
          <Text style={[type.body, { flex: 1 }]}>{p.name}</Text>
          <Text style={type.caption}>{p.range}</Text>
        </View>
      ))}
      <Text style={type.caption}>Plus a daily 10-minute refresh and gap-story practice.</Text>
    </Animated.View>
  );
}

function StayReadyPreview({ pace, monthLabel }: { pace: StayReadyPace | null; monthLabel?: string }) {
  if (!pace) {
    return <Text style={[type.bodyMuted, styles.preview]}>Pick a pace to see what staying ready looks like.</Text>;
  }
  const items = ['Keep your skills warm', 'Log break skills as you go', 'Draft your gap story early'];
  return (
    <Animated.View key={pace} entering={FadeIn.duration(250)} exiting={FadeOut.duration(150)} style={styles.preview}>
      <Text style={type.body}>
        {pace === 'light' ? '15 minutes, 3 times a week' : '15 minutes a day'}. Light, ongoing, no end date.
      </Text>
      {items.map((it) => (
        <View key={it} style={styles.phaseRow}>
          <View style={[styles.phaseDot, { backgroundColor: colors.rose }]} />
          <Text style={[type.body, { flex: 1 }]}>{it}</Text>
        </View>
      ))}
      {monthLabel ? <Text style={styles.target}>Aiming to return around {monthLabel}</Text> : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cards: { gap: spacing.md, marginTop: spacing.sm },
  cardTitle: { fontFamily: fonts.serifItalic, fontSize: 22, color: colors.gold },
  preview: { gap: spacing.sm, marginTop: spacing.sm },
  bar: { flexDirection: 'row', height: 8, borderRadius: radius.pill, overflow: 'hidden', gap: 2, marginVertical: spacing.xs },
  phaseRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  phaseDot: { width: 8, height: 8, borderRadius: 4 },
  footnote: { marginTop: spacing.md },
  target: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.goldLight },
  block: { gap: spacing.sm },
  link: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.gold },
  monthRow: { gap: spacing.sm, paddingRight: spacing.lg },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
