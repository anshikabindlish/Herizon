import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';

import { colors, fonts, radius, spacing } from '@/theme';

const STACK_Y = 22; // how far each card behind peeks out
const SPRING = { damping: 18, stiffness: 140, mass: 0.9 };

interface Props<T> {
  items: T[];
  index: number;
  onIndex: (i: number) => void;
  renderCard: (item: T, i: number, active: boolean) => ReactNode;
  keyOf: (item: T) => string;
  label: (item: T) => string;
}

function DeckCard({ i, pos, drag, minHeight, onLayout, children }: { i: number; pos: SharedValue<number>; drag: SharedValue<number>; minHeight: number; onLayout: (h: number) => void; children: ReactNode }) {
  // Cards behind the front one show as blank glass layers, so only one card's text is readable.
  const content = useAnimatedStyle(() => ({ opacity: interpolate(Math.abs(i - pos.value), [0, 0.6], [1, 0], 'clamp') }));
  const style = useAnimatedStyle(() => {
    const d = i - pos.value; // 0 = front, 1 = behind, -1 = already passed
    if (d >= 0) {
      const front = Math.max(0, 1 - d); // 1 when this card is the front one
      return {
        opacity: d > 2.2 ? 0 : 1 - d * 0.22,
        // 2D transforms only: on iOS, real 3D tilts (rotateX/Y) make stacked cards cut through each other.
        transform: [
          { translateX: drag.value * front },
          { translateY: d * STACK_Y },
          { scale: 1 - d * 0.06 },
          { rotateZ: `${(drag.value / 40) * front}deg` },
        ],
      };
    }
    // Passed cards slide off to the left and fade.
    return {
      opacity: Math.max(0, 1 + d * 1.5),
      transform: [{ translateX: d * 380 + drag.value }, { rotateZ: `${d * 10}deg` }, { scale: 1 + d * 0.08 }],
    };
  });
  return (
    <Animated.View style={[styles.card, { minHeight, zIndex: 100 - i }, style]} onLayout={(e) => onLayout(e.nativeEvent.layout.height)}>
      <View pointerEvents="none" style={styles.layer} />
      <Animated.View style={[styles.fill, content]}>{children}</Animated.View>
    </Animated.View>
  );
}

/** 3D stacked deck: arrow or swipe through cards. */
export function RoleDeck<T>({ items, index, onIndex, renderCard, keyOf, label }: Props<T>) {
  const pos = useSharedValue(index);
  const drag = useSharedValue(0);
  const [heights, setHeights] = useState<Record<number, number>>({});
  const idx = useRef(index);
  idx.current = index;
  const cb = useRef(onIndex);
  cb.current = onIndex;

  useEffect(() => {
    pos.value = withSpring(index, SPRING);
  }, [index, pos]);

  const go = (i: number) => {
    const next = Math.max(0, Math.min(items.length - 1, i));
    if (next !== idx.current) cb.current(next);
  };

  const pan = useMemo(
    () =>
      PanResponder.create({
        // Capture: a horizontal drag wins over the buttons inside the card.
        onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.4,
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_, g) => {
          drag.value = g.dx;
        },
        onPanResponderRelease: (_, g) => {
          if (g.dx < -70) go(idx.current + 1);
          else if (g.dx > 70) go(idx.current - 1);
          drag.value = withSpring(0, SPRING);
        },
        onPanResponderTerminate: () => {
          drag.value = withSpring(0, SPRING);
        },
      }),
    [items.length], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const maxH = Math.max(0, ...Object.values(heights));

  return (
    <View>
      <View style={{ height: maxH ? maxH + STACK_Y * 2 : undefined, minHeight: 300 }} {...pan.panHandlers}>
        {/* Render back-to-front so the first card sits on top. */}
        {items
          .map((item, i) => ({ item, i }))
          .reverse()
          .map(({ item, i }) => (
            <DeckCard key={keyOf(item)} i={i} pos={pos} drag={drag} minHeight={maxH} onLayout={(h) => setHeights((s) => (s[i] === h ? s : { ...s, [i]: h }))}>
              <View
                pointerEvents={i === index ? 'auto' : 'none'}
                aria-hidden={i !== index}
                accessibilityElementsHidden={i !== index}
                importantForAccessibility={i === index ? 'auto' : 'no-hide-descendants'}
                style={styles.fill}
              >
                {renderCard(item, i, i === index)}
              </View>
            </DeckCard>
          ))}
      </View>

      <View style={styles.nav}>
        <Pressable
          onPress={() => go(index - 1)}
          disabled={index === 0}
          accessibilityRole="button"
          accessibilityLabel={index > 0 ? `Previous: ${label(items[index - 1])}` : 'Previous'}
          style={[styles.arrow, index === 0 && styles.arrowOff]}
        >
          <Text style={styles.arrowText}>‹</Text>
        </Pressable>
        <View style={styles.dots}>
          {items.map((it, i) => (
            <Pressable key={keyOf(it)} onPress={() => go(i)} accessibilityRole="button" accessibilityLabel={label(it)} hitSlop={8}>
              <View style={[styles.dot, i === index && styles.dotOn]} />
            </Pressable>
          ))}
        </View>
        <Pressable
          onPress={() => go(index + 1)}
          disabled={index === items.length - 1}
          accessibilityRole="button"
          accessibilityLabel={index < items.length - 1 ? `Next: ${label(items[index + 1])}` : 'Next'}
          style={[styles.arrow, index === items.length - 1 && styles.arrowOff]}
        >
          <Text style={styles.arrowText}>›</Text>
        </Pressable>
      </View>
      <Text style={styles.counter} accessibilityLiveRegion="polite">
        {index + 1} of {items.length} · swipe or use the arrows
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { position: 'absolute', top: 0, left: 0, right: 0 },
  fill: { flexGrow: 1 },
  layer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: 'rgba(245, 168, 119, 0.28)',
    backgroundColor: 'rgba(40, 30, 66, 0.92)',
  },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.md },
  arrow: {
    width: 48,
    height: 48,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.glassFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowOff: { opacity: 0.35 },
  arrowText: { fontFamily: fonts.body, fontSize: 28, lineHeight: 32, color: colors.goldLight },
  dots: { flexDirection: 'row', gap: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(244, 236, 230,0.25)' },
  dotOn: { width: 22, backgroundColor: colors.gold },
  counter: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, textAlign: 'center', marginTop: spacing.sm },
});
