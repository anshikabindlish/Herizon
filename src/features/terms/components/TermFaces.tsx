import { StyleSheet, Text, View } from 'react-native';

import { GlassCard } from '@/components/ui';
import type { MyTerms } from '@/state/types';
import { colors, fonts, radius, spacing } from '@/theme';

import type { CandidateProfileData } from '../types';

export function Kicker({ children }: { children: string }) {
  return <Text style={styles.kicker}>{children}</Text>;
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldValue}>{value}</Text>
    </View>
  );
}

/** Front: "My terms" as she sees them. */
export function MyTermsFace({ terms }: { terms: MyTerms }) {
  return (
    <GlassCard strong style={styles.card}>
      <View style={styles.head}>
        <Kicker>My terms</Kicker>
        <Text style={styles.flipHint}>Tap to see what employers see ↻</Text>
      </View>
      <Field label="Target roles" value={terms.targetRoles.join(' · ')} />
      <View style={styles.row2}>
        <Field label="Pay" value={terms.pay} />
        <Field label="Location" value={terms.location} />
      </View>
      <Field label="Hours" value={terms.hours} />
      <Text style={[styles.fieldLabel, { marginTop: spacing.sm }]}>Must-haves</Text>
      {terms.mustHaves.map((m, i) => (
        <View key={m} style={styles.must}>
          <Text style={styles.mustNum}>{i + 1}</Text>
          <Text style={styles.mustText}>{m}</Text>
        </View>
      ))}
    </GlassCard>
  );
}

/** Back: the anonymous view employers get. Her name is never shown or sent. */
export function EmployerFace({ profile, hideName }: { profile: CandidateProfileData; hideName: boolean }) {
  return (
    <GlassCard strong style={[styles.card, styles.employer]}>
      <View style={styles.head}>
        <Kicker>What employers see</Kicker>
        <Text style={styles.flipHint}>Tap to flip back ↻</Text>
      </View>
      <View style={styles.idRow}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>?</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.code}>Candidate #{profile.candidateCode}</Text>
          <Text style={styles.hidden}>
            {hideName ? 'Name hidden until she accepts a pitch' : 'Name shared only when she replies to a pitch'}
          </Text>
        </View>
      </View>
      <Field label="Open to" value={profile.targetRoles.join(' · ')} />
      <Field label="Career skills" value={profile.relevantSkills.join(' · ')} />
      <Text style={[styles.fieldLabel, { marginTop: spacing.sm }]}>From her career break</Text>
      {profile.breakSkills.slice(0, 4).map((b) => (
        <Text key={b.skill + b.sourceActivity} style={styles.breakSkill}>
          <Text style={{ color: colors.goldLight }}>{b.skill}</Text>
          <Text style={{ color: colors.muted }}>  ·  {b.sourceActivity}</Text>
        </Text>
      ))}
      <Text style={styles.pitchNote}>
        Employers write a pitch showing how their offer meets each of her {profile.mustHaves.length} terms. There's no bidding.
      </Text>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  card: { minHeight: 380 },
  employer: { borderColor: 'rgba(233, 161, 180, 0.35)' },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  kicker: { fontFamily: fonts.bodyMedium, fontSize: 12, letterSpacing: 0.6, textTransform: 'uppercase', color: colors.gold },
  flipHint: { fontFamily: fonts.body, fontSize: 11, color: colors.muted },
  field: { flex: 1, marginTop: spacing.sm },
  row2: { flexDirection: 'row', gap: spacing.md },
  fieldLabel: { fontFamily: fonts.bodySemiBold, fontSize: 11, letterSpacing: 0.5, textTransform: 'uppercase', color: colors.muted },
  fieldValue: { fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 21, color: colors.text, marginTop: 2 },
  must: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm },
  mustNum: {
    width: 22,
    height: 22,
    borderRadius: 11,
    textAlign: 'center',
    lineHeight: 22,
    overflow: 'hidden',
    backgroundColor: 'rgba(245, 168, 119, 0.16)',
    color: colors.goldLight,
    fontFamily: fonts.bodySemiBold,
    fontSize: 12,
  },
  mustText: { flex: 1, fontFamily: fonts.body, fontSize: 14, color: colors.text },
  idRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginVertical: spacing.sm },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(233, 161, 180, 0.5)',
    backgroundColor: 'rgba(233, 161, 180, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: fonts.serif, fontSize: 26, color: colors.rose },
  code: { fontFamily: fonts.serif, fontSize: 28, color: colors.text },
  hidden: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  breakSkill: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, marginTop: 4 },
  pitchNote: { fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: colors.muted, marginTop: spacing.md },
});
