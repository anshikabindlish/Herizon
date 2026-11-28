import { StyleSheet, Text, View } from 'react-native';

import { GlassCard } from '@/components/ui';
import { colors, fonts, spacing } from '@/theme';

import { SCENARIO_IDS, WEALTH_ASSUMPTIONS, type ScenarioId } from '../assumptions';
import { formatMoney, formatMonths } from '../format';
import { courseCostAfterCredits, monthsWithoutIncome, simulateAll, simulatorVerdict } from '../formulas';
import { useWealthInputs } from '../useWealthInputs';
import { IsoBars } from './IsoBars';
import { MoneyInput } from './MoneyInput';
import { RiseIn } from './RiseIn';
import { Segmented } from './Segmented';

const PHRASES: Record<ScenarioId, string> = {
  jobNow: 'a job now',
  upskill3: '3 months of upskilling',
  retrain6: '6 months of retraining',
};

const options = SCENARIO_IDS.map((id) => ({ id, label: WEALTH_ASSUMPTIONS.scenarios[id].label }));

function verdictLine(scenario: ScenarioId, lowest: number, expenses: number): string {
  const v = simulatorVerdict(lowest, expenses);
  const name = PHRASES[scenario];
  if (v === 'comfortable') {
    return `With ${name}, your savings stay above ${formatMoney(lowest)}: about ${formatMonths(lowest / expenses)} of expenses in reserve.`;
  }
  if (v === 'tight') {
    return `With ${name}, it's tight but workable: your savings dip to ${formatMoney(lowest)} before the first paycheque.`;
  }
  return `With ${name}, you'd be about ${formatMoney(-lowest)} short. Part-time work during training, a shorter course or more credits could close the gap.`;
}

/** Screen 11: "Can I afford to come back?" (returning mode). */
export function ReturnSimulator() {
  const { savings, monthlyExpenses, scenario, setWealth } = useWealthInputs();
  const results = simulateAll({ savings, monthlyExpenses });
  const lowest = results[scenario];
  const s = WEALTH_ASSUMPTIONS.scenarios[scenario];
  const courseNet = courseCostAfterCredits(scenario);
  const months = monthsWithoutIncome(scenario);

  return (
    <View style={styles.gap}>
      <RiseIn>
        <Segmented options={options} value={scenario} onChange={(id) => setWealth({ selectedScenario: id })} />
      </RiseIn>

      <RiseIn delay={80}>
        <GlassCard>
          <Text style={styles.kicker}>Lowest point of your savings</Text>
          <View style={{ marginTop: spacing.md }}>
            <IsoBars
              data={SCENARIO_IDS.map((id) => ({ id, label: WEALTH_ASSUMPTIONS.scenarios[id].label, value: results[id] }))}
              selected={scenario}
              onSelect={(id) => setWealth({ selectedScenario: id })}
            />
          </View>
          <Text style={[styles.verdict, lowest < 0 && { color: colors.rose }]}>{verdictLine(scenario, lowest, monthlyExpenses)}</Text>
        </GlassCard>
      </RiseIn>

      <RiseIn delay={160}>
        <GlassCard>
          <Row label="Course cost" value={formatMoney(s.courseCost)} />
          <Row label="Credits (example)" value={s.courseCredits ? `−${formatMoney(s.courseCredits)}` : '$0'} />
          <Row label="Course cost after credits" value={formatMoney(courseNet)} strong />
          <View style={styles.divider} />
          <Text style={styles.formula}>
            {formatMoney(savings)} − {formatMoney(monthlyExpenses)} × {months} months without pay − {formatMoney(courseNet)} ={' '}
            <Text style={{ color: lowest < 0 ? colors.rose : colors.goldLight }}>{formatMoney(lowest)}</Text>
          </Text>
        </GlassCard>
      </RiseIn>

      <RiseIn delay={240}>
        <GlassCard>
          <Text style={styles.kicker}>Your numbers</Text>
          <View style={styles.inputs}>
            <MoneyInput label="Savings" value={savings} onChange={(n) => setWealth({ savings: n })} />
            <MoneyInput label="Expenses" value={monthlyExpenses} suffix="/mo" onChange={(n) => setWealth({ monthlyExpenses: n })} />
          </View>
          <Text style={styles.note}>
            Assumes {WEALTH_ASSUMPTIONS.monthsToFirstPaycheque} months to the first paycheque, job-hunting during training.
          </Text>
        </GlassCard>
      </RiseIn>
    </View>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.rowLabel, strong && { color: colors.text }]}>{label}</Text>
      <Text style={[styles.rowValue, strong && { color: colors.goldLight }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: spacing.lg },
  kicker: { fontFamily: fonts.bodyMedium, fontSize: 12, letterSpacing: 0.6, textTransform: 'uppercase', color: colors.muted },
  verdict: { fontFamily: fonts.serif, fontSize: 20, lineHeight: 26, color: colors.text, marginTop: spacing.lg },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.xs },
  rowLabel: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  rowValue: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text },
  divider: { height: 1, backgroundColor: colors.glassBorder, marginVertical: spacing.sm },
  formula: { fontFamily: fonts.body, fontSize: 12, lineHeight: 18, color: colors.muted },
  inputs: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  note: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, marginTop: spacing.md },
});
