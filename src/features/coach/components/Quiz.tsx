/** Owner: Ishika. Today's daily refresh question: tap an answer, get instant, kind feedback. */
import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useProfile } from '@/state/store';
import { colors, fonts, radius, spacing, type } from '@/theme';

import { todayISO } from '../dates';
import { useProgressStore } from '../progressStore';
import { questionForToday, shuffledOptions } from '../quizBank';
import { useCoachActions } from '../useCoachActions';

export function Quiz() {
  const profile = useProfile();
  const sessions = useProgressStore((s) => s.sessions);
  const { answerQuiz } = useCoachActions();
  const today = todayISO();

  // Fix the question for this visit, so answering doesn't swap it for tomorrow's.
  const [{ question, answeredToday }] = useState(() =>
    questionForToday(useProgressStore.getState(), today, profile.targetRoleId),
  );
  const { options, answerIndex } = useMemo(() => shuffledOptions(question), [question]);
  const earlier = answeredToday ? sessions.find((s) => s.date === today && s.quizId === question.id) : undefined;
  const [picked, setPicked] = useState<number | null>(earlier ? (earlier.score >= 90 ? answerIndex : -1) : null);

  const answered = picked !== null;
  const correct = picked === answerIndex;

  const pick = (i: number) => {
    if (answered) return;
    setPicked(i);
    answerQuiz(question, i === answerIndex);
  };

  return (
    <View style={{ gap: spacing.md }}>
      <Text style={styles.topic}>{question.topic}</Text>
      <Text style={styles.question}>{question.question}</Text>
      <View style={{ gap: spacing.sm }}>
        {options.map((o, i) => {
          const isAnswer = answered && i === answerIndex;
          const isWrongPick = answered && i === picked && !correct;
          return (
            <Pressable
              key={o}
              onPress={() => pick(i)}
              disabled={answered}
              accessibilityRole="button"
              accessibilityState={{ selected: picked === i, disabled: answered }}
              style={({ pressed }) => [
                styles.option,
                isAnswer && styles.optionRight,
                isWrongPick && styles.optionSoft,
                answered && !isAnswer && !isWrongPick && { opacity: 0.55 },
                pressed && { opacity: 0.85 },
              ]}
            >
              <Text style={styles.optionText}>{o}</Text>
              {isAnswer && <Ionicons name="checkmark-circle" size={20} color={colors.success} />}
            </Pressable>
          );
        })}
      </View>

      {answered && (
        <View style={[styles.feedback, correct ? styles.feedbackRight : styles.feedbackSoft]} accessibilityLiveRegion="polite">
          <Text style={styles.feedbackTitle}>{correct ? 'Yes, exactly right.' : 'Good thinking. Here is the one to remember:'}</Text>
          {!correct && <Text style={styles.feedbackAnswer}>{options[answerIndex]}</Text>}
          <Text style={type.body}>{question.explanation}</Text>
          <Text style={[type.caption, { marginTop: spacing.sm }]}>
            {earlier ? 'Answered today. ' : ''}Your skill bar moved. A new question arrives tomorrow.
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  topic: { fontFamily: fonts.bodyMedium, fontSize: 12, letterSpacing: 1, textTransform: 'uppercase', color: colors.gold },
  question: { fontFamily: fonts.serif, fontSize: 24, lineHeight: 29, color: colors.text },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: 'rgba(20, 11, 28, 0.35)',
  },
  optionRight: { borderColor: colors.success, backgroundColor: 'rgba(168, 213, 186, 0.10)' },
  optionSoft: { borderColor: 'rgba(243, 167, 191, 0.6)', backgroundColor: 'rgba(243, 167, 191, 0.08)' },
  optionText: { flex: 1, fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.text },
  feedback: { padding: spacing.lg, borderRadius: radius.md, borderWidth: 1, gap: spacing.xs },
  feedbackRight: { borderColor: 'rgba(168, 213, 186, 0.5)', backgroundColor: 'rgba(168, 213, 186, 0.06)' },
  feedbackSoft: { borderColor: 'rgba(232, 201, 160, 0.45)', backgroundColor: 'rgba(232, 201, 160, 0.06)' },
  feedbackTitle: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.text },
  feedbackAnswer: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.goldLight },
});
