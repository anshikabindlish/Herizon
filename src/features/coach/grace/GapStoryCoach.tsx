/**
 * Owner: Ishika. Gap Story Coach (screen 16), inside Grace.
 * Mock interviewer card -> mic with live waveform (web: MediaRecorder; phones: expo-audio) or
 * "Type it instead" (always available, and where a refused mic lands) -> feedback -> best version.
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { PrimaryButton } from '@/components/ui';
import { colors, fonts, radius, spacing, type } from '@/theme';

import { useProgressStore } from '../progressStore';
import { isMicPermissionDenied, recorder, type RecordedAudio } from '../recorder';
import { gapStoryFeedback, type GapStoryResult } from './api';
import { GAP_STORY_QUESTION } from './bank';
import { Waveform } from './Waveform';

type Phase = 'idle' | 'recording' | 'sending' | 'typing';

export function GapStoryCoach({ draft, onResult }: { draft: boolean; onResult: (r: GapStoryResult) => void }) {
  const supported = recorder.isSupported();
  const savedDraft = useProgressStore((s) => s.gapStoryDraft);
  const [phase, setPhase] = useState<Phase>(supported ? 'idle' : 'typing');
  const [levels, setLevels] = useState<number[]>([]);
  const [seconds, setSeconds] = useState(0);
  const [text, setText] = useState(savedDraft);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current);
    recorder.cancel();
  }, []);

  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = phase === 'recording' ? withRepeat(withTiming(1.12, { duration: 700, easing: Easing.inOut(Easing.sin) }), -1, true) : withTiming(1);
  }, [phase, pulse]);
  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  const submit = async (input: { audio?: RecordedAudio; text?: string }) => {
    setPhase('sending');
    const r = await gapStoryFeedback({ ...input, gapStatus: draft ? 'onBreak' : 'returning' });
    if (r.needsTyping) {
      setError(r.feedback.tryThis[0]);
      setPhase('typing');
      return;
    }
    setError(null);
    onResult(r);
    setPhase(supported ? 'idle' : 'typing');
  };

  const startRecording = async () => {
    setError(null);
    try {
      await recorder.start(setLevels);
      setSeconds(0);
      timer.current = setInterval(() => setSeconds((s) => s + 1), 1000);
      setPhase('recording');
    } catch (err) {
      setError(
        isMicPermissionDenied(err)
          ? "No problem, the microphone is off, so let's type it instead. You can turn the mic on in your settings any time."
          : "The microphone didn't start this time, so let's type it instead.",
      );
      setPhase('typing');
    }
  };

  const stopRecording = async () => {
    if (timer.current) clearInterval(timer.current);
    const audio = await recorder.stop();
    setLevels([]);
    if (!audio) {
      setError('Nothing was recorded that time. Try again, or type it instead.');
      setPhase('idle');
      return;
    }
    submit({ audio });
  };

  return (
    <View style={{ gap: spacing.md }}>
      <View style={styles.interviewer}>
        <View style={styles.interviewerTag}>
          <Ionicons name="person-circle-outline" size={16} color={colors.muted} />
          <Text style={type.caption}>{draft ? 'Draft your gap story' : 'Mock interviewer'}</Text>
        </View>
        <Text style={styles.question}>{GAP_STORY_QUESTION}</Text>
        {draft && <Text style={type.caption}>An early draft, just for you. Nothing here is final.</Text>}
      </View>

      {phase !== 'typing' && (
        <View style={styles.micArea}>
          <Waveform levels={levels} active={phase === 'recording'} />
          <Animated.View style={pulseStyle}>
            <Pressable
              onPress={phase === 'recording' ? stopRecording : startRecording}
              disabled={phase === 'sending'}
              accessibilityRole="button"
              accessibilityLabel={phase === 'recording' ? 'Stop recording' : 'Record your answer'}
              style={[styles.mic, phase === 'recording' && styles.micOn]}
            >
              <Ionicons name={phase === 'recording' ? 'stop' : 'mic'} size={30} color={colors.onGold} />
            </Pressable>
          </Animated.View>
          <Text style={type.caption}>
            {phase === 'recording'
              ? `Recording · ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')} · tap to finish`
              : phase === 'sending'
                ? 'Grace is listening…'
                : 'Tap the mic and answer out loud'}
          </Text>
        </View>
      )}

      {phase === 'typing' && (
        <View style={{ gap: spacing.sm }}>
          {!supported && <Text style={type.caption}>Recording isn't available here. Type your answer instead.</Text>}
          <TextInput
            value={text}
            onChangeText={setText}
            multiline
            placeholder={draft ? 'A first line is enough. What did your break give you?' : 'I took a career break to…'}
            placeholderTextColor={colors.muted}
            style={styles.input}
            accessibilityLabel="Your gap story"
          />
          <PrimaryButton label="Get feedback from Grace" disabled={!text.trim()} onPress={() => submit({ text })} />
        </View>
      )}

      {error && <Text style={styles.error}>{error}</Text>}

      {supported && phase !== 'recording' && phase !== 'sending' && (
        <Text style={styles.switch} onPress={() => setPhase(phase === 'typing' ? 'idle' : 'typing')} accessibilityRole="button">
          {phase === 'typing' ? 'Use the microphone instead' : 'Type it instead'}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  interviewer: {
    padding: spacing.lg,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: 'rgba(20, 11, 28, 0.55)',
    gap: spacing.sm,
  },
  interviewerTag: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  question: { fontFamily: fonts.serif, fontSize: 26, lineHeight: 31, color: colors.text },
  micArea: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  mic: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.gold,
    shadowColor: colors.gold,
    shadowOpacity: 0.5,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 0 },
  },
  micOn: { backgroundColor: colors.rose, shadowColor: colors.rose },
  input: {
    minHeight: 130,
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: 'rgba(20, 11, 28, 0.45)',
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
    textAlignVertical: 'top',
  },
  error: { fontFamily: fonts.body, fontSize: 13, color: colors.rose },
  switch: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.gold, textAlign: 'center' },
});
