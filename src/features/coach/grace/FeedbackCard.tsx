/** Owner: Ishika. Grace's feedback: 2 strengths, 1 thing to try, a score. Kind, specific, never harsh. */
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radius, spacing, type } from '@/theme';

import { Bar } from '../components/PlanParts';
import type { GraceFeedback } from './bank';

export function FeedbackCard({ feedback, draft, tip }: { feedback: GraceFeedback; draft: boolean; tip?: string }) {
  const label = feedback.score >= 80 ? 'Interview-ready' : feedback.score >= 60 ? 'Solid, keep going' : 'A good first go';
  return (
    <View style={styles.card} accessibilityLabel={`Feedback. Score ${feedback.score} out of 100, ${label}.`}>
      <View style={styles.scoreRow}>
        <Text style={styles.score}>{feedback.score}</Text>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={styles.scoreLabel}>{draft ? `${label} · early draft` : label}</Text>
          <Bar value={feedback.score / 100} />
        </View>
      </View>
      <Text style={styles.kicker}>What worked</Text>
      {feedback.strengths.map((s) => (
        <View key={s} style={styles.line}>
          <Ionicons name="sparkles" size={14} color={colors.gold} style={{ marginTop: 3 }} />
          <Text style={styles.text}>{s}</Text>
        </View>
      ))}
      <Text style={styles.kicker}>{draft ? 'For your next draft' : 'One thing to try'}</Text>
      {feedback.tryThis.map((s) => (
        <View key={s} style={styles.line}>
          <Ionicons name="arrow-forward-circle-outline" size={15} color={colors.rose} style={{ marginTop: 2 }} />
          <Text style={styles.text}>{s}</Text>
        </View>
      ))}
      {tip ? <Text style={[type.caption, { marginTop: spacing.sm }]}>{tip}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.lg,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: 'rgba(232, 201, 160, 0.35)',
    backgroundColor: 'rgba(232, 201, 160, 0.06)',
    gap: spacing.xs,
  },
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.sm },
  score: { fontFamily: fonts.serif, fontSize: 40, lineHeight: 44, color: colors.gold },
  scoreLabel: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text },
  kicker: { fontFamily: fonts.bodyMedium, fontSize: 11, letterSpacing: 1, textTransform: 'uppercase', color: colors.muted, marginTop: spacing.sm },
  line: { flexDirection: 'row', gap: spacing.sm },
  text: { flex: 1, fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.text },
});
