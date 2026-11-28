import { useEffect, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { GlassCard } from '@/components/ui';
import { colors, fonts, spacing } from '@/theme';

interface Props {
  title: string;
  subtitle?: string;
  selected: boolean;
  /** Something else in the group is selected: tip this card away a little. */
  dimmed?: boolean;
  onPress: () => void;
  children?: ReactNode;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

const SPRING = { damping: 15, stiffness: 120 };

/**
 * Large frosted option card that lifts in 3D when selected:
 * perspective first, rotateX tips back to facing her, rises and scales up, gold border and glow.
 * Unselected siblings tip away slightly and fade a little.
 */
export function SelectCard({ title, subtitle, selected, dimmed = false, onPress, children, compact, style }: Props) {
  const reduced = useReducedMotion();
  const lift = useSharedValue(selected ? 1 : 0);
  const dim = useSharedValue(dimmed ? 1 : 0);

  useEffect(() => {
    lift.value = reduced ? (selected ? 1 : 0) : withSpring(selected ? 1 : 0, SPRING);
    dim.value = reduced ? (dimmed ? 1 : 0) : withSpring(dimmed ? 1 : 0, SPRING);
  }, [selected, dimmed, reduced, lift, dim]);

  const animated = useAnimatedStyle(() => ({
    opacity: 1 - dim.value * 0.28,
    transform: [
      { perspective: 1000 },
      { rotateX: `${(1 - lift.value) * 5 + dim.value * 4}deg` },
      { translateY: lift.value * -8 },
      { scale: 1 + lift.value * 0.03 - dim.value * 0.02 },
    ],
  }));

  return (
    <Animated.View style={[animated, selected && styles.glow, style]}>
      <Pressable
        onPress={onPress}
        accessibilityRole="radio"
        accessibilityState={{ selected }}
        accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}
        style={styles.fill}
      >
        <GlassCard strong={selected} style={[styles.fill, selected && styles.cardSelected]}>
          <View style={[styles.inner, compact && styles.innerCompact]}>
            <View style={styles.textCol}>
              <Text style={[styles.title, compact && styles.titleCompact, selected && styles.titleSelected]}>
                {title}
              </Text>
              {subtitle ? <Text style={[styles.subtitle, compact && styles.subtitleCompact]}>{subtitle}</Text> : null}
            </View>
            {!compact && (
              <View style={[styles.radio, selected && styles.radioOn]}>
                {selected && <View style={styles.radioDot} />}
              </View>
            )}
          </View>
          {children}
        </GlassCard>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { flexGrow: 1 },
  cardSelected: { borderColor: colors.gold },
  glow: Platform.select<ViewStyle>({
    android: { elevation: 8, borderRadius: 20 },
    web: { boxShadow: '0px 10px 28px rgba(232, 201, 160, 0.28)', borderRadius: 20 },
    default: {
      shadowColor: colors.gold,
      shadowOpacity: 0.4,
      shadowRadius: 22,
      shadowOffset: { width: 0, height: 10 },
    },
  }) ?? {},
  inner: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xs },
  innerCompact: { paddingVertical: 0 },
  textCol: { flex: 1, gap: spacing.xs },
  title: { fontFamily: fonts.serif, fontSize: 22, lineHeight: 26, color: colors.text },
  titleCompact: { fontFamily: fonts.bodySemiBold, fontSize: 14, lineHeight: 19 },
  titleSelected: { color: colors.goldLight },
  subtitle: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
  subtitleCompact: { fontSize: 12, lineHeight: 16 },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { borderColor: colors.gold },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.gold },
});
