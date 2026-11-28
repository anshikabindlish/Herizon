/** "What did you do?" sheet: logs a break activity (and the skill it shows, if she names one). */
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassCard, PrimaryButton, SerifHeadline } from '@/components/ui';
import { colors, fonts, spacing, type } from '@/theme';

import { GlassInput } from '@/features/onboarding/components';

interface Props {
  visible: boolean;
  onClose: () => void;
  onAdd: (activity: string, skill?: string) => void;
}

export function LogActivitySheet({ visible, onClose, onAdd }: Props) {
  const [activity, setActivity] = useState('');
  const [skill, setSkill] = useState('');

  function close() {
    setActivity('');
    setSkill('');
    onClose();
  }

  function add() {
    const a = activity.trim();
    if (!a) return;
    onAdd(a, skill.trim() || undefined);
    close();
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Close" />
        <GlassCard strong intensity={50} style={styles.card}>
          <View style={styles.body}>
            <SerifHeadline text="What did you do?" accent="you" size={28} />
            <Text style={type.bodyMuted}>Anything counts: caring, organising, learning, volunteering.</Text>

            <Text style={styles.label}>Activity</Text>
            <GlassInput
              value={activity}
              onChangeText={setActivity}
              placeholder="e.g. Organised the neighbourhood food drive"
              autoFocus
              returnKeyType="next"
            />

            <Text style={styles.label}>Skill it shows (optional)</Text>
            <GlassInput
              value={skill}
              onChangeText={setSkill}
              placeholder="e.g. Event planning"
              returnKeyType="done"
              onSubmitEditing={add}
            />
            <Text style={type.caption}>Leave it blank and we'll suggest one when you're online.</Text>

            <PrimaryButton label="Add to my DNA" onPress={add} disabled={!activity.trim()} />
            <Pressable onPress={close} hitSlop={8} accessibilityRole="button" style={styles.cancel}>
              <Text style={styles.cancelText}>Not now</Text>
            </Pressable>
          </View>
        </GlassCard>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'center', padding: spacing.xl },
  card: { maxWidth: 440, width: '100%', alignSelf: 'center' },
  body: { gap: spacing.sm },
  label: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text, marginTop: spacing.sm },
  cancel: { alignSelf: 'center', paddingVertical: spacing.sm },
  cancelText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.muted },
});
