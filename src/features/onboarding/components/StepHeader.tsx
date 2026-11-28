import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ModeBadge } from '@/components/ui';
import { colors, fonts, spacing } from '@/theme';

interface Props {
  /** 1-based step. Omit to hide the dots. */
  step?: number;
  total?: number;
  showBadge?: boolean;
  /** Where Back goes if there's no history (e.g. the page was opened by URL). */
  fallbackHref?: string;
}

/** ‹ Back · step dots · optional ModeBadge. */
export function StepHeader({ step, total = 3, showBadge = false, fallbackHref = '/onboarding' }: Props) {
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        hitSlop={12}
        onPress={() => (router.canGoBack() ? router.back() : router.replace(fallbackHref as never))}
      >
        <Text style={styles.back}>‹ Back</Text>
      </Pressable>

      {step != null && (
        <View style={styles.dots} accessibilityLabel={`Step ${step} of ${total}`}>
          {Array.from({ length: total }, (_, i) => (
            <View key={i} style={[styles.dot, i < step && styles.dotOn, i === step - 1 && styles.dotCurrent]} />
          ))}
        </View>
      )}

      <View style={styles.right}>{showBadge && <ModeBadge />}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 28 },
  back: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.muted },
  dots: { flexDirection: 'row', gap: spacing.xs + 2 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.glassBorder },
  dotOn: { backgroundColor: colors.goldDeep },
  dotCurrent: { width: 18, backgroundColor: colors.gold },
  right: { minWidth: 64, alignItems: 'flex-end' },
});
