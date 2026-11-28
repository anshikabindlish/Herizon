/**
 * 4 · Professional DNA. Adapts to gapStatus:
 *   returning: "Your professional DNA", CTA to roles that fit.
 *   onBreak: "Growing as you go" + "Log something new" (adds to profile.breakActivities, re-runs
 *   /api/worth/dna or its fallback, and a new rose bead joins the helix). CTA to roles to watch.
 */
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition, useAnimatedStyle, withTiming } from 'react-native-reanimated';

import { Chip, GlassCard, PrimaryButton, Screen, SerifHeadline } from '@/components/ui';
import { useActions, useGapStatus } from '@/state/store';
import { colors, fonts, radius, spacing, type } from '@/theme';

import { RiseIn, StepHeader } from '@/features/onboarding/components';

import { Helix, type DnaFilter } from './Helix';
import { LogActivitySheet } from './LogActivitySheet';
import { useDna } from './useDna';

const FILTERS: { value: DnaFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'career', label: 'From my career' },
  { value: 'break', label: 'From my break' },
];

export function DnaScreen() {
  const onBreak = useGapStatus() === 'onBreak';
  const { logBreakActivity } = useActions();
  const { careerSkills, breakRows, breakSkills, loading } = useDna();

  const [filter, setFilter] = useState<DnaFilter>('all');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [newBead, setNewBead] = useState<{ index: number | null; token: number }>({ index: null, token: 0 });

  // A bead "joins" when a break row gains a skill (she logged one, or the server just named it).
  const named = useRef<Set<string> | null>(null);
  useEffect(() => {
    const now = new Set(breakRows.filter((r) => r.skill).map((r) => r.key));
    const before = named.current;
    named.current = now;
    if (!before) return; // first render: no animation
    const added = breakRows.filter((r) => r.skill && !before.has(r.key));
    if (!added.length) return;
    const last = added[added.length - 1];
    const index = breakRows.filter((r) => r.skill).findIndex((r) => r.key === last.key);
    setNewBead((b) => ({ index, token: b.token + 1 }));
  }, [breakRows]);

  const headline = onBreak
    ? { text: 'Growing as you go', accent: 'as you go' }
    : { text: 'Your professional DNA', accent: 'DNA' };
  const subline = onBreak
    ? 'Log a break activity any time and watch your DNA grow.'
    : "Everything you've done counts, including your break.";

  const a11y =
    `Skill helix. From your career: ${careerSkills.join(', ')}. ` +
    `From your career break: ${breakSkills.join(', ') || 'none yet'}.`;

  return (
    <Screen>
      <StepHeader showBadge fallbackHref="/home" />

      <RiseIn>
        <SerifHeadline text={headline.text} accent={headline.accent} />
        <Text style={[type.bodyMuted, styles.subline]}>{subline}</Text>
      </RiseIn>

      <RiseIn delay={80}>
        <Helix
          careerCount={careerSkills.length}
          breakCount={breakSkills.length}
          filter={filter}
          newBreakIndex={newBead.index}
          newToken={newBead.token}
          accessibilityLabel={a11y}
        />
        <View style={styles.legend}>
          <LegendItem kind="career" label="Career" />
          <LegendItem kind="break" label="Career break" />
          <Text style={type.caption}>{loading ? 'Updating…' : 'Drag to spin'}</Text>
        </View>
      </RiseIn>

      <RiseIn delay={160} style={styles.filters}>
        {FILTERS.map((f) => (
          <Chip key={f.value} label={f.label} selected={filter === f.value} onPress={() => setFilter(f.value)} />
        ))}
      </RiseIn>

      <RiseIn delay={240}>
        <DimCard dimmed={filter === 'break'} highlight={filter === 'career' ? colors.gold : null}>
          <CardTitle kind="career" text="From your career" />
          <View style={styles.tags}>
            {careerSkills.map((s) => (
              <View key={s} style={styles.tag}>
                <Text style={styles.tagText}>{s}</Text>
              </View>
            ))}
          </View>
        </DimCard>
      </RiseIn>

      <RiseIn delay={320}>
        <DimCard dimmed={filter === 'career'} highlight={filter === 'break' ? colors.rose : null}>
          <CardTitle kind="break" text="From your career break · we count this" />
          <View style={styles.rows}>
            {breakRows.map((r) => (
              <Animated.View
                key={r.key}
                entering={FadeInDown.duration(600)}
                layout={LinearTransition.springify().damping(18)}
                style={styles.row}
              >
                <Bead kind="break" />
                <View style={styles.rowText}>
                  <Text style={[styles.skill, !r.skill && styles.unnamed]}>
                    {r.skill ?? 'Skill to name'}
                    {r.suggested && <Text style={styles.suggested}>  · suggested</Text>}
                  </Text>
                  <Text style={type.caption}>from: {r.activity}</Text>
                </View>
              </Animated.View>
            ))}
          </View>
        </DimCard>
      </RiseIn>

      {onBreak && (
        <RiseIn delay={400}>
          <Pressable
            onPress={() => setSheetOpen(true)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.logBtn, pressed && { opacity: 0.8 }]}
          >
            <Text style={styles.logPlus}>+</Text>
            <Text style={styles.logText}>Log something new</Text>
          </Pressable>
        </RiseIn>
      )}

      <RiseIn delay={460}>
        <PrimaryButton
          label={onBreak ? 'See roles to watch' : 'See roles that fit'}
          onPress={() => router.push('/worth/roles')}
        />
      </RiseIn>

      <LogActivitySheet visible={sheetOpen} onClose={() => setSheetOpen(false)} onAdd={logBreakActivity} />
    </Screen>
  );
}

function Bead({ kind }: { kind: 'career' | 'break' }) {
  return <View style={[styles.bead, kind === 'career' ? styles.beadCareer : styles.beadBreak]} />;
}

function LegendItem({ kind, label }: { kind: 'career' | 'break'; label: string }) {
  return (
    <View style={styles.legendItem}>
      <Bead kind={kind} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

function CardTitle({ kind, text }: { kind: 'career' | 'break'; text: string }) {
  return (
    <View style={styles.cardTitle}>
      <Bead kind={kind} />
      <Text style={styles.cardTitleText}>{text}</Text>
    </View>
  );
}

function DimCard({
  dimmed,
  highlight,
  children,
}: {
  dimmed: boolean;
  highlight: string | null;
  children: ReactNode;
}) {
  const style = useAnimatedStyle(() => ({ opacity: withTiming(dimmed ? 0.6 : 1, { duration: 300 }) }), [dimmed]);
  return (
    <Animated.View style={style}>
      <GlassCard strong={!!highlight} style={highlight ? { borderColor: highlight } : undefined}>
        {children}
      </GlassCard>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  subline: { marginTop: spacing.sm },
  legend: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.lg, marginTop: spacing.xs },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs + 2 },
  legendText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  bead: { width: 10, height: 10, borderRadius: 5 },
  beadCareer: { backgroundColor: colors.gold },
  beadBreak: { backgroundColor: colors.rose, borderWidth: 1.5, borderColor: colors.text },
  cardTitle: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  cardTitleText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.text, flexShrink: 1 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tag: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(232, 201, 160, 0.45)',
    backgroundColor: 'rgba(232, 201, 160, 0.10)',
  },
  tagText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.goldLight },
  rows: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  rowText: { flex: 1, marginTop: -4 },
  skill: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.text },
  unnamed: { color: colors.muted, fontStyle: 'italic' },
  suggested: { fontFamily: fonts.body, fontSize: 12, color: colors.rose },
  logBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: 50,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.rose,
    backgroundColor: 'rgba(243, 167, 191, 0.10)',
  },
  logPlus: { fontFamily: fonts.bodySemiBold, fontSize: 18, color: colors.rose },
  logText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.rose },
});
