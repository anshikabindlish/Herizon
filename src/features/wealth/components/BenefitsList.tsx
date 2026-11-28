import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassCard } from '@/components/ui';
import { colors, fonts, radius, spacing } from '@/theme';

import { benefitsByStatus, type BenefitStatus } from '../benefits';
import { RiseIn } from './RiseIn';
import { Segmented } from './Segmented';

const strip = (s: string) => s.replace(/^TODO-VERIFY:\s*/, '');

/** Screen 13: "Money you might be missing" (both modes). Hand-curated; never decides eligibility. */
export function BenefitsList() {
  const [tab, setTab] = useState<BenefitStatus>('possiblyEligible');
  const items = benefitsByStatus(tab);
  return (
    <View style={styles.gap}>
      <Segmented
        options={[
          { id: 'possiblyEligible', label: 'Possibly eligible' },
          { id: 'receiving', label: 'Receiving' },
        ]}
        value={tab}
        onChange={setTab}
      />
      {items.map((b, i) => (
        <RiseIn key={`${tab}-${b.id}`} delay={i * 80}>
          <GlassCard>
            <View style={styles.head}>
              <Text style={styles.name}>{b.name}</Text>
              <View style={[styles.pill, b.status === 'receiving' && styles.pillReceiving]}>
                <Text style={[styles.pillText, b.status === 'receiving' && { color: colors.rose }]}>
                  {b.status === 'receiving' ? 'Receiving' : 'Possibly eligible'}
                </Text>
              </View>
            </View>
            <Text style={styles.body}>{strip(b.whatItIs)}</Text>
            <Text style={styles.label}>How to apply</Text>
            <Text style={styles.body}>{strip(b.howToApply)}</Text>
            <View style={styles.foot}>
              <Pressable onPress={() => Linking.openURL(b.officialUrl)} accessibilityRole="link">
                <Text style={styles.link}>Official page · {b.source} ›</Text>
              </Pressable>
              <Text style={styles.verified}>verified {b.verifiedDate ?? '[date]'}</Text>
            </View>
          </GlassCard>
        </RiseIn>
      ))}
      <Text style={styles.note}>
        A hand-picked list. HERIZON never decides eligibility: please check each official page.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: spacing.lg },
  head: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.sm },
  name: { flex: 1, fontFamily: fonts.serif, fontSize: 22, lineHeight: 26, color: colors.text },
  pill: { borderRadius: radius.pill, borderWidth: 1, borderColor: 'rgba(232, 201, 160, 0.5)', paddingHorizontal: spacing.sm, paddingVertical: 2 },
  pillReceiving: { borderColor: 'rgba(243, 167, 191, 0.5)' },
  pillText: { fontFamily: fonts.bodyMedium, fontSize: 11, color: colors.gold },
  label: { fontFamily: fonts.bodySemiBold, fontSize: 12, color: colors.muted, marginTop: spacing.md, textTransform: 'uppercase', letterSpacing: 0.5 },
  body: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.text, marginTop: spacing.xs },
  foot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.md, flexWrap: 'wrap', gap: spacing.sm },
  link: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.gold },
  verified: { fontFamily: fonts.body, fontSize: 11, color: colors.muted },
  note: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, textAlign: 'center' },
});
