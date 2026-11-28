import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { GlassCard, ModeBadge, PrimaryButton, Screen, SerifHeadline } from '@/components/ui';
import { publishCandidateProfile } from '@/lib/base44';
import { colors, fonts, spacing } from '@/theme';

import { FlipCard } from './components/FlipCard';
import { SourceBadge, ToggleRow } from './components/Shared';
import { EmployerFace, MyTermsFace } from './components/TermFaces';
import { TermsEditor } from './components/TermsEditor';
import { LinkCard } from './components/LinkCard';
import type { DataSource } from './types';
import { useTermsData } from './useTermsData';

/** Screen 7: HerTerms profile. */
export function TermsScreen() {
  const { onBreak, myTerms, candidate, published, updateTerms, setPublished } = useTermsData();
  const [flipped, setFlipped] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ source: DataSource; at: Date } | null>(null);

  const publish = async () => {
    if (onBreak || busy) return;
    setBusy(true);
    const r = await publishCandidateProfile(candidate);
    setBusy(false);
    setResult({ source: r.source, at: new Date() });
    if (r.source === 'live') setPublished(true);
    setFlipped(true);
  };

  return (
    <Screen withTabBar>
      <Animated.View entering={FadeInDown.duration(600)} style={{ gap: spacing.sm }}>
        <View style={styles.headRow}>
          <Text style={styles.eyebrow}>HerTerms</Text>
          <Link href="/settings" style={styles.settings} accessibilityLabel="Settings">
            Settings ›
          </Link>
        </View>
        <SerifHeadline text={onBreak ? 'Set up\nfor later' : 'Offers on\nyour terms'} accent={onBreak ? 'for later' : 'your terms'} size={40} />
        <Text style={styles.sub}>
          {onBreak
            ? "Write down what matters to you now. Employers can't see you until you're ready to return."
            : 'Employers come to you and pitch why their offer fits your terms. No bidding, no competing.'}
        </Text>
        <ModeBadge />
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(600).delay(100)}>
        <FlipCard
          flipped={flipped}
          onToggle={() => setFlipped((f) => !f)}
          label={flipped ? 'What employers see' : 'My terms'}
          front={<MyTermsFace terms={myTerms} />}
          back={<EmployerFace profile={candidate} hideName={myTerms.hideNameUntilAccept} />}
        />
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(600).delay(180)}>
        <GlassCard>
          <ToggleRow
            label="Visible to opted-in employers"
            sub={onBreak ? 'Off while you’re on a break' : 'Only employers who agree to pitch to your terms'}
            value={!onBreak && myTerms.visibleToEmployers}
            onChange={(visibleToEmployers) => updateTerms({ visibleToEmployers })}
            disabled={onBreak}
          />
          <ToggleRow
            label="Hide my name until I accept"
            sub="Your name is never sent to employers by HERIZON"
            value={myTerms.hideNameUntilAccept}
            onChange={(hideNameUntilAccept) => updateTerms({ hideNameUntilAccept })}
          />
          <View style={{ marginTop: spacing.md }}>
            {onBreak ? (
              <View style={styles.locked}>
                <Text style={styles.lockTitle}>🔒 Publishing is locked</Text>
                <Text style={styles.lockBody}>Employers can't see you until you're ready to return.</Text>
              </View>
            ) : (
              <PrimaryButton label={busy ? 'Publishing…' : published ? 'Update my profile for employers' : 'Publish to employers'} onPress={publish} disabled={busy} />
            )}
          </View>
          {result && (
            <Animated.View entering={FadeIn} style={{ marginTop: spacing.md, gap: spacing.xs }}>
              <SourceBadge source={result.source} />
              <Text style={styles.result}>
                {result.source === 'live'
                  ? candidate.visible
                    ? `Published. Candidate #${candidate.candidateCode} is visible to opted-in employers, without your name.`
                    : `Saved. Candidate #${candidate.candidateCode} stays hidden until you turn visibility on.`
                  : "Couldn't reach the employer portal just now, so nothing was sent. Here's the preview of what employers would see."}
              </Text>
            </Animated.View>
          )}
        </GlassCard>
      </Animated.View>

      <LinkCard
        href="/terms/offers"
        title="Employer pitches"
        subtitle={onBreak ? 'A preview: offers start when you’re ready' : 'See how each offer meets your 5 terms'}
      />
      <LinkCard href="/home/opportunities" title="Opportunities" subtitle="Returnships, training, events and grants" />

      <TermsEditor terms={myTerms} onChange={updateTerms} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  headRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  eyebrow: { fontFamily: fonts.bodyMedium, fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase', color: colors.gold },
  settings: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.gold },
  sub: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
  locked: { borderRadius: 14, borderWidth: 1, borderColor: 'rgba(233, 161, 180,0.35)', padding: spacing.md, backgroundColor: 'rgba(233, 161, 180,0.06)' },
  lockTitle: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.rose },
  lockBody: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.text, marginTop: 2 },
  result: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.text },
});
