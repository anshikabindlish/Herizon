import { StyleSheet, Text, View } from 'react-native';

import { GlassCard } from '@/components/ui';
import { colors, fonts, spacing } from '@/theme';

import { JOB_TYPE_IDS, WEALTH_ASSUMPTIONS } from '../assumptions';
import { formatMoney } from '../format';
import { trueTakeHome } from '../formulas';
import { useWealthInputs } from '../useWealthInputs';
import { RiseIn } from './RiseIn';
import { Segmented } from './Segmented';
import { StackedBar } from './StackedBar';
import { useCountUp } from './useCountUp';

const options = JOB_TYPE_IDS.map((id) => ({ id, label: WEALTH_ASSUMPTIONS.jobTypes[id].label }));

const SEG_COLORS = {
  net: colors.gold,
  tax: '#6E5A8A',
  childCare: '#8C5A86',
  commute: '#5A4E7A',
  reducedBenefits: colors.rose,
};

/** Screen 12: True take-home. `preview` = shown from Break runway while on a break. */
export function TakeHome({ preview = false }: { preview?: boolean }) {
  const { jobType, setWealth, monthlyExpenses } = useWealthInputs();
  const b = trueTakeHome(jobType);
  const shown = useCountUp(b.net);
  const rate = Math.round(WEALTH_ASSUMPTIONS.jobTypes[jobType].estimatedTaxRate * 100);

  const lines = [
    { key: 'tax', label: `Estimated taxes & deductions (~${rate}%)`, value: b.estimatedTax, color: SEG_COLORS.tax },
    { key: 'childCare', label: 'Child care', value: b.childCare, color: SEG_COLORS.childCare },
    { key: 'commute', label: 'Commute', value: b.commute, color: SEG_COLORS.commute },
    { key: 'reducedBenefits', label: 'Reduced benefits', value: b.reducedBenefits, color: SEG_COLORS.reducedBenefits },
  ];

  return (
    <View style={styles.gap}>
      {preview && (
        <GlassCard>
          <Text style={styles.previewText}>
            Preview: what returning could look like. Nothing changes until you decide you're ready.
          </Text>
        </GlassCard>
      )}
      <RiseIn>
        <Segmented options={options} value={jobType} onChange={(id) => setWealth({ selectedJobType: id })} />
      </RiseIn>

      <RiseIn delay={80}>
        <GlassCard>
          <Text style={styles.kicker}>Estimated take-home</Text>
          <Text style={styles.big} accessibilityLabel={`${formatMoney(b.net)} per month`}>
            {formatMoney(shown)}
            <Text style={styles.per}> /month</Text>
          </Text>
          <Text style={styles.sub}>
            from {formatMoney(b.gross)} gross · {formatMoney(b.net - monthlyExpenses, { sign: true })} vs. your expenses
          </Text>
          <View style={{ marginTop: spacing.lg }}>
            <StackedBar segments={[{ key: 'net', value: b.net, color: SEG_COLORS.net }, ...lines]} />
          </View>
          <View style={{ marginTop: spacing.lg, gap: spacing.sm }}>
            <Line color={SEG_COLORS.net} label="Take-home" value={formatMoney(b.net)} strong />
            {lines.map((l) => (
              <Line key={l.key} color={l.color} label={l.label} value={`−${formatMoney(l.value)}`} highlight={l.key === 'reducedBenefits'} />
            ))}
          </View>
        </GlassCard>
      </RiseIn>

      <RiseIn delay={160}>
        <GlassCard style={styles.callout}>
          <Text style={styles.calloutTitle}>Why "reduced benefits"?</Text>
          <Text style={styles.calloutBody}>
            Income-tested benefits like the Canada Child Benefit get smaller as family income rises, and most
            calculators leave that out.
          </Text>
        </GlassCard>
      </RiseIn>
    </View>
  );
}

function Line({ color, label, value, strong, highlight }: { color: string; label: string; value: string; strong?: boolean; highlight?: boolean }) {
  return (
    <View style={styles.line}>
      <View style={[styles.swatch, { backgroundColor: color }]} />
      <Text style={[styles.lineLabel, (strong || highlight) && { color: colors.text }, highlight && { color: colors.rose }]}>{label}</Text>
      <Text style={[styles.lineValue, strong && { color: colors.goldLight }, highlight && { color: colors.rose }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: spacing.lg },
  previewText: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.muted },
  kicker: { fontFamily: fonts.bodyMedium, fontSize: 12, letterSpacing: 0.6, textTransform: 'uppercase', color: colors.muted },
  big: { fontFamily: fonts.serif, fontSize: 58, lineHeight: 64, color: colors.goldLight, marginTop: spacing.sm },
  per: { fontFamily: fonts.body, fontSize: 16, color: colors.muted },
  sub: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  swatch: { width: 10, height: 10, borderRadius: 3 },
  lineLabel: { flex: 1, fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  lineValue: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text },
  callout: { borderColor: 'rgba(243, 167, 191, 0.35)' },
  calloutTitle: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.rose, marginBottom: spacing.xs },
  calloutBody: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.text },
});
