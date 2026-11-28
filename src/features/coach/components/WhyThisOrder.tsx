/**
 * Owner: Ishika. "Why this order": the free market signals behind the Refresh order.
 * Rule: every number is shown with its source and period, inline. Aggregates only.
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassCard } from '@/components/ui';
import { colors, fonts, radius, spacing, type } from '@/theme';

import { SKILL_EVIDENCE, skillPriority, type DemandMap, type MarketSignals, type SkillCountSignal } from '../demand';
import type { Skill } from '../progress';
import { SectionLabel } from './PlanParts';

const best = (counts: SkillCountSignal[] | undefined, names: string[]) =>
  (counts ?? []).filter((c) => names.includes(c.skill)).sort((a, b) => b.postsWithSkill - a.postsWithSkill)[0];

function SourceChip({ title, url }: { title: string; url: string }) {
  return (
    <Pressable onPress={() => Linking.openURL(url)} accessibilityRole="link" accessibilityLabel={`Source: ${title}`} style={styles.chip}>
      <Ionicons name="link-outline" size={12} color={colors.goldLight} />
      <Text style={styles.chipText} numberOfLines={1}>
        {title}
      </Text>
    </Pressable>
  );
}

export function WhyThisOrder({ signals, demand, skills, onBreak }: { signals: MarketSignals; demand: DemandMap; skills: Skill[]; onBreak: boolean }) {
  const { hiring, remoteJobs, momentum, outlook, trends } = signals;
  const top = skills
    .filter((s) => !s.alreadyRefreshed && SKILL_EVIDENCE[s.id])
    .sort((a, b) => skillPriority(b, demand) - skillPriority(a, demand) || a.name.localeCompare(b.name))
    .slice(0, 3);
  const pw = momentum.data?.packages.find((p) => p.name === 'playwright');
  const snapshot = [hiring, remoteJobs, momentum].some((s) => s.status === 'snapshot');

  return (
    <GlassCard>
      <SectionLabel>{onBreak ? 'What employers ask for' : 'Why this order'}</SectionLabel>
      <Text style={type.bodyMuted}>
        {onBreak
          ? 'Your daily refresh leans toward skills in demand and the ones with the most room to grow.'
          : 'Refresh tasks go first where demand and momentum are high and you have the most room to grow.'}
      </Text>

      {outlook.data && outlook.source && (
        <View style={styles.block}>
          <Text style={styles.line}>
            Outlook: <Text style={styles.strong}>{outlook.data.rating}</Text> for {outlook.data.nocTitle.toLowerCase()}
          </Text>
          <Text style={styles.src}>
            {outlook.source.name}, {outlook.source.period}
          </Text>
        </View>
      )}

      {top.length > 0 && (
        <View style={styles.block}>
          <Text style={styles.kicker}>Top skills to refresh</Text>
          {top.map((s, i) => {
            const h = best(hiring.data?.skills, SKILL_EVIDENCE[s.id]);
            const r = best(remoteJobs.data?.skills, SKILL_EVIDENCE[s.id]);
            return (
              <View key={s.id} style={styles.skill}>
                <Text style={styles.line}>
                  {i + 1}. <Text style={styles.strong}>{s.name}</Text>
                </Text>
                {h && hiring.source ? (
                  <Text style={styles.src}>
                    {h.postsWithSkill} of {h.postsSampled} hiring posts mention {h.skill} ({hiring.source.name.replace(' (Canada or remote posts)', '')}, Canada or remote, {hiring.source.period})
                  </Text>
                ) : null}
                {r && remoteJobs.source ? (
                  <Text style={styles.src}>
                    {r.postsWithSkill} of {r.postsSampled} remote {remoteJobs.data?.query} jobs mention {r.skill} (Himalayas, {remoteJobs.source.period})
                  </Text>
                ) : null}
                {!h && !r ? <Text style={styles.src}>No hiring data for this skill yet</Text> : null}
              </View>
            );
          })}
        </View>
      )}

      {pw && pw.growthPct !== null && momentum.source && (
        <View style={styles.block}>
          <Text style={styles.line}>
            Momentum: Playwright downloads <Text style={styles.strong}>{pw.growthPct > 0 ? '+' : ''}{pw.growthPct}%</Text>
          </Text>
          <Text style={styles.src}>
            {momentum.source.name}, {momentum.source.period}
          </Text>
        </View>
      )}

      <View style={styles.block}>
        <Text style={styles.kicker}>What's changing</Text>
        {trends.data?.notes.length ? (
          trends.data.notes.map((n) => (
            <View key={n.text} style={{ gap: spacing.xs, marginBottom: spacing.sm }}>
              <Text style={styles.line}>{n.text}</Text>
              <View style={styles.chips}>
                {n.sources.map((s) => (
                  <SourceChip key={s.url} title={s.title} url={s.url} />
                ))}
              </View>
            </View>
          ))
        ) : (
          <Text style={styles.src}>Trend notes aren't available right now. They only appear with a cited source.</Text>
        )}
      </View>

      <Text style={[type.caption, { marginTop: spacing.sm }]}>
        Free open data, aggregates only.{snapshot ? ' Showing a saved snapshot while live data is unavailable.' : ''}
      </Text>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  block: { marginTop: spacing.md, gap: 2 },
  kicker: { fontFamily: fonts.bodyMedium, fontSize: 11, letterSpacing: 1, textTransform: 'uppercase', color: colors.gold, marginBottom: spacing.xs },
  line: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.text },
  strong: { fontFamily: fonts.bodySemiBold, color: colors.goldLight },
  src: { fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: colors.muted },
  skill: { marginBottom: spacing.sm, gap: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: 220,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(232, 201, 160, 0.45)',
  },
  chipText: { fontFamily: fonts.bodyMedium, fontSize: 11, color: colors.goldLight },
});
