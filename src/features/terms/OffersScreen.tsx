import { BlurView } from 'expo-blur';
import { useMemo, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';

import { Chip, GlassCard, ModeBadge, PrimaryButton, Screen, SerifHeadline } from '@/components/ui';
import { useStartReturn } from '@/features/home';
import { colors, fonts, spacing } from '@/theme';

import { PitchCard } from './components/PitchCard';
import { BackLink, SourceBadge } from './components/Shared';
import { PRIORITIES, rankPitches, termCategory, type Priority } from './ranking';
import { usePitches } from './usePitches';
import { useTermsData } from './useTermsData';

const layout = LinearTransition.springify().damping(18).stiffness(120);

/** Screen 8: Employer offers. */
export function OffersScreen() {
  const { onBreak, myTerms, candidateCode } = useTermsData();
  const { pitches, source, loading, newIds, respond } = usePitches(candidateCode, { live: !onBreak });
  const [priority, setPriority] = useState<Priority>('flexibility');
  const startReturn = useStartReturn();

  const ranked = useMemo(() => rankPitches(pitches, myTerms.mustHaves, priority), [pitches, myTerms.mustHaves, priority]);
  const inCategory = myTerms.mustHaves.filter((t) => termCategory(t) === priority).length;
  const label = PRIORITIES.find((p) => p.id === priority)!.label;

  return (
    <Screen withTabBar>
      <BackLink label="HerTerms" fallback="/terms" />
      <Animated.View entering={FadeInDown.duration(600)} style={{ gap: spacing.sm }}>
        <View style={styles.headRow}>
          <Text style={styles.eyebrow}>Employer pitches</Text>
          <ModeBadge />
        </View>
        <SerifHeadline text={'They pitch,\nyou choose'} accent="you choose" size={40} />
        <Text style={styles.sub}>Each employer explains how their offer meets your {myTerms.mustHaves.length} terms. No bidding.</Text>
      </Animated.View>

      <View>
        <View style={styles.chips}>
          {PRIORITIES.map((p) => (
            <Chip key={p.id} label={p.label} selected={priority === p.id} onPress={() => setPriority(p.id)} />
          ))}
        </View>
        <Text style={styles.rankNote}>
          {inCategory > 0
            ? `Ranked by how many of your ${inCategory} ${label.toLowerCase()} terms each pitch meets.`
            : `Pay is still a placeholder in your terms, so pitches that are open about ${label.toLowerCase()} come first.`}
        </Text>
        <View style={{ marginTop: spacing.sm }}>
          <SourceBadge source={source} />
        </View>
      </View>

      <View>
        <View style={{ gap: spacing.lg }} pointerEvents={onBreak ? 'none' : 'auto'}>
          {loading && <Text style={styles.sub}>Gathering your pitches…</Text>}
          {!loading && ranked.length === 0 && (
            <GlassCard>
              <Text style={styles.empty}>No pitches yet. When an employer writes one for Candidate #{candidateCode}, it appears here.</Text>
            </GlassCard>
          )}
          {ranked.map((p, i) => (
            <Animated.View key={p.id} layout={layout} entering={FadeInDown.duration(500)}>
              <PitchCard pitch={p} myTerms={myTerms.mustHaves} rank={i} isNew={newIds.includes(p.id)} disabled={onBreak} onRespond={(s) => respond(p.id, s)} />
            </Animated.View>
          ))}
        </View>

        {onBreak && (
          <View style={StyleSheet.absoluteFill}>
            {Platform.OS !== 'android' && <BlurView intensity={18} tint="dark" style={StyleSheet.absoluteFill} />}
            <View style={[StyleSheet.absoluteFill, styles.veil]} />
            <View style={styles.overlay}>
              <GlassCard strong style={styles.overlayCard}>
                <Text style={styles.overlayTitle}>Offers start when you're ready</Text>
                <Text style={styles.overlayBody}>
                  This is a preview. While you're on a break, employers can't see you or send pitches. Your terms are saved for later.
                </Text>
                <PrimaryButton label="I'm ready to return" onPress={startReturn} style={{ marginTop: spacing.md }} />
              </GlassCard>
            </View>
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  eyebrow: { fontFamily: fonts.bodyMedium, fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase', color: colors.gold },
  sub: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
  chips: { flexDirection: 'row', gap: spacing.sm },
  rankNote: { fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: colors.muted, marginTop: spacing.sm },
  empty: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
  veil: { backgroundColor: 'rgba(20, 11, 28, 0.55)', borderRadius: 20 },
  overlay: { position: 'absolute', top: 40, left: 0, right: 0, alignItems: 'center' },
  overlayCard: { width: '100%', borderColor: 'rgba(243, 167, 191, 0.4)' },
  overlayTitle: { fontFamily: fonts.serif, fontSize: 26, color: colors.text },
  overlayBody: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted, marginTop: spacing.xs },
});
