/**
 * Owner: Ishika. Companion chat (screen 10). Each reply has up to three parts:
 *   1. "From <name>'s story": her real words as a first-person quote (sections "in her words"),
 *      or a third-person relay of conversation notes (never in quotation marks). A source chip opens
 *      the exact excerpt.
 *   2. "General tip": the AI companion's own advice, never written as if she said it.
 *   3. A gentle support line when she sounds overwhelmed.
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

import { AmbientBackground, ModeBadge } from '@/components/ui';
import { useGapStatus } from '@/state/store';
import { colors, fonts, radius, spacing, type } from '@/theme';
import { SafeAreaView } from 'react-native-safe-area-context';

import { sendCompanionMessage, type ChatTurn, type CompanionReply } from './api';
import { Avatar } from './Avatar';
import { getCompanion, sectionLabel, type Companion } from './companions';

type Msg = { id: number; role: 'user'; text: string } | { id: number; role: 'companion'; reply: CompanionReply };

/** Messages rise in gently. */
function RiseIn({ children }: { children: React.ReactNode }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withTiming(1, { duration: 450, easing: Easing.out(Easing.cubic) });
  }, [t]);
  const style = useAnimatedStyle(() => ({ opacity: t.value, transform: [{ translateY: (1 - t.value) * 14 }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

function TypingDots() {
  const dots = [useSharedValue(0.3), useSharedValue(0.3), useSharedValue(0.3)];
  useEffect(() => {
    dots.forEach((d, i) => {
      d.value = withDelay(i * 160, withRepeat(withSequence(withTiming(1, { duration: 380 }), withTiming(0.3, { duration: 380 })), -1));
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const styles3 = dots.map((d) => useAnimatedStyle(() => ({ opacity: d.value, transform: [{ translateY: (1 - d.value) * 3 }] }))); // eslint-disable-line react-hooks/rules-of-hooks
  return (
    <View style={styles.typing} accessibilityLabel="Companion is typing">
      {styles3.map((s, i) => (
        <Animated.View key={i} style={[styles.dot, s]} />
      ))}
    </View>
  );
}

function ReplyCard({ c, reply, onSource }: { c: Companion; reply: CompanionReply; onSource: (r: NonNullable<CompanionReply['fromStory']>) => void }) {
  const story = reply.fromStory;
  if (reply.crisis && reply.supportLine) {
    // Crisis safety: only the support line, nothing else competing with it.
    return (
      <View style={[styles.reply, styles.crisis]} accessibilityRole="alert">
        <Ionicons name="heart" size={20} color={colors.rose} />
        <Text style={styles.crisisText}>{reply.supportLine}</Text>
      </View>
    );
  }
  return (
    <View style={styles.reply}>
      {reply.offline && <Text style={styles.offline}>We couldn't reach {c.firstName}'s story just now, so here's a general tip while we reconnect.</Text>}
      {story && (
        <View style={{ gap: spacing.sm }}>
          <Text style={styles.label}>From {c.firstName}'s story</Text>
          {story.isDirectQuote ? (
            // Her real words, verbatim, in the first person.
            <View style={styles.quote}>
              <Text style={styles.quoteMark}>“</Text>
              <Text style={styles.quoteText}>{story.sourceExcerpt}</Text>
              <Text style={styles.quoteBy}>{c.name}, in her words</Text>
            </View>
          ) : (
            <Text style={styles.relay}>{story.text}</Text>
          )}
          <Pressable onPress={() => onSource(story)} accessibilityRole="button" style={styles.sourceChip}>
            <Ionicons name="document-text-outline" size={13} color={colors.goldLight} />
            <Text style={styles.sourceText}>Source: {sectionLabel(story.chunkId)}</Text>
          </Pressable>
        </View>
      )}
      {!!reply.generalTip.text && (
      <View style={{ gap: spacing.xs }}>
        <Text style={styles.label}>General tip</Text>
        <Text style={styles.tip}>{reply.generalTip.text}</Text>
        <Text style={type.caption}>From your AI companion</Text>
      </View>
      )}
      {reply.supportLine && (
        <View style={styles.support}>
          <Ionicons name="heart-outline" size={16} color={colors.rose} />
          <Text style={styles.supportText}>{reply.supportLine}</Text>
        </View>
      )}
    </View>
  );
}

export function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = getCompanion(id);
  const gapStatus = useGapStatus();
  const starter = c?.starter(gapStatus);
  const [input, setInput] = useState(starter?.prefill ? starter.text : '');
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [typing, setTyping] = useState(false);
  const [sheet, setSheet] = useState<NonNullable<CompanionReply['fromStory']> | null>(null);
  const nextId = useRef(1);
  const scroll = useRef<ScrollViewInstance>(null);

  if (!c) {
    return (
      <View style={styles.root}>
        <AmbientBackground />
        <SafeAreaView style={styles.center}>
          <Text style={type.body}>We couldn't find that companion.</Text>
          <Text style={styles.back} onPress={() => router.replace('/circle')}>
            ‹ Back to HerCircle
          </Text>
        </SafeAreaView>
      </View>
    );
  }

  const send = async (text = input) => {
    const message = text.trim();
    if (!message || typing) return;
    setInput('');
    const history: ChatTurn[] = msgs.map((m) => (m.role === 'user' ? { role: 'user', text: m.text } : { role: 'companion', text: m.reply.generalTip.text }));
    setMsgs((xs) => [...xs, { id: nextId.current++, role: 'user', text: message }]);
    setTyping(true);
    const reply = await sendCompanionMessage({ companionId: c.id, message, history, gapStatus });
    setTyping(false);
    setMsgs((xs) => [...xs, { id: nextId.current++, role: 'companion', reply }]);
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 80);
  };

  return (
    <View style={styles.root}>
      <AmbientBackground />
      <SafeAreaView style={styles.root} edges={['top', 'left', 'right', 'bottom']}>
        <ScrollView ref={scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.back} onPress={() => (router.canGoBack() ? router.back() : router.replace('/circle'))} accessibilityRole="link">
            ‹ HerCircle
          </Text>

          <View style={styles.header}>
            <Avatar name={c.name} image={c.photo} accent={c.accent} size={88} ring dashed={c.isSample} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.name}>{c.name}</Text>
              <Text style={type.caption}>{c.subtitle}</Text>
              <View style={[styles.tag, c.isSample && styles.sampleTag]}>
                <Text style={[styles.tagText, c.isSample && { color: colors.muted }]}>{c.tag}</Text>
              </View>
            </View>
          </View>
          <ModeBadge />
          {c.isSample && <Text style={styles.sampleNote}>Sample persona: real stories coming soon. Replies here are general tips only.</Text>}

          {msgs.length === 0 && starter && !starter.prefill && (
            <Pressable onPress={() => send(starter.text)} style={styles.starter} accessibilityRole="button">
              <Text style={styles.starterText}>{starter.text}</Text>
            </Pressable>
          )}

          {msgs.map((m) => (
            <RiseIn key={m.id}>
              {m.role === 'user' ? (
                <View style={styles.userBubble}>
                  <Text style={styles.userText}>{m.text}</Text>
                </View>
              ) : (
                <View style={styles.companionRow}>
                  <Avatar name={c.name} image={c.face} accent={c.accent} size={30} />
                  <View style={{ flex: 1 }}>
                    {c.isSample && <Text style={styles.bubbleTag}>Sample persona</Text>}
                    <ReplyCard c={c} reply={m.reply} onSource={setSheet} />
                  </View>
                </View>
              )}
            </RiseIn>
          ))}
          {typing && <TypingDots />}

          <View style={styles.composer}>
            <TextInput
              value={input}
              onChangeText={setInput}
              multiline
              placeholder={`Ask about ${c.isSample ? 'returning to work' : `${c.firstName}'s experience`}…`}
              placeholderTextColor={colors.muted}
              style={styles.input}
              accessibilityLabel="Your message"
            />
            <Pressable onPress={() => send()} disabled={!input.trim() || typing} accessibilityRole="button" accessibilityLabel="Send" style={[styles.sendBtn, (!input.trim() || typing) && { opacity: 0.4 }]}>
              <Ionicons name="arrow-up" size={20} color={colors.onGold} />
            </Pressable>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>An AI companion, not {c.name} herself.</Text>
            <Text style={styles.footerText}>Feeling overwhelmed? You don't have to do this alone. Reach out to someone you trust.</Text>
          </View>
        </ScrollView>
      </SafeAreaView>

      <Modal visible={!!sheet} transparent animationType="slide" onRequestClose={() => setSheet(null)}>
        <Pressable style={styles.scrim} onPress={() => setSheet(null)} accessibilityLabel="Close source" />
        <View style={styles.sheet}>
          <View style={styles.grabber} />
          <Text style={styles.label}>Source · {sheet ? sectionLabel(sheet.chunkId) : ''}</Text>
          <Text style={styles.sheetExcerpt} selectable>
            {sheet?.sourceExcerpt}
          </Text>
          <Text style={type.caption}>
            {c.sourceLabel}. {sheet?.isDirectQuote ? 'These are her exact words.' : "These are notes of what she shared, not her exact words."}
          </Text>
          <Text style={styles.close} onPress={() => setSheet(null)} accessibilityRole="button">
            Close
          </Text>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  content: { padding: spacing.xl, gap: spacing.lg, flexGrow: 1 },
  back: { fontFamily: fonts.bodyMedium, color: colors.muted, fontSize: 15 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  name: { fontFamily: fonts.serif, fontSize: 28, lineHeight: 32, color: colors.text },
  tag: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(232, 201, 160, 0.45)',
    backgroundColor: 'rgba(232, 201, 160, 0.08)',
  },
  tagText: { fontFamily: fonts.bodyMedium, fontSize: 11, color: colors.goldLight },
  sampleTag: { borderColor: colors.glassBorder, backgroundColor: 'transparent', borderStyle: 'dashed' },
  sampleNote: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  starter: { padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: 'rgba(232, 201, 160, 0.4)', borderStyle: 'dashed' },
  starterText: { fontFamily: fonts.body, fontSize: 14, color: colors.goldLight },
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
  companionRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  bubbleTag: { fontFamily: fonts.bodyMedium, fontSize: 10, letterSpacing: 0.6, textTransform: 'uppercase', color: colors.muted, marginBottom: 4 },
  reply: {
    padding: spacing.lg,
    gap: spacing.lg,
    borderRadius: radius.lg,
    borderTopLeftRadius: 6,
    backgroundColor: 'rgba(246, 238, 247, 0.07)',
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  offline: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  crisis: { borderColor: colors.rose, backgroundColor: 'rgba(243, 167, 191, 0.10)', flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  crisisText: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 23, color: colors.text },
  label: { fontFamily: fonts.bodyMedium, fontSize: 11, letterSpacing: 1, textTransform: 'uppercase', color: colors.gold },
  quote: {
    padding: spacing.md,
    paddingTop: spacing.lg,
    borderRadius: radius.md,
    borderBottomLeftRadius: 4,
    backgroundColor: 'rgba(243, 167, 191, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(243, 167, 191, 0.35)',
  },
  quoteMark: { position: 'absolute', top: -6, left: 10, fontFamily: fonts.serif, fontSize: 40, color: colors.rose },
  quoteText: { fontFamily: fonts.serifItalic, fontSize: 18, lineHeight: 25, color: colors.text },
  quoteBy: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, marginTop: spacing.sm },
  relay: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.text },
  sourceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(232, 201, 160, 0.45)',
  },
  sourceText: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.goldLight },
  tip: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.text },
  support: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  supportText: { flex: 1, fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.rose },
  typing: { flexDirection: 'row', gap: 6, paddingLeft: 40, paddingVertical: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.goldLight },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm, marginTop: spacing.sm },
  input: {
    flex: 1,
    minHeight: 52,
    maxHeight: 160,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: 'rgba(20, 11, 28, 0.55)',
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 21,
    textAlignVertical: 'top',
  },
  sendBtn: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.gold },
  footer: { gap: 4, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.glassBorder },
  footerText: { fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: colors.muted, textAlign: 'center' },
  scrim: { flex: 1, backgroundColor: colors.overlay },
  sheet: {
    padding: spacing.xl,
    paddingBottom: spacing.xxxl,
    gap: spacing.md,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    backgroundColor: '#22142C',
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  grabber: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.glassBorder },
  sheetExcerpt: { fontFamily: fonts.body, fontSize: 15, lineHeight: 23, color: colors.text },
  close: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.gold, textAlign: 'center', marginTop: spacing.sm },
});
