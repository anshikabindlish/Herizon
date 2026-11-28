import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { ModeBadge, Screen, SerifHeadline } from '@/components/ui';
import { meeraBio } from '@/data/meera';
import { useActions, usePlan, useProfile } from '@/state/store';
import type { PlanTask } from '@/state/types';
import { colors, fonts, spacing } from '@/theme';

import { OptInSheet, useOptInSheet } from '../notifications';
import { ProgressRing } from './components/ProgressRing';
import { QuickLog } from './components/QuickLog';
import { ReadyToReturnCard } from './components/ReadyToReturnCard';
import { Tiles, type Tile } from './components/Tiles';
import { TodayList } from './components/TodayList';
import {
  currentWeek,
  greeting,
  keepWarmMonthlyTarget,
  ON_BREAK_TODAY_FALLBACK,
  RETURNING_TODAY_FALLBACK,
  totalWeeks,
} from './homeData';

const RETURNING_TILES: Tile[] = [
  { href: '/worth/roles', title: 'Roles', sub: 'Matched to your experience' },
  { href: '/terms/offers', title: 'Offers', sub: 'Employers pitch to your terms' },
  { href: '/chat', title: 'Companion', sub: "Talk it through with Neha's story" },
  { href: '/home/opportunities', title: 'Opportunities', sub: 'Returnships, training, events' },
];

const ON_BREAK_TILES: Tile[] = [
  { href: '/worth/roles', title: 'Roles to watch', sub: "What's changing in your field" },
  { href: '/chat', title: 'Companion', sub: "Talk it through with Neha's story" },
];

function Rise({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  return <Animated.View entering={FadeInDown.duration(600).delay(delay)}>{children}</Animated.View>;
}

/** Screen 14: Home. Adapts to gapStatus. */
export function HomeScreen() {
  const profile = useProfile();
  const plan = usePlan();
  const { setPlan } = useActions();
  const params = useLocalSearchParams<{ log?: string }>();
  const logRef = useRef<ComponentRef<typeof TextInput>>(null);
  const optIn = useOptInSheet();

  const onBreak = profile.gapStatus === 'onBreak';
  const fallback = onBreak ? ON_BREAK_TODAY_FALLBACK : RETURNING_TODAY_FALLBACK;
  const fromPlan = (plan.today?.length ?? 0) > 0;
  const [localToday, setLocalToday] = useState<PlanTask[]>(fallback);
  useEffect(() => setLocalToday(fallback), [onBreak]); // eslint-disable-line react-hooks/exhaustive-deps
  const today = fromPlan ? plan.today : localToday;

  // Deep link from the "log something" notification: focus the quick-add.
  useEffect(() => {
    if (params.log && onBreak) setTimeout(() => logRef.current?.focus(), 500);
  }, [params.log, onBreak]);

  const toggle = (id: string) => {
    const task = today.find((t) => t.id === id);
    if (!task) return;
    const next = today.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
    // Ticking a keep-warm task counts as a keep-warm session (and un-ticking takes it back).
    const keepWarmDelta = onBreak && task.kind === 'keepWarm' ? (task.done ? -1 : 1) : 0;
    if (fromPlan) setPlan({ today: next });
    else setLocalToday(next);
    if (keepWarmDelta) setPlan({ keepWarmSessionsThisMonth: Math.max(0, (plan.keepWarmSessionsThisMonth ?? 0) + keepWarmDelta) });
  };

  const week = currentWeek(plan);
  const weeks = totalWeeks(plan, profile.timeline);
  const sessions = plan.keepWarmSessionsThisMonth ?? 0;
  const target = keepWarmMonthlyTarget(profile.stayReadyPace);

  return (
    <Screen withTabBar>
      <Rise>
        <View style={styles.top}>
          <ModeBadge />
        </View>
        <SerifHeadline text={`${greeting()},\n${meeraBio.name}`} accent={meeraBio.name} size={40} style={{ marginTop: spacing.md }} />
        <Text style={styles.sub}>
          {onBreak ? 'Rest counts too. Here’s a light way to stay ready.' : 'One small step today is plenty.'}
        </Text>
      </Rise>

      <Rise delay={100}>
        {onBreak ? (
          <ProgressRing
            progress={sessions / target}
            big={String(sessions)}
            small={sessions === 1 ? 'keep-warm session' : 'keep-warm sessions'}
            caption={`Stay ready · this month · ${profile.stayReadyPace === 'steady' ? 'steady pace' : 'light pace'}`}
            tone="rose"
          />
        ) : (
          <ProgressRing progress={week / weeks} big={`Week ${week}`} small={`of ${weeks}`} caption="Your return plan" />
        )}
      </Rise>

      <Rise delay={200}>
        <TodayList
          items={today}
          onToggle={toggle}
          footnote={onBreak ? 'Anything you skip simply waits. No catching up needed.' : 'Missed something? It quietly rolls forward.'}
        />
      </Rise>

      {onBreak && (
        <Rise delay={260}>
          <QuickLog ref={logRef} />
        </Rise>
      )}

      {onBreak && (
        <Rise delay={320}>
          <ReadyToReturnCard />
        </Rise>
      )}

      <Rise delay={onBreak ? 380 : 280}>
        <Tiles tiles={onBreak ? ON_BREAK_TILES : RETURNING_TILES} />
      </Rise>

      <OptInSheet visible={optIn.visible} onClose={optIn.close} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sub: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: colors.muted, marginTop: spacing.sm },
});
