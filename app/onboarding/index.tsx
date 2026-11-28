/**
 * Owner: Reva. Placeholder: replace with Welcome + the gap-status question.
 * The two buttons below exist only so the team can get past onboarding while it is being built.
 */
import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { GlassCard, PrimaryButton, Screen, SerifHeadline } from '@/components/ui';
import { useActions } from '@/state/store';
import { colors, fonts } from '@/theme';

export default function OnboardingScreen() {
  const { setGapStatus, resetDemo } = useActions();
  return (
    <Screen contentStyle={{ justifyContent: 'center' }}>
      <SerifHeadline text={'Your experience\nnever expired.'} accent="never expired." size={44} />
      <GlassCard>
        <Text style={styles.body}>Placeholder. Owner: Reva · app/onboarding/index.tsx</Text>
        <Text style={styles.q}>Where are you right now?</Text>
      </GlassCard>
      <PrimaryButton
        label="I've had a break and I'm ready to return"
        onPress={() => {
          setGapStatus('returning');
          router.replace('/home');
        }}
      />
      <PrimaryButton
        label="I'm on a break right now"
        onPress={() => {
          setGapStatus('onBreak');
          router.replace('/home');
        }}
      />
      <Text
        style={styles.link}
        onPress={() => {
          resetDemo('meera');
          router.replace('/home');
        }}
      >
        Skip: load Meera demo
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { fontFamily: fonts.body, color: colors.muted, fontSize: 13, marginBottom: 8 },
  q: { fontFamily: fonts.serif, color: colors.text, fontSize: 24 },
  link: { fontFamily: fonts.bodyMedium, color: colors.muted, textAlign: 'center', textDecorationLine: 'underline' },
});
