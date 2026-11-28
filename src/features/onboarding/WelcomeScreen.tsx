/**
 * 1 · Welcome. gapStatus isn't set yet, so this screen is the same for everyone.
 * "Sign in" has no account system behind it: it loads the Meera demo and goes Home
 * (proposed in docs/DESIGN_NOTES.md; it replaces the scaffold's "Skip: load Meera demo").
 */
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';

import { PrimaryButton, Screen } from '@/components/ui';
import { useActions } from '@/state/store';
import { colors, fonts, spacing, type } from '@/theme';

import { RiseIn } from './components';
import { ShimmerHeadline } from './welcome/ShimmerHeadline';
import { WelcomeScene } from './welcome/WelcomeScene';
import { useClock, useTilt } from './welcome/motion';

export function WelcomeScreen() {
  const { resetDemo } = useActions();
  const reduced = useReducedMotion();
  const clock = useClock(reduced);
  const tilt = useTilt(clock, reduced);

  return (
    <Screen scroll={false} contentStyle={styles.content}>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Opens the sample demo"
          hitSlop={12}
          onPress={() => {
            resetDemo('meera');
            router.replace('/home');
          }}
        >
          <Text style={styles.signIn}>Sign in</Text>
        </Pressable>
      </View>

      <Animated.View entering={FadeIn.duration(800)} style={styles.scene}>
        <WelcomeScene clock={clock} tilt={tilt} />
      </Animated.View>

      <RiseIn delay={200}>
        <ShimmerHeadline clock={clock} />
      </RiseIn>

      <View style={styles.bottom}>
        <RiseIn delay={350}>
          <PrimaryButton label="Begin my return" onPress={() => router.push('/onboarding/status')} />
        </RiseIn>
        <RiseIn delay={450}>
          <Text style={styles.footer}>Private by default · At your own pace</Text>
        </RiseIn>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { justifyContent: 'space-between', paddingTop: spacing.md, paddingBottom: spacing.xxl, gap: spacing.md },
  topBar: { flexDirection: 'row', justifyContent: 'flex-end' },
  signIn: { ...type.label, fontFamily: fonts.bodyMedium, color: colors.muted },
  scene: { flex: 1 },
  bottom: { gap: spacing.lg },
  footer: { ...type.caption, textAlign: 'center' },
});
