/**
 * HERIZON design tokens: dusk palette (deep indigo, peach, cream, lavender).
 * Shared file: changes go through Anshika.
 *
 * Token names are kept from the first theme so every screen recolours automatically:
 * `gold*` is now the peach accent family, `rose` the soft on-break accent.
 */
export const colors = {
  bg: '#1A1530', // dusk indigo (base)
  bgDeep: '#120E22', // valley shadow
  text: '#F4ECE6', // warm off-white
  muted: '#B5A9C6', // lavender grey
  // accents (sunset)
  gold: '#F5A877', // peach: buttons, accent words, active states
  goldDeep: '#DE7F4F', // ember
  goldLight: '#FBE3CB', // pale sun / cream
  rose: '#E9A1B4', // soft dusk rose (on-break accent)
  // background gradient + ambient glows
  skyTop: '#221B42',
  skyMid: '#2E2350',
  sun: '#FCE7D0', // pale cream highlight
  sunGlow: '#F08A55', // warm peach glow
  plum: '#6B4466',
  indigo: '#3A2B5C',
  roseGlow: '#C9708F',
  // frosted glass
  glassFill: 'rgba(30, 23, 54, 0.55)',
  glassFillStrong: 'rgba(36, 27, 64, 0.72)',
  glassBorder: 'rgba(244, 236, 230, 0.12)',
  pill: 'rgba(18, 14, 34, 0.72)', // dark pill buttons / nav
  // utility
  onGold: '#2A1A24', // text on peach buttons
  success: '#A8D5BA',
  danger: '#F28B82',
  overlay: 'rgba(18, 14, 34, 0.6)',
} as const;

export const radius = {
  sm: 10,
  md: 14,
  card: 20,
  lg: 28,
  pill: 999,
} as const;

/** 4pt spacing scale */
export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

/**
 * Font family names, as registered in src/theme/fonts.ts.
 * Headlines: Fraunces (soft serif) with its italic for the accent word. Body: Plus Jakarta Sans.
 * Key names are kept from the first theme (`serif`, `body`, ...) so every screen picks the new fonts up.
 */
export const fonts = {
  serif: 'Fraunces_300Light',
  serifRegular: 'Fraunces_400Regular',
  serifItalic: 'Fraunces_400Regular_Italic',
  body: 'PlusJakartaSans_400Regular',
  bodyMedium: 'PlusJakartaSans_500Medium',
  bodySemiBold: 'PlusJakartaSans_600SemiBold',
  /** Handwritten script for small decorative labels only (never body text). */
  script: 'DancingScript_500Medium',
  scriptBold: 'DancingScript_600SemiBold',
} as const;

export const type = {
  display: { fontFamily: fonts.serif, fontSize: 44, lineHeight: 48, color: colors.text },
  h1: { fontFamily: fonts.serif, fontSize: 34, lineHeight: 38, color: colors.text },
  h2: { fontFamily: fonts.serif, fontSize: 26, lineHeight: 30, color: colors.text },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.text },
  bodyMuted: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.muted },
  label: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.text },
  caption: { fontFamily: fonts.body, fontSize: 12, lineHeight: 16, color: colors.muted },
} as const;

/** Height reserved at the bottom of tab screens so content clears the floating tab bar. */
export const TAB_BAR_SPACE = 110;

export const theme = { colors, radius, spacing, fonts, type } as const;
export type Theme = typeof theme;
