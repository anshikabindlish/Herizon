import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';

import { colors, fonts } from '../../theme/tokens';

interface Props {
  /** Full headline text. Use "\n" for line breaks. */
  text: string;
  /** A word/phrase inside `text` rendered in italic champagne gold (the signature touch). */
  accent?: string;
  size?: number;
  align?: 'left' | 'center';
  style?: StyleProp<TextStyle>;
}

/**
 * Instrument Serif headline with an optional italic gold accent.
 *   <SerifHeadline text={"Your experience\nnever expired."} accent="never expired." />
 */
export function SerifHeadline({ text, accent, size = 34, align = 'left', style }: Props) {
  const i = accent ? text.indexOf(accent) : -1;
  const base = [styles.base, { fontSize: size, lineHeight: size * 1.12, textAlign: align }, style];
  if (!accent || i < 0) {
    return <Text accessibilityRole="header" style={base}>{text}</Text>;
  }
  return (
    <Text accessibilityRole="header" style={base}>
      {text.slice(0, i)}
      <Text style={styles.accent}>{accent}</Text>
      {text.slice(i + accent.length)}
    </Text>
  );
}

const styles = StyleSheet.create({
  base: { fontFamily: fonts.serif, color: colors.text, letterSpacing: -0.3 },
  accent: { fontFamily: fonts.serifItalic, color: colors.gold },
});
