import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, spacing } from '@/theme';

export function SectionLabel({ title, hint }: { title: string; hint?: string }) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{title}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xxs, marginTop: spacing.sm },
  title: { fontFamily: fonts.bodySemiBold, fontSize: 15, lineHeight: 21, color: colors.text },
  hint: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.muted },
});
