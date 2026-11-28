/** Owner: Ishika. Grow tab: the Gap Coach. Sub-tabs: Today · My plan · Interview prep. */
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Chip, ModeBadge, Screen, SerifHeadline } from '@/components/ui';
import { useGapStatus } from '@/state/store';
import { spacing } from '@/theme';

import { MyPlan } from './components/MyPlan';
import { GraceChat } from './grace/GraceChat';
import { TodayTab } from './components/TodayTab';
import { useCoachSync } from './useCoachSync';

type Tab = 'today' | 'plan' | 'prep';
const TABS: { id: Tab; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'plan', label: 'My plan' },
  { id: 'prep', label: 'Interview prep' },
];

export function GrowScreen() {
  const onBreak = useGapStatus() === 'onBreak';
  useCoachSync();
  // Deep link for other screens, e.g. Employer offers: /grow?tab=prep&offer=employer-a
  const params = useLocalSearchParams<{ tab?: string; offer?: string }>();
  const [tab, setTab] = useState<Tab>(params.tab === 'prep' || params.offer ? 'prep' : params.tab === 'plan' ? 'plan' : 'today');

  return (
    <Screen withTabBar>
      <ModeBadge />
      <SerifHeadline
        text={onBreak ? 'Stay ready,\nat your own pace.' : 'Grow, one week\nat a time.'}
        accent={onBreak ? 'at your own pace.' : 'at a time.'}
      />
      <View style={styles.tabs} accessibilityRole="tablist">
        {TABS.map((t) => (
          <Chip key={t.id} label={t.label} selected={tab === t.id} onPress={() => setTab(t.id)} />
        ))}
      </View>
      {tab === 'today' && <TodayTab onOpenPrep={() => setTab('prep')} />}
      {tab === 'plan' && <MyPlan />}
      {tab === 'prep' && <GraceChat initialOfferId={params.offer} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
