/** Owner: Ishika. HerCircle (screen 9): companions orbit a central "You"; tap one to chat. */
import { router } from "expo-router";
import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

import { GlassCard, ModeBadge, Screen, SerifHeadline } from "@/components/ui";
import { useGapStatus } from "@/state/store";
import { colors, fonts, radius, spacing, type } from "@/theme";

import { Avatar } from "./Avatar";
import { COMPANIONS, type Companion } from "./companions";

const ORBIT = 300;
const RADIUS = 112;
const CENTER = 88;
const TURN_MS = 120_000; // one full turn every 2 minutes: slow and calm

const open = (c: Companion) => router.push(`/chat/${c.id}`);

function Orbiter({
  c,
  index,
  total,
  angle,
}: {
  c: Companion;
  index: number;
  total: number;
  angle: SharedValue<number>;
}) {
  const base = (index / total) * Math.PI * 2 - Math.PI / 2;
  const r = c.isSample ? RADIUS + 14 : RADIUS - 6;
  const size = c.isSample ? 48 : 66;
  const style = useAnimatedStyle(() => {
    const a = base + angle.value;
    return {
      transform: [
        { translateX: Math.cos(a) * r - size / 2 },
        { translateY: Math.sin(a) * r - size / 2 },
      ],
    };
  });
  return (
    <Animated.View style={[styles.orbiter, style]}>
      <Pressable
        onPress={() => open(c)}
        accessibilityRole="button"
        accessibilityLabel={`Chat with ${c.name}, ${c.tag}`}
        hitSlop={8}
      >
        <Avatar
          name={c.name}
          image={c.face}
          accent={c.accent}
          size={size}
          ring
          dashed={c.isSample}
        />
      </Pressable>
    </Animated.View>
  );
}

export function CircleScreen() {
  const gapStatus = useGapStatus();
  const reduceMotion = useReducedMotion();
  const angle = useSharedValue(0);
  const breathe = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    angle.value = withRepeat(
      withTiming(Math.PI * 2, { duration: TURN_MS, easing: Easing.linear }),
      -1,
      false,
    );
    breathe.value = withRepeat(
      withTiming(1, { duration: 4000, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
  }, [reduceMotion, angle, breathe]);

  const youStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + breathe.value * 0.04 }],
    shadowOpacity: 0.35 + breathe.value * 0.25,
  }));
  const real = COMPANIONS.filter((c) => !c.isSample);
  const samples = COMPANIONS.filter((c) => c.isSample);

  return (
    <Screen withTabBar>
      <ModeBadge />
      <SerifHeadline
        text={"HerCircle,\nyou are not alone."}
        accent="not alone."
      />
      <Text style={type.bodyMuted}>
        {gapStatus === "onBreak"
          ? "Women who've been where you are now"
          : "Women who came back, in their own words"}
      </Text>

      <View style={styles.orbit} accessibilityLabel="Your companions">
        <View
          style={[
            styles.ring,
            { width: RADIUS * 2 - 12, height: RADIUS * 2 - 12 },
          ]}
        />
        <View
          style={[
            styles.ring,
            styles.ringOuter,
            { width: RADIUS * 2 + 28, height: RADIUS * 2 + 28 },
          ]}
        />
        <Animated.View style={[styles.you, youStyle]}>
          <Text style={styles.youText}>You</Text>
        </Animated.View>
        {COMPANIONS.map((c, i) => (
          <Orbiter
            key={c.id}
            c={c}
            index={i}
            total={COMPANIONS.length}
            angle={angle}
          />
        ))}
      </View>

      <Text style={styles.section}>From consented conversations</Text>
      {real.map((c) => (
        <Pressable
          key={c.id}
          onPress={() => open(c)}
          accessibilityRole="button"
        >
          <GlassCard
            strong={c.featured}
            style={
              c.featured
                ? { borderColor: "rgba(232, 201, 160, 0.5)" }
                : undefined
            }
          >
            <View style={styles.cardRow}>
              <Avatar
                name={c.name}
                image={c.face}
                accent={c.accent}
                size={c.featured ? 64 : 52}
                ring
              />
              <View style={{ flex: 1, gap: 2 }}>
                {c.featured && <Text style={styles.featured}>Featured</Text>}
                <Text style={styles.name}>{c.name}</Text>
                <Text style={type.caption}>{c.subtitle}</Text>
                <View style={styles.tag}>
                  <Text style={styles.tagText}>{c.tag}</Text>
                </View>
              </View>
            </View>
          </GlassCard>
        </Pressable>
      ))}

      <Text style={styles.section}>Sample personas</Text>
      <View style={styles.sampleRow}>
        {samples.map((c) => (
          <Pressable
            key={c.id}
            onPress={() => open(c)}
            accessibilityRole="button"
            style={{ flex: 1 }}
          >
            <GlassCard>
              <View style={styles.sampleCard}>
                <Avatar name={c.name} image={c.face} accent={c.accent} size={44} ring dashed />
                <Text style={styles.sampleName}>{c.name}</Text>
                <Text style={[type.caption, { textAlign: "center" }]}>
                  {c.subtitle}
                </Text>
                <View style={[styles.tag, styles.sampleTag]}>
                  <Text style={[styles.tagText, { color: colors.muted }]}>
                    Sample persona
                  </Text>
                </View>
              </View>
            </GlassCard>
          </Pressable>
        ))}
      </View>
      <Text style={type.caption}>
        Sample personas are fictional. Real stories are coming soon.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  orbit: {
    width: ORBIT,
    height: ORBIT,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    marginVertical: spacing.sm,
  },
  ring: {
    position: "absolute",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(232, 201, 160, 0.22)",
  },
  ringOuter: {
    borderStyle: "dashed",
    borderColor: "rgba(246, 238, 247, 0.12)",
  },
  you: {
    width: CENTER,
    height: CENTER,
    borderRadius: CENTER / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(232, 201, 160, 0.16)",
    borderWidth: 1.5,
    borderColor: colors.gold,
    shadowColor: colors.gold,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 0 },
  },
  youText: {
    fontFamily: fonts.serifItalic,
    fontSize: 26,
    color: colors.goldLight,
  },
  orbiter: { position: "absolute", left: ORBIT / 2, top: ORBIT / 2 },
  section: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    color: colors.muted,
    marginTop: spacing.sm,
  },
  cardRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  featured: {
    fontFamily: fonts.bodyMedium,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: colors.gold,
  },
  name: { fontFamily: fonts.serif, fontSize: 22, color: colors.text },
  tag: {
    alignSelf: "flex-start",
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: "rgba(232, 201, 160, 0.45)",
    backgroundColor: "rgba(232, 201, 160, 0.08)",
  },
  tagText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 11,
    color: colors.goldLight,
  },
  sampleRow: { flexDirection: "row", gap: spacing.sm },
  sampleCard: { alignItems: "center" },
  sampleName: {
    fontFamily: fonts.serif,
    fontSize: 18,
    color: colors.text,
    marginTop: spacing.xs,
    textAlign: "center",
  },
  sampleTag: {
    alignSelf: "center",
    borderColor: colors.glassBorder,
    backgroundColor: "transparent",
    borderStyle: "dashed",
  },
});
