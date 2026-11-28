import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { colors, fonts, radius, spacing } from '@/theme';

import type { DataSource } from '../types';

export function BackLink({ label, fallback }: { label: string; fallback: Href }) {
  return (
    <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace(fallback))} accessibilityRole="button" style={{ alignSelf: 'flex-start' }}>
      <Text style={styles.back}>‹ {label}</Text>
    </Pressable>
  );
}

/** Small, honest indicator of where the data came from. */
export function SourceBadge({ source }: { source: DataSource | null }) {
  if (!source) return null;
  const live = source === 'live';
  return (
    <View style={[styles.badge, live && styles.badgeLive]}>
      <View style={[styles.dot, { backgroundColor: live ? '#A8D5BA' : colors.muted }]} />
      <Text style={styles.badgeText}>{live ? 'Live · HERIZON for Employers' : 'Demo data (offline)'}</Text>
    </View>
  );
}

export function ToggleRow({ label, sub, value, onChange, disabled }: { label: string; sub?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <View style={[styles.toggle, disabled && { opacity: 0.5 }]}>
      <View style={{ flex: 1 }}>
        <Text style={styles.toggleLabel}>{label}</Text>
        {sub ? <Text style={styles.toggleSub}>{sub}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ true: colors.gold, false: 'rgba(244, 236, 230,0.2)' }}
        thumbColor={colors.text}
              {...({ activeThumbColor: colors.text } as object)}
        accessibilityLabel={label}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  back: { fontFamily: fonts.bodyMedium, color: colors.muted, fontSize: 15 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  badgeLive: { borderColor: 'rgba(168, 213, 186, 0.4)' },
  dot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontFamily: fonts.body, fontSize: 11, color: colors.muted },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  toggleLabel: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.text },
  toggleSub: { fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: colors.muted },
});
