/** Owner: Anshika. Must handle gapStatus 'returning' and 'onBreak'. */
import { Link, type Href } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { GlassCard, ModeBadge, Screen, SerifHeadline } from '@/components/ui';
import { useGapStatus } from '@/state/store';
import { colors, fonts, spacing } from '@/theme';

const devLinks: { href: Href; label: string }[] = [
  { href: '/worth/dna', label: 'Professional DNA (Reva)' },
  { href: '/worth/roles', label: 'MarketBridge roles (Anshika)' },
  { href: '/worth/resume', label: 'Resume relaunch (Anshika)' },
  { href: '/chat', label: 'Companion chat (Ishika)' },
  { href: '/settings', label: 'Settings / demo switch (Anshika)' },
];

export default function HomeScreen() {
  const gapStatus = useGapStatus();
  return (
    <Screen withTabBar>
      <ModeBadge />
      <SerifHeadline text={'Home\nby Anshika'} accent="Anshika" />
      <GlassCard>
        <Text style={styles.body}>Placeholder · app/(tabs)/home/index.tsx · gapStatus: {String(gapStatus)}</Text>
      </GlassCard>
      <GlassCard>
        <Text style={styles.heading}>Scaffold links</Text>
        {devLinks.map((l) => (
          <Link key={l.label} href={l.href} style={styles.link}>
            {l.label} ›
          </Link>
        ))}
      </GlassCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { fontFamily: fonts.body, color: colors.muted, fontSize: 13 },
  heading: { fontFamily: fonts.bodyMedium, color: colors.text, fontSize: 14, marginBottom: spacing.sm },
  link: { fontFamily: fonts.body, color: colors.gold, fontSize: 15, paddingVertical: spacing.xs + 2 },
});
