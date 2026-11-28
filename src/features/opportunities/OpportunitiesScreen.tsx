import { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';

import { Chip, GlassCard, ModeBadge, Screen, SerifHeadline } from '@/components/ui';
import { useProfile } from '@/state/store';
import { listOpportunities } from '@/lib/base44';
import { colors, fonts, radius, spacing } from '@/theme';

import { BackLink, SourceBadge } from '../terms/components/Shared';
import type { DataSource, OpportunityRecord } from '../terms/types';
import { formatDate, sourceHost } from './format';
import { LiveSection } from './components/LiveSection';
import { filtersFor, orderOpportunities, type Filter } from './ordering';

const TYPE_LABEL: Record<OpportunityRecord['type'], string> = {
  Returnship: 'Returnship',
  Training: 'Training',
  Event: 'Event',
  Grant: 'Grant',
};

/** Screen 17: Opportunities. Live "Happening near you" (web search) + hand-curated Trust desk listings (Base44). */
export function OpportunitiesScreen() {
  const profile = useProfile();
  const onBreak = profile.gapStatus === 'onBreak';
  const [items, setItems] = useState<OpportunityRecord[]>([]);
  const [source, setSource] = useState<DataSource | null>(null);
  const [filter, setFilter] = useState<Filter>('all');

  useEffect(() => {
    let alive = true;
    listOpportunities().then((r) => {
      if (!alive) return;
      setItems(r.data);
      setSource(r.source);
    });
    return () => {
      alive = false;
    };
  }, []);

  const shown = orderOpportunities(items, onBreak, filter);

  return (
    <Screen withTabBar>
      <BackLink label="Back" fallback="/home" />
      <Animated.View entering={FadeInDown.duration(600)} style={{ gap: spacing.sm }}>
        <View style={styles.headRow}>
          <Text style={styles.eyebrow}>Opportunities</Text>
          <ModeBadge />
        </View>
        <SerifHeadline text={onBreak ? 'Stay close,\nno pressure' : 'Doors that are\nopen to you'} accent={onBreak ? 'no pressure' : 'open to you'} size={38} />
        <Text style={styles.sub}>
          {onBreak
            ? 'While you’re on a break: workshops near you and learning to stay connected, at your own pace.'
            : 'Workshops happening near you, plus returnships, training and grants our team has checked by hand.'}
        </Text>
      </Animated.View>

      <LiveSection gapStatus={onBreak ? 'onBreak' : 'returning'} interests={(profile.directions ?? []).filter((d) => d !== 'Not sure yet')} />

      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle}>Checked by the HERIZON team</Text>
        <Text style={styles.sub}>Hand-picked, each with a verified date and source.</Text>
      </View>

      <View style={styles.chips}>
        {filtersFor(onBreak).map((f) => (
          <Chip key={f.id} label={f.label} selected={filter === f.id} onPress={() => setFilter(f.id)} />
        ))}
      </View>
      <SourceBadge source={source} />

      {shown.length === 0 && source && (
        <GlassCard>
          <Text style={styles.body}>Nothing here right now. New opportunities are added as they're verified.</Text>
        </GlassCard>
      )}

      {shown.map((o, i) => (
        <Animated.View key={o.id} layout={LinearTransition.springify().damping(18)} entering={FadeInDown.duration(500).delay(i * 70)}>
          <GlassCard>
            <View style={styles.cardHead}>
              <View style={[styles.type, (o.type === 'Training' || o.type === 'Event') && onBreak && styles.typeLead]}>
                <Text style={styles.typeText}>{TYPE_LABEL[o.type] ?? o.type}</Text>
              </View>
              <Text style={styles.deadline}>Apply by {formatDate(o.deadline)}</Text>
            </View>
            <Text style={styles.title}>{o.title}</Text>
            <Text style={styles.label}>Why you match</Text>
            <Text style={styles.body}>{o.whyYouMatch}</Text>
            <View style={styles.foot}>
              <Text style={styles.verified}>✓ Verified {formatDate(o.verifiedDate)}</Text>
              <Pressable onPress={() => Linking.openURL(o.sourceUrl)} accessibilityRole="link">
                <Text style={styles.link}>{sourceHost(o.sourceUrl)} ›</Text>
              </Pressable>
            </View>
          </GlassCard>
        </Animated.View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  eyebrow: { fontFamily: fonts.bodyMedium, fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase', color: colors.gold },
  sub: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  sectionHead: { marginTop: spacing.lg, gap: 2 },
  sectionTitle: { fontFamily: fonts.serif, fontSize: 26, color: colors.text },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  type: { borderRadius: radius.pill, borderWidth: 1, borderColor: 'rgba(245, 168, 119, 0.5)', paddingHorizontal: spacing.sm + 2, paddingVertical: 2 },
  typeLead: { backgroundColor: 'rgba(245, 168, 119, 0.16)' },
  typeText: { fontFamily: fonts.bodyMedium, fontSize: 11, color: colors.gold },
  deadline: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.text },
  title: { fontFamily: fonts.serif, fontSize: 24, lineHeight: 28, color: colors.text, marginTop: spacing.md },
  label: { fontFamily: fonts.bodySemiBold, fontSize: 11, letterSpacing: 0.5, textTransform: 'uppercase', color: colors.muted, marginTop: spacing.md },
  body: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.text, marginTop: spacing.xs },
  foot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.md },
  verified: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  link: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.gold },
});
