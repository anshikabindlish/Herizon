import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';

import { colors, fonts } from '../../theme/tokens';

/** Mandatory on every money screen. */
export function Disclaimer({ text, style }: { text?: string; style?: StyleProp<TextStyle> }) {
  return (
    <Text style={[styles.text, style]}>
      {text ?? 'Example figures / estimates, not financial or tax advice'}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: { fontFamily: fonts.body, fontSize: 11, lineHeight: 15, color: colors.muted, opacity: 0.85, textAlign: 'center' },
});
