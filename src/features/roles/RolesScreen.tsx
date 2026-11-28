import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { ModeBadge, PrimaryButton, Screen, SerifHeadline } from '@/components/ui';
import { useActions, useProfile } from '@/state/store';
import { colors, fonts, spacing } from '@/theme';

import { RoleCardView } from './components/RoleCardView';
import { RoleDeck } from './components/RoleDeck';
import { ROLE_CARDS } from './roles';

/** Screen 5: MarketBridge roles (returning: roles to apply for now; on break: roles to watch). */
export function RolesScreen() {
  const profile = useProfile();
  const { updateProfile } = useActions();
  const onBreak = profile.gapStatus === 'onBreak';
  const start = Math.max(0, ROLE_CARDS.findIndex((r) => r.id === profile.targetRoleId));
  const [index, setIndex] = useState(start);

  return (
    <Screen>
      <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} accessibilityRole="button" style={{ alignSelf: 'flex-start' }}>
        <Text style={styles.back}>‹ Back</Text>
      </Pressable>
      <Animated.View entering={FadeInDown.duration(600)} style={{ gap: spacing.sm }}>
        <View style={styles.headRow}>
          <Text style={styles.eyebrow}>MarketBridge</Text>
          <ModeBadge />
        </View>
        <SerifHeadline
          text={onBreak ? 'Roles to\nwatch' : 'Roles that fit\nyou now'}
          accent={onBreak ? 'watch' : 'you now'}
          size={40}
        />
        <Text style={styles.sub}>
          {onBreak
            ? 'No applying yet. See where your experience leads and what small habit keeps each door open.'
            : 'Matched to your experience, including what you did during your break.'}
        </Text>
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(700).delay(120)}>
        <RoleDeck
          items={ROLE_CARDS}
          index={index}
          onIndex={setIndex}
          keyOf={(r) => r.id}
          label={(r) => `${r.title}, ${r.fit}`}
          renderCard={(role) => (
            <RoleCardView role={role} onBreak={onBreak} selected={profile.targetRoleId === role.id} onSelect={() => updateProfile({ targetRoleId: role.id })} />
          )}
        />
      </Animated.View>

      <PrimaryButton label={onBreak ? 'See my living resume' : 'Continue to my resume'} onPress={() => router.push('/worth/resume')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { fontFamily: fonts.bodyMedium, color: colors.muted, fontSize: 15 },
  headRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  eyebrow: { fontFamily: fonts.bodyMedium, fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase', color: colors.gold },
  sub: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
});
