/**
 * Owner: Ishika. Interview prep = a practice chat with Grace, the AI coach.
 * Loop: choose -> confidence before -> question -> answer -> feedback card (logged: skills, weak
 * spots, streak) -> next question ... -> confidence after -> "Next time we'll practise: …".
 * On break, everything is framed as an early draft.
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { Chip, GlassCard, PrimaryButton } from '@/components/ui';
import { meeraBio, meeraOffers, meeraProfile, meeraRoles } from '@/data/meera';
import { useGapStatus, useProfile, useTerms } from '@/state/store';
import { colors, fonts, radius, spacing, type } from '@/theme';

import { SprintPanel } from '../components/InterviewPrep';
import { SectionLabel } from '../components/PlanParts';
import { todayISO } from '../dates';
import { sprintActiveOn } from '../planEngine';
import { confidenceTrend, recentWeakSpots, type SessionType } from '../progress';
import { useProgressStore } from '../progressStore';
import { useCoachActions } from '../useCoachActions';
import { coachSession, type GapStoryResult } from './api';
import type { GraceFeedback, GraceMode, GraceReply, GraceRequest } from './bank';
import { ConfidenceSlider } from './ConfidenceSlider';
import { ConfidenceTrend } from './ConfidenceTrend';
import { FeedbackCard } from './FeedbackCard';
import { GapStoryCoach } from './GapStoryCoach';
import { GraceAvatar } from './GraceAvatar';

type Choice = GraceMode;
type Phase = 'pick' | 'sprint' | 'before' | 'loading' | 'answer' | 'gap' | 'after' | 'done';
type Item =
  | { id: number; kind: 'grace'; text: string }
  | { id: number; kind: 'user'; text: string }
  | { id: number; kind: 'question'; reply: GraceReply }
  | { id: number; kind: 'feedback'; feedback: GraceFeedback; tip?: string }
  | { id: number; kind: 'support'; text: string };
type NewItem = Item extends infer T ? (T extends Item ? Omit<T, 'id'> : never) : never;

const CHOICES: { id: Choice; label: string }[] = [
  { id: 'gapStory', label: 'Gap story' },
  { id: 'behavioral', label: 'Behavioural (STAR)' },
  { id: 'technical', label: 'Technical' },
  { id: 'sprint', label: 'Interview Sprint' },
];
const CHOICE_TOPIC: Record<Choice, string> = {
  gapStory: 'your gap story',
  behavioral: 'STAR answers',
  technical: 'technical questions',
  sprint: 'this interview',
};
const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const SUPPORT = "That one was hard, and it's okay to find it hard. You showed up, and every rep makes the next one easier.";

export function GraceChat({ initialOfferId }: { initialOfferId?: string }) {
  const profile = useProfile();
  const terms = useTerms();
  const onBreak = useGapStatus() === 'onBreak';
  const sprint = useProgressStore((s) => s.sprint);
  const nextFocus = useProgressStore((s) => s.graceNextFocus);
  const sessions = useProgressStore((s) => s.sessions);
  const { logPracticeAnswer, endPractice } = useCoachActions();
  const setGapStoryDraft = useProgressStore((s) => s.setGapStoryDraft);
  const setBestGapStory = useProgressStore((s) => s.setBestGapStory);
  const bestGapStory = useProgressStore((s) => s.bestGapStory);

  const name = profile.experienceText === meeraProfile.experienceText ? meeraBio.name : null;
  const targetRole = meeraRoles.find((r) => r.id === profile.targetRoleId)?.title ?? terms.myTerms.targetRoles[0] ?? 'the role you want';

  const [phase, setPhase] = useState<Phase>('pick');
  const [mode, setMode] = useState<Choice | null>(null);
  const [offerId, setOfferId] = useState<string | null>(initialOfferId ?? null);
  const [before, setBefore] = useState(3);
  const [after, setAfter] = useState(3);
  const [items, setItems] = useState<Item[]>([]);
  const [answer, setAnswer] = useState('');
  const [current, setCurrent] = useState<GraceReply | null>(null);
  const [scores, setScores] = useState<number[]>([]);
  const [focus, setFocus] = useState<string | null>(null);
  const [lastTranscript, setLastTranscript] = useState<string | null>(null);
  const [savedBest, setSavedBest] = useState(false);
  const practiceId = useRef('');
  const nextId = useRef(1);
  const trend = useMemo(() => confidenceTrend({ ...useProgressStore.getState(), sessions }), [sessions]);

  const push = (...add: NewItem[]) =>
    setItems((xs) => [...xs, ...add.map((a) => ({ ...a, id: nextId.current++ }) as Item)]);

  const offer = meeraOffers.find((o) => o.id === offerId);
  const sprintOn = sprintActiveOn(sprint, todayISO()) || (!!sprint && todayISO() < sprint.date);
  const sessionType: SessionType = mode === 'sprint' ? 'sprint' : (mode ?? 'gapStory');

  const request = (extra: Partial<GraceRequest>): GraceRequest => ({
    mode: mode!,
    role: mode === 'sprint' && sprint ? sprint.role : targetRole,
    company: mode === 'sprint' ? sprint?.company : undefined,
    offer: offer ? { employer: offer.employer, matches: terms.myTerms.mustHaves } : undefined,
    history: items.flatMap((it): GraceRequest['history'] =>
      it.kind === 'question' ? [{ role: 'grace', text: it.reply.question ?? '' }] : it.kind === 'user' ? [{ role: 'user', text: it.text }] : [],
    ),
    gapStatus: onBreak ? 'onBreak' : 'returning',
    weakSpots: recentWeakSpots(useProgressStore.getState(), todayISO()).map((w) => w.label),
    breakActivities: profile.breakActivities.map((a) => a.activity),
    name: name ?? undefined,
    ...extra,
  });

  const choose = (c: Choice) => {
    setMode(c);
    setItems([]);
    setScores([]);
    setFocus(null);
    setSavedBest(false);
    setLastTranscript(null);
    setPhase(c === 'sprint' && !sprintOn ? 'sprint' : 'before');
  };

  const start = async () => {
    practiceId.current = `${Date.now()}`;
    if (mode === 'gapStory') {
      push({
        kind: 'grace',
        text: onBreak
          ? "Let's start an early draft of your gap story. There's no wrong answer, just a first try."
          : "Let's practise the question returners dread most. Answer out loud if you can.",
      });
      setPhase('gap');
      return;
    }
    setPhase('loading');
    const r = await coachSession(request({ history: [] }));
    push({ kind: 'grace', text: r.message }, { kind: 'question', reply: r });
    setCurrent(r);
    setPhase('answer');
  };

  const send = async () => {
    const text = answer.trim();
    if (!text || !current) return;
    setAnswer('');
    push({ kind: 'user', text });
    setPhase('loading');
    const r = await coachSession(request({ answer: text }));
    const fb = r.feedback;
    if (fb) {
      logPracticeAnswer({ type: sessionType, score: fb.score, weakSpots: fb.weakSpots, confidenceBefore: before, practiceId: practiceId.current, skillId: current.skillId });
      setScores((s) => [...s, fb.score]);
      push({ kind: 'feedback', feedback: fb });
    }
    if (r.supportLine) push({ kind: 'support', text: r.supportLine });
    if (r.focusNext) setFocus(r.focusNext);
    push({ kind: 'grace', text: r.message }, { kind: 'question', reply: r });
    setCurrent(r);
    setPhase('answer');
  };

  const onGapResult = (r: GapStoryResult) => {
    push({ kind: 'user', text: r.transcript }, { kind: 'feedback', feedback: r.feedback, tip: r.confidenceTip });
    logPracticeAnswer({ type: 'gapStory', score: r.feedback.score, weakSpots: r.feedback.weakSpots, confidenceBefore: before, practiceId: practiceId.current });
    setScores((s) => [...s, r.feedback.score]);
    setGapStoryDraft(r.transcript);
    setLastTranscript(r.transcript);
    setSavedBest(false);
    const f = r.feedback.weakSpots[0] ?? 'a STAR answer from your break';
    setFocus(f);
    if (r.feedback.score < 50) push({ kind: 'support', text: SUPPORT });
    push({ kind: 'grace', text: `${onBreak ? 'Lovely start on your draft.' : 'Thank you.'} Next, let's work on ${lowerFirst(f)}. Try another take, or finish when you're ready.` });
  };

  const finish = () => {
    endPractice(practiceId.current, after, focus, sessionType);
    setPhase('done');
  };

  const hard = scores.some((s) => s < 50) || after <= 2 || after < before;
  const answered = scores.length > 0;

  return (
    <View style={{ gap: spacing.lg }}>
      {/* Header */}
      <View style={styles.header}>
        <GraceAvatar size={56} />
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>Grace</Text>
          <View style={styles.tag}>
            <Text style={styles.tagText}>AI coach</Text>
          </View>
        </View>
      </View>

      {/* Opening */}
      <Bubble>
        {`Hi${name ? ` ${name}` : ''}, I'm Grace. What are we practising today?${onBreak ? ' Everything here is an early draft, no pressure.' : ''}`}
      </Bubble>
      {nextFocus && phase === 'pick' && <Bubble>{`Last time we said we'd practise: ${lowerFirst(nextFocus)}.`}</Bubble>}
      <View style={styles.chips}>
        {CHOICES.map((c) => (
          <Chip key={c.id} label={c.label} selected={mode === c.id} onPress={() => choose(c.id)} disabled={phase === 'loading'} />
        ))}
      </View>

      {phase === 'sprint' && (
        <>
          <Bubble>Tell me about the interview and I'll build a plan up to the day. I'll never guess facts about the company.</Bubble>
          <SprintPanel />
        </>
      )}

      {phase === 'before' && mode && (
        <GlassCard>
          {mode !== 'gapStory' && mode !== 'sprint' && (
            <>
              <SectionLabel>Tailor it to</SectionLabel>
              <View style={[styles.chips, { marginBottom: spacing.lg }]}>
                <Chip label={targetRole} selected={!offerId} onPress={() => setOfferId(null)} />
                {meeraOffers.map((o) => (
                  <Chip key={o.id} label={`${o.employer}'s offer`} selected={offerId === o.id} onPress={() => setOfferId(o.id)} />
                ))}
              </View>
            </>
          )}
          {mode === 'sprint' && sprint && (
            <Text style={[type.bodyMuted, { marginBottom: spacing.lg }]}>
              Practising for {sprint.role}
              {sprint.company ? ` at ${sprint.company}` : ''}.
            </Text>
          )}
          <ConfidenceSlider value={before} onChange={setBefore} label={`How confident do you feel about ${CHOICE_TOPIC[mode]} right now?`} />
          <PrimaryButton label="Start" onPress={start} style={{ marginTop: spacing.lg }} />
        </GlassCard>
      )}

      {/* Conversation */}
      {items.map((it) => {
        switch (it.kind) {
          case 'grace':
            return <Bubble key={it.id}>{it.text}</Bubble>;
          case 'user':
            return (
              <View key={it.id} style={styles.userBubble}>
                <Text style={styles.userText}>{it.text}</Text>
              </View>
            );
          case 'question':
            return <QuestionCard key={it.id} reply={it.reply} />;
          case 'feedback':
            return <FeedbackCard key={it.id} feedback={it.feedback} draft={onBreak} tip={it.tip} />;
          case 'support':
            return (
              <View key={it.id} style={styles.support}>
                <Ionicons name="heart-outline" size={16} color={colors.rose} />
                <Text style={styles.supportText}>{it.text}</Text>
              </View>
            );
        }
      })}

      {phase === 'loading' && <Text style={styles.thinking}>Grace is thinking…</Text>}

      {phase === 'answer' && (
        <View style={{ gap: spacing.sm }}>
          <TextInput
            value={answer}
            onChangeText={setAnswer}
            multiline
            placeholder={onBreak ? 'Your first draft of an answer…' : 'Your answer…'}
            placeholderTextColor={colors.muted}
            style={styles.input}
            accessibilityLabel="Your answer"
          />
          <PrimaryButton label="Send to Grace" disabled={!answer.trim()} onPress={send} />
          {answered && (
            <Text style={styles.link} onPress={() => setPhase('after')} accessibilityRole="button">
              End session
            </Text>
          )}
        </View>
      )}

      {phase === 'gap' && (
        <GlassCard>
          <GapStoryCoach draft={onBreak} onResult={onGapResult} />
          {lastTranscript && (
            <View style={{ marginTop: spacing.lg, gap: spacing.sm }}>
              {savedBest ? (
                <Text style={styles.saved}>Saved as your best version.</Text>
              ) : (
                <Chip label="Save as my best version" onPress={() => (setBestGapStory(lastTranscript), setSavedBest(true))} />
              )}
              <Text style={styles.link} onPress={() => setPhase('after')} accessibilityRole="button">
                End session
              </Text>
            </View>
          )}
          {bestGapStory && (
            <View style={styles.best}>
              <Text style={styles.bestLabel}>Your best version</Text>
              <Text style={type.body}>{bestGapStory}</Text>
            </View>
          )}
        </GlassCard>
      )}

      {phase === 'after' && mode && (
        <GlassCard>
          <ConfidenceSlider value={after} onChange={setAfter} label={`And now, how confident do you feel about ${CHOICE_TOPIC[mode]}?`} />
          <PrimaryButton label="Finish session" onPress={finish} style={{ marginTop: spacing.lg }} />
        </GlassCard>
      )}

      {phase === 'done' && (
        <>
          <GlassCard strong>
            <SectionLabel>Session done</SectionLabel>
            <Text style={styles.nextTime}>Next time we'll practise: {lowerFirst(focus ?? 'your gap story, one more time')}.</Text>
            <Text style={type.bodyMuted}>
              {scores.length} answer{scores.length === 1 ? '' : 's'} practised. Your skills, streak and Today list have been updated.
            </Text>
            {hard && (
              <View style={[styles.support, { marginTop: spacing.md }]}>
                <Ionicons name="heart-outline" size={16} color={colors.rose} />
                <Text style={styles.supportText}>{SUPPORT}</Text>
              </View>
            )}
          </GlassCard>
          <Text style={styles.link} onPress={() => (setMode(null), setItems([]), setPhase('pick'))} accessibilityRole="button">
            Practise something else
          </Text>
        </>
      )}

      {trend.length > 0 && (phase === 'pick' || phase === 'done') && (
        <GlassCard>
          <SectionLabel>Confidence, before and after</SectionLabel>
          <ConfidenceTrend points={trend} />
        </GlassCard>
      )}
    </View>
  );
}

function Bubble({ children }: { children: string }) {
  return (
    <View style={styles.graceRow}>
      <GraceAvatar size={28} />
      <View style={styles.graceBubble}>
        <Text style={styles.graceText}>{children}</Text>
      </View>
    </View>
  );
}

function QuestionCard({ reply }: { reply: GraceReply }) {
  const [showHint, setShowHint] = useState(false);
  if (!reply.question) return null;
  return (
    <GlassCard strong>
      <Text style={styles.qKicker}>Question</Text>
      <Text style={styles.question}>{reply.question}</Text>
      {reply.code && (
        <View style={styles.code}>
          <Text style={styles.codeText}>{reply.code}</Text>
        </View>
      )}
      {reply.starHint && (
        <>
          <Text style={styles.link} onPress={() => setShowHint((v) => !v)} accessibilityRole="button">
            {showHint ? 'Hide STAR hint' : 'Show STAR hint'}
          </Text>
          {showHint && <Text style={styles.hint}>{reply.starHint}</Text>}
        </>
      )}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  name: { fontFamily: fonts.serif, fontSize: 30, lineHeight: 34, color: colors.text },
  tag: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(232, 201, 160, 0.5)',
    backgroundColor: 'rgba(232, 201, 160, 0.1)',
  },
  tagText: { fontFamily: fonts.bodyMedium, fontSize: 11, letterSpacing: 0.4, color: colors.goldLight },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  graceRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  graceBubble: {
    flex: 1,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderBottomLeftRadius: 6,
    backgroundColor: 'rgba(246, 238, 247, 0.08)',
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  graceText: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.text },
  userBubble: {
    alignSelf: 'flex-end',
    maxWidth: '88%',
    padding: spacing.md,
    borderRadius: radius.lg,
    borderBottomRightRadius: 6,
    backgroundColor: 'rgba(232, 201, 160, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(232, 201, 160, 0.35)',
  },
  userText: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.text },
  qKicker: { fontFamily: fonts.bodyMedium, fontSize: 11, letterSpacing: 1, textTransform: 'uppercase', color: colors.gold },
  question: { fontFamily: fonts.serif, fontSize: 22, lineHeight: 27, color: colors.text, marginTop: spacing.xs },
  code: { marginTop: spacing.md, padding: spacing.md, borderRadius: radius.md, backgroundColor: 'rgba(0, 0, 0, 0.35)' },
  codeText: { fontFamily: 'monospace', fontSize: 12, lineHeight: 18, color: colors.goldLight },
  hint: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted, marginTop: spacing.xs },
  input: {
    minHeight: 110,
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
  link: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.gold, textAlign: 'center', marginTop: spacing.sm },
  thinking: { fontFamily: fonts.serifItalic, fontSize: 16, color: colors.muted },
  support: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  supportText: { flex: 1, fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.rose },
  nextTime: { fontFamily: fonts.serif, fontSize: 22, lineHeight: 27, color: colors.text, marginBottom: spacing.sm },
  saved: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.success },
  best: { marginTop: spacing.lg, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: 'rgba(168, 213, 186, 0.4)', gap: spacing.xs },
  bestLabel: { fontFamily: fonts.bodyMedium, fontSize: 11, letterSpacing: 1, textTransform: 'uppercase', color: colors.success },
});
