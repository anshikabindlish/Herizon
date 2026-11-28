import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { colors, fonts, radius, spacing } from '@/theme';

import type { ResumeModel } from '../resumeModel';

const INK = '#2A1E2E';
const SOFT = '#6B5A72';
const RULE = '#E8DCC8';

/** A floating, gently tilting sheet of paper. */
export function ResumePreview({ model }: { model: ResumeModel }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 6000, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [t]);
  const float = useAnimatedStyle(() => ({
    transform: [
      { perspective: 1100 },
      { translateY: -4 + t.value * 8 },
      { rotateX: '8deg' },
      { rotateY: `${-6 + t.value * 12}deg` },
      { rotateZ: `${-1 + t.value * 2}deg` },
    ],
  }));
  const shadow = useAnimatedStyle(() => ({ opacity: 0.35 + (1 - t.value) * 0.2, transform: [{ scaleX: 0.85 + t.value * 0.08 }] }));

  return (
    <View style={styles.stage} accessibilityLabel={`Resume preview for ${model.name}`}>
      <Animated.View style={[styles.floor, shadow]} />
      <Animated.View style={[styles.paper, float]}>
        <View style={styles.nameRow}>
          <Text style={styles.name}>{model.name}</Text>
          {model.draft && (
            <View style={styles.draft}>
              <Text style={styles.draftText}>Draft</Text>
            </View>
          )}
        </View>
        <Text style={styles.headline}>{model.headline}</Text>
        <Text style={styles.body}>{model.summary}</Text>

        <Text style={styles.h}>Experience</Text>
        {model.experience.map((e) => (
          <View key={e.title}>
            <Text style={styles.role}>{e.title}</Text>
            <Text style={styles.small}>{e.detail}</Text>
          </View>
        ))}
        <View style={styles.breakLine}>
          <Text style={styles.breakText}>{model.breakLine}</Text>
        </View>

        <Text style={styles.h}>From my career break</Text>
        {model.breakSkills.slice(0, 5).map((b) => (
          <Text key={b.skill + b.source} style={styles.small}>
            <Text style={{ color: INK, fontFamily: fonts.bodySemiBold }}>{b.skill}</Text> · {b.source}
          </Text>
        ))}

        {model.learning.length > 0 && (
          <>
            <Text style={styles.h}>Currently learning</Text>
            <Text style={styles.small}>{model.learning.map((a) => `${a.title} (${a.weeks}w)`).join(' · ')}</Text>
          </>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { paddingVertical: spacing.lg, alignItems: 'center' },
  floor: { position: 'absolute', bottom: 0, height: 26, width: '80%', borderRadius: 999, backgroundColor: 'rgba(232, 201, 160, 0.35)' },
  paper: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FBF7F2',
    borderRadius: radius.md,
    padding: spacing.xl,
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 18 },
    elevation: 12,
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  name: { fontFamily: fonts.serif, fontSize: 32, color: INK },
  draft: { borderWidth: 1, borderColor: colors.goldDeep, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 1 },
  draftText: { fontFamily: fonts.bodySemiBold, fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', color: colors.goldDeep },
  headline: { fontFamily: fonts.bodyMedium, fontSize: 12, color: SOFT, marginBottom: spacing.sm },
  body: { fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: INK },
  h: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 10,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: colors.goldDeep,
    borderBottomWidth: 1,
    borderBottomColor: RULE,
    paddingBottom: 2,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  role: { fontFamily: fonts.bodySemiBold, fontSize: 12, color: INK },
  small: { fontFamily: fonts.body, fontSize: 11.5, lineHeight: 16, color: SOFT },
  breakLine: { marginTop: spacing.sm, borderLeftWidth: 3, borderLeftColor: colors.goldDeep, backgroundColor: '#F6EEE2', paddingVertical: 6, paddingHorizontal: 8 },
  breakText: { fontFamily: fonts.bodySemiBold, fontSize: 11.5, lineHeight: 16, color: INK },
});
