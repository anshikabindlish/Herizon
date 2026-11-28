/** Owner: Anshika. Must handle gapStatus 'returning' and 'onBreak'. */
import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Placeholder } from '@/components/ui';
import { colors, fonts, TAB_BAR_SPACE } from '@/theme';

export default function TermsScreen() {
  return (
    <View style={{ flex: 1 }}>
      <Placeholder title="My terms" owner="Anshika" file="app/(tabs)/terms/index.tsx" withTabBar />
      <Link href="/settings" style={styles.link}>
        <Text style={styles.linkText}>Settings ›</Text>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  link: { position: 'absolute', right: 24, bottom: TAB_BAR_SPACE, padding: 8 },
  linkText: { fontFamily: fonts.bodyMedium, color: colors.gold, fontSize: 15 },
});
