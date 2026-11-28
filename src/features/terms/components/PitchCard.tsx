import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { GlassCard } from '@/components/ui';
import { colors, fonts, radius, spacing } from '@/theme';

import { checkTerms } from '../ranking';
import type { PitchRecord, PitchStatus } from '../types';

interface Props {
  pitch: PitchRecord;
  myTerms: string[];
  rank: number;
  isNew: boolean;
  disabled?: boolean;
  onRespond: (status: Exclude<PitchStatus, 'pending'>) => void;
}

function NewBadge() {
  const glow = useSharedValue(0);
  useEffect(() => {
    glow.value = withRepeat(withSequence(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }), withTiming(0.3, { duration: 900 })), 4, false);
  }, [glow]);
  const style = useAnimatedStyle(() => ({ opacity: 0.55 + glow.value * 0.45, transform: [{ scale: 1 + glow.value * 0.06 }] }));
  return (
    <Animated.View style={[styles.newBadge, style]}>
      <Text style={styles.newText}>✦ New pitch</Text>
    </Animated.View>
  );
}

export function PitchCard({ pitch, myTerms, rank, isNew, disabled, onRespond }: Props) {
  const [open, setOpen] = useState(rank === 0);
  const checks = checkTerms(pitch, myTerms);
  const met = checks.filter((c) => c.met).length;

  return (
    <GlassCard strong={isNew} style={[isNew && styles.newCard, pitch.status === 'declined' && { opacity: 0.6 }]}>
      <View style={styles.head}>
        <View style={{ flex: 1 }}>
          <Text style={styles.employer}>{pitch.employerAlias}</Text>
          <Text style={styles.role}>{pitch.roleTitle}</Text>
        </View>
        {isNew ? <NewBadge /> : <Text style={styles.rank}>#{rank + 1}</Text>}
      </View>

      <View style={styles.matchRow}>
        <Text style={styles.match}>
          Matches <Text style={{ color: colors.goldLight }}>{met}</Text> of your {myTerms.length} terms
        </Text>
        <View style={styles.dots}>
          {checks.map((c) => (
            <View key={c.term} style={[styles.dot, c.met && styles.dotMet]} />
          ))}
        </View>
      </View>

      <Text style={styles.why}>{pitch.whyItFits}</Text>

      <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" style={styles.toggle}>
        <Text style={styles.toggleText}>{open ? 'Hide' : 'How each term is met'} {open ? '▴' : '▾'}</Text>
      </Pressable>
      {open && (
        <Animated.View entering={FadeInDown.duration(300)} style={{ gap: spacing.sm }}>
          {checks.map((c) => (
            <View key={c.term} style={styles.term}>
              <Text style={[styles.tick, !c.met && { color: colors.muted }]}>{c.met ? '✓' : '○'}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.termName}>{c.term}</Text>
                <Text style={[styles.termHow, !c.met && { fontStyle: 'italic' }]}>{c.met ? c.howWeMeetIt : 'Not addressed in this pitch'}</Text>
              </View>
            </View>
          ))}
        </Animated.View>
      )}

      {pitch.status === 'pending' ? (
        <View style={styles.actions}>
          <Pressable
            onPress={() => onRespond('accepted')}
            disabled={disabled}
            accessibilityRole="button"
            style={({ pressed }) => [styles.accept, pressed && { opacity: 0.85 }, disabled && { opacity: 0.4 }]}
          >
            <Text style={styles.acceptText}>Accept</Text>
          </Pressable>
          <Pressable
            onPress={() => onRespond('declined')}
            disabled={disabled}
            accessibilityRole="button"
            style={({ pressed }) => [styles.decline, pressed && { opacity: 0.85 }, disabled && { opacity: 0.4 }]}
          >
            <Text style={styles.declineText}>Decline</Text>
          </Pressable>
        </View>
      ) : (
        <Text style={[styles.status, pitch.status === 'accepted' && { color: colors.goldLight }]}>
          {pitch.status === 'accepted'
            ? `✓ Accepted. ${pitch.employerAlias} sees that you said yes. You choose when to share your name.`
            : 'Declined. Thanks for your time, no hard feelings.'}
        </Text>
      )}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  newCard: { borderColor: 'rgba(245, 168, 119, 0.6)' },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  employer: { fontFamily: fonts.serif, fontSize: 26, color: colors.text },
  role: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.muted },
  rank: { fontFamily: fonts.serif, fontSize: 22, color: 'rgba(245, 168, 119, 0.6)' },
  newBadge: { borderRadius: radius.pill, backgroundColor: 'rgba(245, 168, 119, 0.2)', borderWidth: 1, borderColor: colors.gold, paddingHorizontal: spacing.sm + 2, paddingVertical: 3 },
  newText: { fontFamily: fonts.bodySemiBold, fontSize: 12, color: colors.goldLight },
  matchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.md },
  match: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text },
  dots: { flexDirection: 'row', gap: 4 },
  dot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1, borderColor: 'rgba(245, 168, 119,0.5)' },
  dotMet: { backgroundColor: colors.gold, borderColor: colors.gold },
  why: { fontFamily: fonts.body, fontSize: 14, lineHeight: 21, color: colors.text, marginTop: spacing.md },
  toggle: { alignSelf: 'flex-start', paddingVertical: spacing.sm, marginTop: spacing.xs },
  toggleText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.gold },
  term: { flexDirection: 'row', gap: spacing.sm },
  tick: { width: 16, fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.gold },
  termName: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text },
  termHow: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.muted },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  accept: { flex: 1, borderRadius: radius.pill, backgroundColor: colors.gold, paddingVertical: spacing.md, alignItems: 'center' },
  acceptText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.onGold },
  decline: { flex: 1, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.glassBorder, paddingVertical: spacing.md, alignItems: 'center' },
  declineText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.muted },
  status: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.muted, marginTop: spacing.lg },
});
