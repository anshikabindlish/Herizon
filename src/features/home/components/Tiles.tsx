import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassCard } from '@/components/ui';
import { colors, fonts, spacing } from '@/theme';

export interface Tile {
  href: Href;
  title: string;
  sub: string;
}

/** 2-column grid of glass tiles. */
export function Tiles({ tiles }: { tiles: Tile[] }) {
  return (
    <View style={styles.grid}>
      {tiles.map((t) => (
        <Pressable
          key={t.title}
          onPress={() => router.push(t.href)}
          accessibilityRole="link"
          style={({ pressed }) => [styles.cell, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }]}
        >
          <GlassCard style={{ flex: 1 }}>
            <Text style={styles.title}>{t.title}</Text>
            <Text style={styles.sub}>{t.sub}</Text>
            <Text style={styles.chev}>›</Text>
          </GlassCard>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  cell: { flexBasis: '47%', flexGrow: 1, minHeight: 110 },
  title: { fontFamily: fonts.serif, fontSize: 21, color: colors.text },
  sub: { fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: colors.muted, marginTop: 2, marginRight: spacing.md },
  chev: { position: 'absolute', right: 0, bottom: -4, fontFamily: fonts.body, fontSize: 22, color: colors.gold },
});
