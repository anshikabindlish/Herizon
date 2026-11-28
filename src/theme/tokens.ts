/**
 * HERIZON design tokens: dark premium.
 * Shared file: changes go through Anshika.
 */
export const colors = {
  bg: '#140B1C', // deep aubergine-black
  text: '#F6EEF7',
  muted: '#C9BBD6',
  gold: '#E8C9A0', // champagne gold
  goldDeep: '#C9A274',
  goldLight: '#F7E6CF',
  rose: '#F3A7BF',
  // ambient glows
  plum: '#7A2E77',
  indigo: '#3B2E8C',
  roseGlow: '#B4476F',
  // frosted glass
  glassFill: 'rgba(246, 238, 247, 0.06)',
  glassFillStrong: 'rgba(246, 238, 247, 0.10)',
  glassBorder: 'rgba(246, 238, 247, 0.14)',
  // utility
  onGold: '#2A1726', // text on champagne buttons
  success: '#A8D5BA',
  danger: '#F28B82',
  overlay: 'rgba(20, 11, 28, 0.6)',
} as const;

export const radius = {
  sm: 10,
  md: 14,
  card: 20, // standard card radius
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

/** Font family names, as registered in src/theme/fonts.ts */
export const fonts = {
  serif: 'InstrumentSerif_400Regular',
  serifItalic: 'InstrumentSerif_400Regular_Italic',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemiBold: 'Inter_600SemiBold',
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
