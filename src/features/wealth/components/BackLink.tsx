import { router } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, fonts } from '@/theme';

export function BackLink({ label = 'HerWealth' }: { label?: string }) {
  return (
    <Pressable
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/wealth'))}
      accessibilityRole="button"
      style={{ alignSelf: 'flex-start' }}
    >
      <Text style={styles.back}>‹ {label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({ back: { fontFamily: fonts.bodyMedium, color: colors.muted, fontSize: 15 } });
