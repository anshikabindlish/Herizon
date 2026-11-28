import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { Chip, GlassCard } from '@/components/ui';
import { colors, fonts, radius, spacing } from '@/theme';

import { formatDate } from '../format';
import { fetchLiveOpportunities, type LiveEvent, type LiveResult } from '../live';
import { CITY_SUGGESTIONS, useCity } from '../useCity';

interface Props {
  gapStatus: 'returning' | 'onBreak';
  interests: string[];
}

function Skeleton({ delay }: { delay: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [t]);
  const style = useAnimatedStyle(() => ({ opacity: 0.35 + t.value * 0.35 }));
  return (
    <Animated.View entering={FadeIn.delay(delay)}>
      <Animated.View style={[styles.skel, style]}>
        <View style={[styles.skelLine, { width: '35%' }]} />
        <View style={[styles.skelLine, { width: '80%', height: 16 }]} />
        <View style={[styles.skelLine, { width: '60%' }]} />
      </Animated.View>
    </Animated.View>
  );
}

function EventCard({ e, i }: { e: LiveEvent; i: number }) {
  return (
    <Animated.View entering={FadeInDown.duration(450).delay(i * 60)}>
      <GlassCard>
        <View style={styles.cardHead}>
          <View style={styles.type}>
            <Text style={styles.typeText}>{e.type}</Text>
          </View>
          <Text style={styles.date}>
            {formatDate(e.startDate)}
            {e.timeText ? ` · ${e.timeText}` : ''}
          </Text>
        </View>
        <Text style={styles.title}>{e.title}</Text>
        {!!e.organizer && <Text style={styles.org}>{e.organizer}</Text>}
        <Text style={styles.meta}>
          {e.online ? 'Online' : e.location || 'Location on the event page'}
          {e.cost ? ` · ${e.cost}` : ''}
        </Text>
        {!!e.whyRelevant && <Text style={styles.why}>{e.whyRelevant}</Text>}
        <View style={styles.foot}>
          <Text style={styles.unverified}>Found online · not verified by HERIZON</Text>
          <Pressable onPress={() => Linking.openURL(e.url)} accessibilityRole="link" hitSlop={8}>
            <Text style={styles.link}>{e.sourceDomain} ›</Text>
          </Pressable>
        </View>
      </GlassCard>
    </Animated.View>
  );
}

/** "Happening near you": live workshops found on the web for her city. */
export function LiveSection({ gapStatus, interests }: Props) {
  const { city, setCity } = useCity();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<LiveResult | null>(null);
  const run = useRef(0);
  const interestsKey = interests.join('|');

  const search = useCallback(
    async (c: string) => {
      const id = ++run.current;
      setLoading(true);
      const r = await fetchLiveOpportunities(c, gapStatus, interestsKey ? interestsKey.split('|') : []);
      if (id !== run.current) return; // a newer search started
      setResult(r);
      setLoading(false);
    },
    [gapStatus, interestsKey],
  );

  useEffect(() => {
    if (city) search(city);
  }, [city, search]);

  const choose = (c: string) => {
    setCity(c);
    setEditing(false);
    setDraft('');
  };

  return (
    <View style={{ gap: spacing.md }}>
      <View style={styles.headRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.h}>Happening near you</Text>
          <Text style={styles.sub}>Workshops and events found on the web just now.</Text>
        </View>
      </View>

      <View style={styles.cityRow}>
        <Text style={styles.cityLabel}>Near</Text>
        <Pressable onPress={() => setEditing((v) => !v)} accessibilityRole="button" accessibilityLabel={`City: ${city ?? ''}. Change city`} style={styles.cityPill}>
          <Text style={styles.cityText}>📍 {city ?? '…'}</Text>
          <Text style={styles.cityEdit}>{editing ? 'Done' : 'Change'}</Text>
        </Pressable>
        {!loading && city && (
          <Pressable onPress={() => search(city)} accessibilityRole="button" hitSlop={8}>
            <Text style={styles.refresh}>↻ Refresh</Text>
          </Pressable>
        )}
      </View>

      {editing && (
        <Animated.View entering={FadeInDown.duration(250)} style={{ gap: spacing.sm }}>
          <View style={styles.inputRow}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={() => draft.trim().length >= 2 && choose(draft)}
              placeholder="Type your city, e.g. Guelph, ON"
              placeholderTextColor="rgba(181, 169, 198, 0.6)"
              returnKeyType="search"
              autoFocus
              accessibilityLabel="Your city"
              style={styles.input}
              selectionColor={colors.gold}
            />
            <Pressable onPress={() => draft.trim().length >= 2 && choose(draft)} accessibilityRole="button" style={[styles.go, draft.trim().length < 2 && { opacity: 0.45 }]}>
              <Text style={styles.goText}>Search</Text>
            </Pressable>
          </View>
          <View style={styles.chips}>
            {CITY_SUGGESTIONS.map((c) => (
              <Chip key={c} label={c} selected={c === city} onPress={() => choose(c)} />
            ))}
          </View>
        </Animated.View>
      )}

      {loading && (
        <View style={{ gap: spacing.sm }}>
          <Text style={styles.searching}>Searching the web for workshops near {city}… this can take a few seconds.</Text>
          <Skeleton delay={0} />
          <Skeleton delay={120} />
        </View>
      )}

      {!loading && result && result.events.length === 0 && (
        <GlassCard>
          <Text style={styles.empty}>
            {result.source === 'unavailable'
              ? `${result.note ?? "Couldn't search right now."} The checked listings below are still here.`
              : `No upcoming workshops found near ${result.city} right now. Try a nearby city, or check back later.`}
          </Text>
        </GlassCard>
      )}

      {!loading && result?.events.map((e, i) => <EventCard key={`${e.title}-${e.startDate}`} e={e} i={i} />)}

      {!loading && result && result.events.length > 0 && (
        <Text style={styles.disclaimer}>
          Found with web search. Dates and details can change: always check the organiser's page before you go.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  headRow: { flexDirection: 'row', alignItems: 'flex-end' },
  h: { fontFamily: fonts.serif, fontSize: 26, color: colors.text },
  sub: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginTop: 2 },
  cityRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  cityLabel: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  cityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(245, 168, 119, 0.5)',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    backgroundColor: 'rgba(245, 168, 119, 0.1)',
  },
  cityText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text },
  cityEdit: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.gold },
  refresh: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.gold },
  inputRow: { flexDirection: 'row', gap: spacing.sm },
  input: {
    flex: 1,
    minWidth: 0,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: 'rgba(18, 14, 34, 0.45)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.text,
  },
  go: { borderRadius: radius.md, backgroundColor: colors.gold, paddingHorizontal: spacing.lg, justifyContent: 'center' },
  goText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.onGold },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  searching: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  skel: { borderRadius: radius.card, borderWidth: 1, borderColor: colors.glassBorder, backgroundColor: colors.glassFill, padding: spacing.lg, gap: spacing.sm },
  skelLine: { height: 11, borderRadius: 6, backgroundColor: 'rgba(244, 236, 230, 0.14)' },
  empty: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  type: { borderRadius: radius.pill, borderWidth: 1, borderColor: 'rgba(233, 161, 180, 0.55)', paddingHorizontal: spacing.sm + 2, paddingVertical: 2 },
  typeText: { fontFamily: fonts.bodyMedium, fontSize: 11, color: colors.rose },
  date: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.text },
  title: { fontFamily: fonts.serif, fontSize: 22, lineHeight: 26, color: colors.text, marginTop: spacing.md },
  org: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.goldLight, marginTop: 2 },
  meta: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginTop: 2 },
  why: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.text, marginTop: spacing.sm },
  foot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.md, gap: spacing.sm, flexWrap: 'wrap' },
  unverified: { fontFamily: fonts.body, fontSize: 11, color: colors.muted },
  link: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.gold },
  disclaimer: { fontFamily: fonts.body, fontSize: 11, lineHeight: 16, color: colors.muted, textAlign: 'center' },
});
