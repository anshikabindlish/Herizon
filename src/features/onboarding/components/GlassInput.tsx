import { StyleSheet, TextInput, type TextInputProps } from 'react-native';

import { colors, fonts, radius, spacing } from '@/theme';

/** Text input styled as frosted glass. */
export function GlassInput({ style, multiline, ...rest }: TextInputProps) {
  return (
    <TextInput
      placeholderTextColor="rgba(201, 187, 214, 0.55)"
      selectionColor={colors.gold}
      multiline={multiline}
      textAlignVertical={multiline ? 'top' : 'center'}
      style={[styles.input, multiline && styles.multiline, style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.glassFill,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  multiline: { minHeight: 110 },
});
