import { router } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { useGapStatus } from '../../state/store';
import { colors, fonts, spacing } from '../../theme/tokens';
import { GlassCard } from './GlassCard';
import { ModeBadge } from './ModeBadge';
import { Screen } from './Screen';
import { SerifHeadline } from './SerifHeadline';

interface Props {
  title: string;
  owner: 'Anshika' | 'Ishika' | 'Reva';
  file: string;
  withTabBar?: boolean;
  showBack?: boolean;
}

/** Temporary scaffold screen. Delete once the real screen lands. */
export function Placeholder({ title, owner, file, withTabBar = false, showBack = false }: Props) {
  const gapStatus = useGapStatus();
  return (
    <Screen withTabBar={withTabBar}>
      {showBack && (
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}>
          <Text style={styles.back}>‹ Back</Text>
        </Pressable>
      )}
      <ModeBadge />
      <SerifHeadline text={`${title}\nby ${owner}`} accent={owner} />
      <GlassCard>
        <Text style={styles.body}>Placeholder. Owner: {owner}</Text>
        <Text style={styles.mono}>{file}</Text>
        <Text style={styles.body}>gapStatus: {String(gapStatus)}</Text>
      </GlassCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { fontFamily: fonts.bodyMedium, color: colors.muted, fontSize: 15 },
  body: { fontFamily: fonts.body, color: colors.muted, fontSize: 14, marginBottom: spacing.xs },
  mono: { fontFamily: fonts.bodyMedium, color: colors.gold, fontSize: 13, marginBottom: spacing.sm },
});
