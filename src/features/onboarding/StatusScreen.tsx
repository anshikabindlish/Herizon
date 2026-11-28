/** 1b · "Where are you right now?" Sets gapStatus. */
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ModeBadge, PrimaryButton, Screen, SerifHeadline } from '@/components/ui';
import { useActions, useGapStatus, type GapStatus } from '@/state/store';
import { spacing, type } from '@/theme';

import { RiseIn, SelectCard, StepHeader } from './components';

const OPTIONS: { value: GapStatus; title: string; subtitle: string }[] = [
  {
    value: 'returning',
    title: "I've had a break and I'm ready to return",
    subtitle: "Let's turn your experience into your next role",
  },
  {
    value: 'onBreak',
    title: "I'm on a break right now",
    subtitle: 'Stay ready at your own pace. No pressure to rush back',
  },
];

export function StatusScreen() {
  const stored = useGapStatus();
  const { setGapStatus } = useActions();
  const [choice, setChoice] = useState<GapStatus | null>(stored);

  return (
    <Screen>
      <StepHeader step={1} />

      <RiseIn delay={0}>
        <SerifHeadline text="Where are you right now?" accent="right now" size={38} />
      </RiseIn>

      <View style={styles.cards}>
        {OPTIONS.map((o, i) => (
          <RiseIn key={o.value} delay={80 + i * 80}>
            <SelectCard
              title={o.title}
              subtitle={o.subtitle}
              selected={choice === o.value}
              dimmed={choice != null && choice !== o.value}
              onPress={() => setChoice(o.value)}
            >
              {choice === o.value && <ModeBadge status={o.value} style={styles.badge} />}
            </SelectCard>
          </RiseIn>
        ))}
      </View>

      <RiseIn delay={260}>
        <Text style={styles.note}>You can change this any time.</Text>
      </RiseIn>

      <View style={styles.spacer} />

      <PrimaryButton
        label="Continue"
        disabled={!choice}
        onPress={() => {
          if (!choice) return;
          setGapStatus(choice);
          router.push('/onboarding/intake');
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  cards: { gap: spacing.lg, marginTop: spacing.md },
  badge: { marginTop: spacing.md },
  note: { ...type.bodyMuted, textAlign: 'center' },
  spacer: { flexGrow: 1, minHeight: spacing.lg },
});
