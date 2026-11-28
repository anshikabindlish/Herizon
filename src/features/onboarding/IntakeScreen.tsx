/**
 * 2 · Experience intake. Adapts to gapStatus:
 *   returning: "How long was your break?"
 *   onBreak:   "How long have you been on break so far?" + "When might you return?"
 * Writes: experienceText, breakLength, breakReasons, expectedReturn, breakActivities.
 */
import * as DocumentPicker from 'expo-document-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';

import { Chip, GlassCard, PrimaryButton, Screen, SerifHeadline } from '@/components/ui';
import { meeraOnBreakProfile, meeraProfile } from '@/data/meera';
import { useActions, useGapStatus, useProfile, type ExpectedReturn } from '@/state/store';
import { colors, fonts, radius, spacing, type } from '@/theme';

import { GlassInput, RiseIn, SectionLabel, SelectCard, StepHeader, Stepper } from './components';
import {
  BREAK_MAX_YEARS,
  EXPECTED_RETURN,
  formatBreakYears,
  parseBreakYears,
  REASONS,
  toggle,
} from './options';

type Source = 'upload' | 'linkedin' | 'type';

const SOURCES: { value: Source; title: string }[] = [
  { value: 'upload', title: 'Upload resume' },
  { value: 'linkedin', title: 'Import LinkedIn' },
  { value: 'type', title: 'Type it in' },
];

interface PickedFile {
  name: string;
  size?: number;
}

const layout = LinearTransition.springify().damping(18);

export function IntakeScreen() {
  const profile = useProfile();
  const gapStatus = useGapStatus();
  const onBreak = gapStatus === 'onBreak';
  const { updateProfile, logBreakActivity } = useActions();

  const [source, setSource] = useState<Source | null>(profile.experienceText ? 'type' : null);
  const [file, setFile] = useState<PickedFile | null>(null);
  const [pickError, setPickError] = useState<string | null>(null);
  const [experienceText, setExperienceText] = useState(profile.experienceText);
  const [years, setYears] = useState(parseBreakYears(profile.breakLength));
  const [reasons, setReasons] = useState<string[]>(profile.breakReasons);
  const [expectedReturn, setExpectedReturn] = useState<ExpectedReturn | null>(profile.expectedReturn);
  const [draft, setDraft] = useState('');

  const activities = profile.breakActivities;

  async function pickResume() {
    setPickError(null);
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        ],
        copyToCacheDirectory: false,
        multiple: false,
      });
      if (!res.canceled && res.assets?.[0]) {
        setFile({ name: res.assets[0].name, size: res.assets[0].size ?? undefined });
      }
    } catch {
      setPickError("Couldn't open your files. You can type it in instead.");
    }
  }

  function chooseSource(s: Source) {
    setSource(s);
    if (s === 'upload' && !file) void pickResume();
  }

  function addActivity() {
    const text = draft.trim();
    if (!text) return;
    logBreakActivity(text); // skill left empty on purpose: never invented on-device
    setDraft('');
  }

  function removeActivity(index: number) {
    updateProfile({ breakActivities: activities.filter((_, i) => i !== index) });
  }

  function fillDemoData() {
    const demo = onBreak ? meeraOnBreakProfile : meeraProfile;
    setSource('type');
    setExperienceText(demo.experienceText);
    setYears(parseBreakYears(demo.breakLength));
    setReasons(demo.breakReasons);
    setExpectedReturn(demo.expectedReturn);
    // Also pre-select Meera's Goals answers so the demo flows straight through.
    updateProfile({
      breakActivities: demo.breakActivities,
      timeline: demo.timeline,
      stayReadyPace: demo.stayReadyPace,
      directions: demo.directions,
      workStyles: demo.workStyles,
    });
  }

  function onContinue() {
    updateProfile({
      experienceText: experienceText.trim(),
      breakLength: formatBreakYears(years),
      breakReasons: reasons,
      expectedReturn: onBreak ? expectedReturn : null,
    });
    router.push('/onboarding/goals');
  }

  return (
    <Screen>
      <StepHeader step={2} showBadge fallbackHref="/onboarding/status" />

      <RiseIn>
        <SerifHeadline text="Tell us about your experience" accent="your experience" />
        <Text style={[type.bodyMuted, styles.sub]}>All of it, before and during your break.</Text>
        <Pressable accessibilityRole="button" onPress={fillDemoData} hitSlop={8} style={styles.demoLink}>
          <Text style={styles.demoText}>Use demo data</Text>
        </Pressable>
      </RiseIn>

      {/* ---- Source ---- */}
      <RiseIn delay={80} style={styles.sources}>
        {SOURCES.map((s) => (
          <SelectCard
            key={s.value}
            compact
            title={s.title}
            selected={source === s.value}
            dimmed={source != null && source !== s.value}
            onPress={() => chooseSource(s.value)}
            style={styles.sourceCard}
          />
        ))}
      </RiseIn>

      <Animated.View layout={layout}>
        {source === 'upload' && (
          <Animated.View key="upload" entering={FadeInDown.duration(400)} exiting={FadeOut.duration(150)}>
            {file ? (
              <GlassCard strong style={styles.goldBorder}>
                <View style={styles.fileRow}>
                  <View style={styles.check}>
                    <Text style={styles.checkMark}>✓</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.fileName} numberOfLines={1}>
                      {file.name}
                    </Text>
                    <Text style={type.caption}>Uploaded{file.size ? ` · ${Math.max(1, Math.round(file.size / 1024))} KB` : ''}</Text>
                  </View>
                  <Pressable accessibilityRole="button" onPress={pickResume} hitSlop={8}>
                    <Text style={styles.link}>Change</Text>
                  </Pressable>
                </View>
              </GlassCard>
            ) : (
              <GlassCard>
                <Text style={type.bodyMuted}>{pickError ?? 'Choose a PDF or Word file.'}</Text>
                <Pressable accessibilityRole="button" onPress={pickResume} hitSlop={8} style={{ marginTop: spacing.sm }}>
                  <Text style={styles.link}>Choose file</Text>
                </Pressable>
              </GlassCard>
            )}
          </Animated.View>
        )}

        {source === 'linkedin' && (
          <Animated.View key="linkedin" entering={FadeInDown.duration(400)} exiting={FadeOut.duration(150)}>
            <GlassCard>
              <Text style={type.label}>Import LinkedIn [placeholder]</Text>
              <Text style={[type.caption, { marginTop: spacing.xs }]}>
                LinkedIn import isn't connected yet. Upload your resume or type it in for now.
              </Text>
            </GlassCard>
          </Animated.View>
        )}

        {source === 'type' && (
          <Animated.View key="type" entering={FadeInDown.duration(400)} exiting={FadeOut.duration(150)}>
            <GlassInput
              multiline
              value={experienceText}
              onChangeText={setExperienceText}
              placeholder="Your roles, skills and what you're proud of"
              accessibilityLabel="Your experience"
            />
          </Animated.View>
        )}
      </Animated.View>

      {/* ---- Break length ---- */}
      <Animated.View layout={layout} style={styles.block}>
        <SectionLabel title={onBreak ? 'How long have you been on break so far?' : 'How long was your break?'} />
        <GlassCard>
          <Stepper
            value={years}
            max={BREAK_MAX_YEARS}
            onChange={setYears}
            format={formatBreakYears}
            accessibilityLabel="Break length"
          />
        </GlassCard>
      </Animated.View>

      {/* ---- onBreak: when might you return ---- */}
      {onBreak && (
        <Animated.View layout={layout} entering={FadeInDown.duration(500)} style={styles.block}>
          <SectionLabel title="When might you return?" />
          <View style={styles.chips}>
            {EXPECTED_RETURN.map((o) => (
              <Chip
                key={o.value}
                label={o.label}
                selected={expectedReturn === o.value}
                onPress={() => setExpectedReturn(expectedReturn === o.value ? null : o.value)}
              />
            ))}
          </View>
        </Animated.View>
      )}

      {/* ---- Reasons ---- */}
      <Animated.View layout={layout} style={styles.block}>
        <SectionLabel title="Why did you take a break?" hint="Only if you'd like to share. Pick any that fit." />
        <View style={styles.chips}>
          {REASONS.map((r) => (
            <Chip key={r} label={r} selected={reasons.includes(r)} onPress={() => setReasons(toggle(reasons, r))} />
          ))}
        </View>
      </Animated.View>

      {/* ---- Break activities ---- */}
      <Animated.View layout={layout} style={styles.block}>
        <SectionLabel
          title={
            onBreak
              ? 'What are you doing during it? (it all counts, and you can add more later)'
              : 'What did you do during it? (it all counts)'
          }
        />
        {activities.map((a, i) => (
          <Animated.View key={`${a.loggedAt}-${i}`} entering={FadeIn.duration(300)} exiting={FadeOut.duration(150)} layout={layout}>
            <GlassCard padded={false} style={styles.activity}>
              <View style={styles.activityRow}>
                <View style={{ flex: 1 }}>
                  <Text style={type.body}>{a.activity}</Text>
                  {a.skill ? <Text style={styles.skill}>{a.skill}</Text> : null}
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${a.activity}`}
                  onPress={() => removeActivity(i)}
                  hitSlop={10}
                >
                  <Text style={styles.remove}>×</Text>
                </Pressable>
              </View>
            </GlassCard>
          </Animated.View>
        ))}
        <View style={styles.addRow}>
          <GlassInput
            style={{ flex: 1 }}
            value={draft}
            onChangeText={setDraft}
            placeholder="e.g. ran the school PTA budget"
            returnKeyType="done"
            onSubmitEditing={addActivity}
            accessibilityLabel="Add a break activity"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add activity"
            onPress={addActivity}
            disabled={!draft.trim()}
            style={({ pressed }) => [styles.addBtn, !draft.trim() && { opacity: 0.4 }, pressed && { opacity: 0.7 }]}
          >
            <Text style={styles.addText}>Add</Text>
          </Pressable>
        </View>
      </Animated.View>

      <Animated.View layout={layout} style={{ marginTop: spacing.md }}>
        <PrimaryButton label="Continue" onPress={onContinue} />
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  sub: { marginTop: spacing.sm },
  demoLink: { alignSelf: 'flex-start', marginTop: spacing.sm },
  demoText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.gold, textDecorationLine: 'underline' },
  sources: { flexDirection: 'row', gap: spacing.sm },
  sourceCard: { flex: 1 },
  goldBorder: { borderColor: colors.gold },
  fileRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  check: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(232, 201, 160, 0.16)',
    borderWidth: 1,
    borderColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMark: { color: colors.gold, fontFamily: fonts.bodySemiBold, fontSize: 15 },
  fileName: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.text },
  link: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.gold },
  block: { gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  activity: { borderRadius: radius.md },
  activityRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
  skill: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.rose, marginTop: 2 },
  remove: { fontSize: 22, color: colors.muted, lineHeight: 24 },
  addRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  addBtn: {
    paddingHorizontal: spacing.lg,
    height: 46,
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.gold,
    backgroundColor: 'rgba(232, 201, 160, 0.12)',
  },
  addText: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.goldLight },
});
