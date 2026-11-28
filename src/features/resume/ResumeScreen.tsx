import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Chip, GlassCard, ModeBadge, PrimaryButton, Screen, SerifHeadline } from '@/components/ui';
import { useProfile } from '@/state/store';
import { colors, fonts, radius, spacing } from '@/theme';

import { ResumePreview } from './components/ResumePreview';
import { downloadResumePdf } from './pdf';
import { addOnsForTimeline, buildResume, resumeHtml } from './resumeModel';

/** Screen 6: Resume relaunch (returning) / Living resume (on break). */
export function ResumeScreen() {
  const profile = useProfile();
  const onBreak = profile.gapStatus === 'onBreak';
  const offered = useMemo(() => addOnsForTimeline(profile.timeline, onBreak), [profile.timeline, onBreak]);
  const [kept, setKept] = useState<string[] | null>(null);
  const keptIds = kept ?? offered.map((a) => a.id);
  const model = useMemo(() => buildResume(profile, keptIds), [profile, keptIds]);
  const [pdfNote, setPdfNote] = useState<string | null>(null);

  const toggle = (id: string) => setKept(keptIds.includes(id) ? keptIds.filter((x) => x !== id) : [...keptIds, id]);

  const download = async () => {
    const ok = await downloadResumePdf(resumeHtml(model));
    setPdfNote(
      ok
        ? Platform.OS === 'web'
          ? 'Choose "Save as PDF" in the print window.'
          : 'Choose "Save as PDF" or share it from the print sheet.'
        : "Couldn't open the PDF just now. Try again in a moment.",
    );
  };

  return (
    <Screen>
      <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/worth/roles'))} accessibilityRole="button" style={{ alignSelf: 'flex-start' }}>
        <Text style={styles.back}>‹ Roles</Text>
      </Pressable>
      <Animated.View entering={FadeInDown.duration(600)} style={{ gap: spacing.sm }}>
        <View style={styles.headRow}>
          <Text style={styles.eyebrow}>{onBreak ? 'Living resume' : 'Resume relaunch'}</Text>
          <ModeBadge />
        </View>
        <View style={styles.titleRow}>
          <SerifHeadline text={onBreak ? 'Living\nresume' : 'Your relaunch,\nready to send'} accent={onBreak ? 'resume' : 'ready to send'} size={40} />
          {onBreak && (
            <View style={styles.draftBadge}>
              <Text style={styles.draftText}>Draft</Text>
            </View>
          )}
        </View>
        <Text style={styles.sub}>
          {onBreak
            ? 'A draft that grows as you log what you do. Nothing is sent anywhere.'
            : 'Your career break is part of your story, written with confidence.'}
        </Text>
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(700).delay(100)}>
        <ResumePreview model={model} />
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(600).delay(180)}>
        <GlassCard>
          <Text style={styles.h}>{onBreak ? 'Learning at a keep-warm pace' : 'Add-ons from your timeline'}</Text>
          <Text style={styles.small}>
            {onBreak ? 'No deadline. Keep the ones you’d like on your draft.' : 'These fit your timeline. Tap to show or hide them on your resume.'}
          </Text>
          <View style={styles.chips}>
            {offered.map((a) => (
              <Chip key={a.id} label={`${keptIds.includes(a.id) ? '✓ ' : ''}${a.title} · ${a.weeks}w`} selected={keptIds.includes(a.id)} onPress={() => toggle(a.id)} />
            ))}
          </View>
          {onBreak && (
            <Pressable onPress={() => router.push('/home?log=1')} accessibilityRole="link" style={{ marginTop: spacing.md }}>
              <Text style={styles.link}>Log something from this week ›</Text>
            </Pressable>
          )}
        </GlassCard>
      </Animated.View>

      <View style={{ gap: spacing.md }}>
        <Pressable onPress={download} accessibilityRole="button" style={({ pressed }) => [styles.secondary, pressed && { opacity: 0.85 }]}>
          <Text style={styles.secondaryText}>Download PDF</Text>
        </Pressable>
        {pdfNote && (
          <Animated.Text entering={FadeIn} style={styles.note}>
            {pdfNote}
          </Animated.Text>
        )}
        <PrimaryButton label="Publish to HerTerms" disabled={onBreak} onPress={() => router.navigate('/terms')} />
        {onBreak && <Text style={styles.lockBody}>Publish when you're ready to return.</Text>}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { fontFamily: fonts.bodyMedium, color: colors.muted, fontSize: 15 },
  headRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  eyebrow: { fontFamily: fonts.bodyMedium, fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase', color: colors.gold },
  titleRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md },
  draftBadge: { borderWidth: 1, borderColor: colors.rose, borderRadius: radius.pill, paddingHorizontal: spacing.sm + 2, paddingVertical: 3, marginBottom: 8 },
  draftText: { fontFamily: fonts.bodySemiBold, fontSize: 12, letterSpacing: 0.8, textTransform: 'uppercase', color: colors.rose },
  sub: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
  h: { fontFamily: fonts.serif, fontSize: 22, color: colors.text },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.muted, marginTop: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  link: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.gold },
  secondary: { borderRadius: radius.pill, borderWidth: 1, borderColor: colors.gold, paddingVertical: spacing.md + 2, alignItems: 'center' },
  secondaryText: { fontFamily: fonts.bodySemiBold, fontSize: 16, color: colors.goldLight },
  note: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, textAlign: 'center' },
  lockBody: { fontFamily: fonts.body, fontSize: 14, color: colors.rose, textAlign: 'center' },
});
