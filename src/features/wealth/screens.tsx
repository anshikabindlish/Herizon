/** HerWealth screens. Route files in app/(tabs)/wealth just render these. */
import { StyleSheet, Text, View } from 'react-native';

import { Disclaimer, ModeBadge, Screen, SerifHeadline } from '@/components/ui';
import { colors, fonts, spacing } from '@/theme';

import { BackLink } from './components/BackLink';
import { BenefitsList } from './components/BenefitsList';
import { BreakRunway } from './components/BreakRunway';
import { LinkCard } from './components/LinkCard';
import { ReturnSimulator } from './components/ReturnSimulator';
import { TakeHome } from './components/TakeHome';
import { useWealthInputs } from './useWealthInputs';

function Header({ text, accent, sub }: { text: string; accent: string; sub: string }) {
  return (
    <View style={{ gap: spacing.sm }}>
      <View style={styles.headRow}>
        <Text style={styles.eyebrow}>HerWealth</Text>
        <ModeBadge />
      </View>
      <SerifHeadline text={text} accent={accent} size={38} />
      <Text style={styles.sub}>{sub}</Text>
    </View>
  );
}

/** Tab root: adapts to gapStatus. */
export function WealthHomeScreen() {
  const { gapStatus } = useWealthInputs();
  const onBreak = gapStatus === 'onBreak';
  return (
    <Screen withTabBar>
      {onBreak ? (
        <>
          <Header text={'Your break\nrunway'} accent="runway" sub="How long your savings last on break, and what returning could look like. No rush." />
          <BreakRunway />
        </>
      ) : (
        <>
          <Header text={'Can I afford to\ncome back?'} accent="come back?" sub="Where your savings bottom out on each path, before the first paycheque." />
          <ReturnSimulator />
          <LinkCard href="/wealth/take-home" title="True take-home" subtitle="What actually lands each month" />
        </>
      )}
      <LinkCard href="/wealth/benefits" title="Money you might be missing" subtitle="Credits and benefits worth checking" />
      <Disclaimer />
    </Screen>
  );
}

export function TakeHomeScreen() {
  const { gapStatus } = useWealthInputs();
  return (
    <Screen withTabBar>
      <BackLink />
      <Header text={'True\ntake-home'} accent="take-home" sub="Gross pay minus everything working actually costs." />
      <TakeHome preview={gapStatus === 'onBreak'} />
      <Disclaimer />
    </Screen>
  );
}

export function BenefitsScreen() {
  return (
    <Screen withTabBar>
      <BackLink />
      <Header text={'Money you might\nbe missing'} accent="be missing" sub="Hand-picked programs worth a look, with official links." />
      <BenefitsList />
      <Disclaimer />
    </Screen>
  );
}

const styles = StyleSheet.create({
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  eyebrow: { fontFamily: fonts.bodyMedium, fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase', color: colors.gold },
  sub: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
});
