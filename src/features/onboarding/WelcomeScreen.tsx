/**
 * 1 · Welcome (simple version). The full horizon-sphere scene comes next.
 * gapStatus isn't set yet, so this screen is the same for everyone.
 */
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton, Screen, SerifHeadline } from '@/components/ui';
import { useActions } from '@/state/store';
import { colors, fonts, spacing, type } from '@/theme';

import { RiseIn } from './components';

export function WelcomeScreen() {
  const { resetDemo } = useActions();
  return (
    <Screen scroll={false} contentStyle={styles.content}>
      <View />
      <RiseIn delay={200} style={styles.center}>
        <SerifHeadline text={'Your experience\nnever expired.'} accent="never expired." size={44} align="center" />
      </RiseIn>
      <View style={styles.bottom}>
        <RiseIn delay={350}>
          <PrimaryButton label="Begin my return" onPress={() => router.push('/onboarding/status')} />
        </RiseIn>
        <RiseIn delay={450} style={styles.center}>
          <Text style={styles.footer}>Private by default · At your own pace</Text>
          {/* Team shortcut past onboarding (kept from the scaffold). */}
          <Pressable
            accessibilityRole="link"
            hitSlop={8}
            onPress={() => {
              resetDemo('meera');
              router.replace('/home');
            }}
          >
            <Text style={styles.skip}>Skip: load Meera demo</Text>
          </Pressable>
        </RiseIn>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { justifyContent: 'space-between', paddingBottom: spacing.xxl },
  center: { alignItems: 'center', gap: spacing.md },
  bottom: { gap: spacing.lg },
  footer: { ...type.caption, textAlign: 'center' },
  skip: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, opacity: 0.6, textDecorationLine: 'underline' },
});
