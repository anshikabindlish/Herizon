/** Owner: Ishika. Grow tab: the Gap Coach. Sub-tabs: Today · My plan · Interview prep. */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Chip, ModeBadge, Screen, SerifHeadline } from '@/components/ui';
import { useGapStatus } from '@/state/store';
import { spacing } from '@/theme';

import { MyPlan } from './components/MyPlan';
import { InterviewPrep } from './components/InterviewPrep';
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
  const [tab, setTab] = useState<Tab>('today');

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
      {tab === 'prep' && <InterviewPrep />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
