/**
 * "Which direction interests you?" picker: many options (first few shown, "Show more" for the rest)
 * and an "Other" chip that opens a text box so she can type her own. Typed directions show as
 * selected chips she can tap to remove.
 */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';

import { Chip } from '@/components/ui';
import { colors, fonts, radius, spacing } from '@/theme';

import { addCustomDirection, CUSTOM_DIRECTION_MAX, customDirections, DIRECTIONS, DIRECTIONS_PREVIEW, toggle } from '../options';
import { GlassInput } from './GlassInput';

interface Props {
  value: string[];
  onChange: (next: string[]) => void;
}

export function DirectionsPicker({ value, onChange }: Props) {
  const custom = customDirections(value);
  const hiddenSelected = DIRECTIONS.slice(DIRECTIONS_PREVIEW).some((d) => value.includes(d));
  const [showAll, setShowAll] = useState(hiddenSelected);
  const [otherOpen, setOtherOpen] = useState(false);
  const [text, setText] = useState('');

  const visible = showAll ? DIRECTIONS : DIRECTIONS.slice(0, DIRECTIONS_PREVIEW);
  const hiddenCount = DIRECTIONS.length - DIRECTIONS_PREVIEW;

  const add = () => {
    if (!text.trim()) return;
    onChange(addCustomDirection(value, text));
    setText('');
  };

  return (
    <Animated.View layout={LinearTransition.springify().damping(18)} style={{ gap: spacing.md }}>
      <View style={styles.chips}>
        {visible.map((d) => (
          <Chip key={d} label={d} selected={value.includes(d)} onPress={() => onChange(toggle(value, d))} />
        ))}
        {custom.map((d) => (
          <Chip key={`custom-${d}`} label={`${d}  ✕`} selected onPress={() => onChange(value.filter((x) => x !== d))} />
        ))}
        <Chip label={otherOpen ? 'Other −' : 'Other +'} selected={otherOpen} onPress={() => setOtherOpen((o) => !o)} />
        <Pressable onPress={() => setShowAll((s) => !s)} accessibilityRole="button" style={styles.more} hitSlop={6}>
          <Text style={styles.moreText}>{showAll ? 'Show fewer' : `Show ${hiddenCount} more`}</Text>
        </Pressable>
      </View>

      {otherOpen && (
        <Animated.View entering={FadeInDown.duration(300)} exiting={FadeOut.duration(150)} style={styles.otherRow}>
          <GlassInput
            value={text}
            onChangeText={setText}
            onSubmitEditing={add}
            placeholder="Type a direction, e.g. Event planning"
            returnKeyType="done"
            maxLength={CUSTOM_DIRECTION_MAX}
            autoFocus
            accessibilityLabel="Other direction"
            style={{ flex: 1 }}
          />
          <Pressable
            onPress={add}
            disabled={!text.trim()}
            accessibilityRole="button"
            style={[styles.add, !text.trim() && { opacity: 0.45 }]}
          >
            <Text style={styles.addText}>Add</Text>
          </Pressable>
        </Animated.View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  more: { alignSelf: 'center', paddingHorizontal: spacing.sm, paddingVertical: spacing.sm },
  moreText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.gold, textDecorationLine: 'underline' },
  otherRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  add: { borderRadius: radius.md, backgroundColor: colors.gold, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  addText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.onGold },
});
