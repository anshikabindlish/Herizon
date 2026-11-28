import { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, SlideInDown } from 'react-native-reanimated';

import { GlassCard, PrimaryButton, SerifHeadline } from '@/components/ui';
import { useActions, useGapStatus, useNotifications } from '@/state/store';
import { colors, fonts, spacing } from '@/theme';

import { requestPermission } from '../native';
import { hasSeenOptIn, markOptInSeen } from '../optInFlag';
import { TimePicker } from './TimePicker';

/** Shows the opt-in once, after onboarding (first time Home opens with a gapStatus). */
export function useOptInSheet() {
  const gapStatus = useGapStatus();
  const { enabled } = useNotifications();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let alive = true;
    if (!gapStatus || enabled) return setVisible(false);
    hasSeenOptIn().then((seen) => alive && setVisible(!seen));
    return () => {
      alive = false;
    };
  }, [gapStatus, enabled]);
  return {
    visible,
    close: () => {
      markOptInSeen();
      setVisible(false);
    },
  };
}

export function OptInSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const gapStatus = useGapStatus();
  const n = useNotifications();
  const { setNotifications } = useActions();
  const [hour, setHour] = useState(n.hour ?? 9);
  const [minute, setMinute] = useState(n.minute ?? 0);
  const [note, setNote] = useState<string | null>(null);
  const onBreak = gapStatus === 'onBreak';

  const turnOn = async () => {
    const permission = await requestPermission();
    if (permission === 'denied') {
      setNote("No problem. You can turn reminders on later in Settings.");
      setNotifications({ enabled: false, hour, minute });
      setTimeout(onClose, 1600);
      return;
    }
    setNotifications({ enabled: true, paused: false, hour, minute });
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View entering={FadeIn.duration(300)} style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Not now" />
        <Animated.View entering={SlideInDown.springify().damping(18)} style={styles.sheetWrap}>
          <GlassCard strong intensity={60} style={styles.sheet}>
            <View style={{ gap: spacing.md }}>
              <SerifHeadline text={'A gentle nudge,\nonce a day'} accent="once a day" size={32} />
              <Bullet text={onBreak ? 'One small keep-warm idea, only if the day feels right' : 'One small next step toward your return'} />
              <Bullet text="Real words from women who've made the return" />
              <Bullet text={onBreak ? 'Rest days built in. Drop to 3 a week any time' : 'Weekends are for rest. Pause any time'} />
              <Text style={styles.label}>Pick a time that suits you</Text>
              <TimePicker
                hour={hour}
                minute={minute}
                onChange={(h, m) => {
                  setHour(h);
                  setMinute(m);
                }}
              />
              {note ? <Text style={styles.note}>{note}</Text> : null}
              {Platform.OS === 'web' ? (
                <Text style={styles.note}>On the web we'll save your time; reminders arrive on your phone through Expo Go.</Text>
              ) : null}
              <PrimaryButton label="Turn on reminders" onPress={turnOn} />
              <Pressable onPress={onClose} accessibilityRole="button" style={styles.later}>
                <Text style={styles.laterText}>Not now</Text>
              </Pressable>
            </View>
          </GlassCard>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

function Bullet({ text }: { text: string }) {
  return (
    <View style={styles.bullet}>
      <View style={styles.dot} />
      <Text style={styles.bulletText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(10, 5, 14, 0.7)', justifyContent: 'flex-end' },
  sheetWrap: { width: '100%', maxWidth: 480, alignSelf: 'center', padding: spacing.md, paddingBottom: spacing.xl },
  sheet: { borderColor: 'rgba(232, 201, 160, 0.3)' },
  bullet: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.gold, marginTop: 8 },
  bulletText: { flex: 1, fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.text },
  label: { fontFamily: fonts.bodyMedium, fontSize: 12, letterSpacing: 0.6, textTransform: 'uppercase', color: colors.muted, marginTop: spacing.sm },
  note: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.muted, textAlign: 'center' },
  later: { alignSelf: 'center', padding: spacing.sm },
  laterText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.muted },
});
