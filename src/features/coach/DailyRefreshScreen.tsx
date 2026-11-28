/** Owner: Ishika. Daily refresh (screen 15): streak calendar, one quiz question a day, skill bars. */
import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { GlassCard, ModeBadge, Screen, SerifHeadline } from '@/components/ui';
import { useGapStatus } from '@/state/store';
import { colors, fonts } from '@/theme';

import { SectionLabel, SkillBars } from './components/PlanParts';
import { Quiz } from './components/Quiz';
import { MonthCalendar, StreakSummary } from './components/Streak';
import { useSkills } from './progressStore';
import { useCoachSync } from './useCoachSync';

export function DailyRefreshScreen() {
  useCoachSync();
  const skills = useSkills();
  const onBreak = useGapStatus() === 'onBreak';
  return (
    <Screen withTabBar>
      <Text style={styles.back} onPress={() => (router.canGoBack() ? router.back() : router.replace('/grow'))} accessibilityRole="link">
        ‹ Grow
      </Text>
      <ModeBadge />
      <SerifHeadline text={'Daily refresh,\ntwo minutes.'} accent="two minutes." />

      <GlassCard strong>
        <Quiz />
      </GlassCard>

      <GlassCard>
        <StreakSummary />
      </GlassCard>

      <GlassCard>
        <MonthCalendar />
      </GlassCard>

      <GlassCard>
        <SectionLabel>{onBreak ? "Skills you're keeping warm" : "Skills you're rebuilding"}</SectionLabel>
        <SkillBars skills={skills} />
      </GlassCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { fontFamily: fonts.bodyMedium, color: colors.muted, fontSize: 15 },
});
