import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassCard } from '@/components/ui';
import { colors, fonts, spacing } from '@/theme';

export function LinkCard({ href, title, subtitle }: { href: Href; title: string; subtitle: string }) {
  return (
    <Pressable onPress={() => router.push(href)} accessibilityRole="link" style={({ pressed }) => pressed && { opacity: 0.85 }}>
      <GlassCard>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.sub}>{subtitle}</Text>
          </View>
          <Text style={styles.chev}>›</Text>
        </View>
      </GlassCard>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  title: { fontFamily: fonts.serif, fontSize: 22, color: colors.text },
  sub: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginTop: 2 },
  chev: { fontFamily: fonts.body, fontSize: 28, color: colors.gold },
});
