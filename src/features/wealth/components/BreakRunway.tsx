import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';

import { Chip, GlassCard } from '@/components/ui';
import { useProfile } from '@/state/store';
import { colors, fonts, spacing } from '@/theme';

import { JOB_TYPE_IDS, WEALTH_ASSUMPTIONS } from '../assumptions';
import { formatMoney, formatMonths } from '../format';
import { breakRunwayMonths, returnAtMonth } from '../formulas';
import { useWealthInputs } from '../useWealthInputs';
import { MoneyInput } from './MoneyInput';
import { MonthSlider } from './MonthSlider';
import { RiseIn } from './RiseIn';

const MAX_MONTHS = 12;

/** One month "pebble": filled while savings cover it, breathing gently. */
function Pebble({ fill, index, marked }: { fill: number; index: number; marked: boolean }) {
  const breathe = useSharedValue(0);
  useEffect(() => {
    breathe.value = withDelay(index * 180, withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [breathe, index]);
  const glow = useAnimatedStyle(() => ({ opacity: 0.35 + breathe.value * 0.4, transform: [{ scale: 1 + breathe.value * 0.08 }] }));
  return (
    <View style={styles.pebbleCol}>
      <View style={[styles.pebble, marked && styles.pebbleMarked]}>
        {fill > 0 && <View style={[styles.pebbleFill, { height: `${Math.round(fill * 100)}%` }]} />}
        {fill > 0 && <Animated.View pointerEvents="none" style={[styles.pebbleGlow, glow]} />}
      </View>
      <Text style={[styles.pebbleLabel, marked && { color: colors.goldLight }]}>{index + 1}</Text>
    </View>
  );
}

/** expectedReturn → a sensible starting month for the slider. */
function initialMonth(expected: string | null | undefined): number {
  switch (expected) {
    case 'within3':
      return 3;
    case '3to12':
      return 6;
    case '1yearPlus':
      return 12;
    default:
      return 4;
  }
}

/** ON BREAK: "Break runway": how long savings last and what returning at month X looks like. */
export function BreakRunway() {
  const { savings, monthlyExpenses, jobType, setWealth } = useWealthInputs();
  const profile = useProfile();
  const [income, setIncome] = useState<number>(WEALTH_ASSUMPTIONS.incomeOnBreakMonthly);
  const [month, setMonth] = useState(() => initialMonth(profile?.expectedReturn));

  const inputs = { savings, monthlyExpenses, incomeOnBreakMonthly: income };
  const runway = breakRunwayMonths(inputs);
  const r = returnAtMonth(month, inputs, jobType);

  // At least a month of expenses left = room to breathe; less than that = gently suggest an earlier month.
  const earlier = Math.max(1, Math.floor(runway) - 1);
  const verdict = !Number.isFinite(runway)
    ? 'Your income on break covers your expenses, so your savings can rest too.'
    : r.savingsAtReturn >= monthlyExpenses
      ? `Returning in month ${month} would leave about ${formatMoney(r.savingsAtReturn)}. There's room to go at your own pace.`
      : r.savingsAtReturn >= 0
        ? `Returning in month ${month} would use most of your savings. Returning around month ${earlier}, or a little income on break, leaves more breathing room.`
        : `Your savings cover about ${formatMonths(runway)}. Returning around month ${earlier}, or a little income on break, keeps you comfortable. You have time to plan.`;

  return (
    <View style={styles.gap}>
      <RiseIn>
        <GlassCard>
          <Text style={styles.kicker}>Your runway</Text>
          <Text style={styles.big}>
            {Number.isFinite(runway) ? formatMonths(runway) : 'Open-ended'}
          </Text>
          <Text style={styles.sub}>
            {formatMoney(savings)} ÷ ({formatMoney(monthlyExpenses)} − {formatMoney(income)} income) per month
          </Text>
          <View style={styles.pebbles}>
            {Array.from({ length: MAX_MONTHS }, (_, i) => (
              <Pebble key={i} index={i} fill={Math.max(0, Math.min(1, runway - i))} marked={i + 1 === month} />
            ))}
          </View>
        </GlassCard>
      </RiseIn>

      <RiseIn delay={80}>
        <GlassCard>
          <Text style={styles.kicker}>If I return in month {month}</Text>
          <View style={{ marginTop: spacing.md }}>
            <MonthSlider min={1} max={MAX_MONTHS} value={month} onChange={setMonth} label="Month I return" />
          </View>
          <View style={styles.chips}>
            {JOB_TYPE_IDS.map((id) => (
              <Chip key={id} label={WEALTH_ASSUMPTIONS.jobTypes[id].label} selected={id === jobType} onPress={() => setWealth({ selectedJobType: id })} />
            ))}
          </View>
          <View style={styles.stats}>
            <Stat
              label="Savings left"
              value={formatMoney(Math.max(0, r.savingsAtReturn))}
              note={r.savingsAtReturn < 0 ? `≈ ${formatMoney(-r.savingsAtReturn)} to plan for` : undefined}
            />
            <Stat label="Est. take-home" value={`${formatMoney(r.monthlyTakeHome)}/mo`} />
          </View>
          <Text style={styles.verdict}>{verdict}</Text>
          <Pressable onPress={() => router.push('/wealth/take-home')} accessibilityRole="link" style={styles.link}>
            <Text style={styles.linkText}>Preview True take-home ›</Text>
          </Pressable>
        </GlassCard>
      </RiseIn>

      <RiseIn delay={160}>
        <GlassCard>
          <Text style={styles.kicker}>Your numbers</Text>
          <View style={styles.inputs}>
            <MoneyInput label="Savings" value={savings} onChange={(n) => setWealth({ savings: n })} />
            <MoneyInput label="Expenses" value={monthlyExpenses} suffix="/mo" onChange={(n) => setWealth({ monthlyExpenses: n })} />
          </View>
          <View style={[styles.inputs, { marginTop: spacing.md }]}>
            <MoneyInput label="Income on break" value={income} suffix="/mo" onChange={setIncome} />
          </View>
        </GlassCard>
      </RiseIn>
    </View>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
      {note ? <Text style={styles.statLabel}>{note}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: spacing.lg },
  kicker: { fontFamily: fonts.bodyMedium, fontSize: 12, letterSpacing: 0.6, textTransform: 'uppercase', color: colors.muted },
  big: { fontFamily: fonts.serif, fontSize: 52, lineHeight: 58, color: colors.goldLight, marginTop: spacing.sm },
  sub: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  pebbles: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.lg },
  pebbleCol: { alignItems: 'center', gap: 4 },
  pebble: {
    width: 18,
    height: 30,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: 'rgba(244, 236, 230, 0.04)',
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  pebbleMarked: { borderColor: colors.goldLight, borderWidth: 1.5 },
  pebbleFill: { width: '100%', backgroundColor: colors.gold, opacity: 0.75 },
  pebbleGlow: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: colors.goldLight },
  pebbleLabel: { fontFamily: fonts.body, fontSize: 10, color: colors.muted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  stats: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
  stat: { flex: 1, gap: 2 },
  statLabel: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  statValue: { fontFamily: fonts.serif, fontSize: 28, color: colors.text },
  verdict: { fontFamily: fonts.serif, fontSize: 19, lineHeight: 25, color: colors.text, marginTop: spacing.lg },
  link: { marginTop: spacing.md, alignSelf: 'flex-start' },
  linkText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.gold },
  inputs: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
});
