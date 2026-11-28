import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { spacing, TAB_BAR_SPACE } from '../../theme/tokens';
import { AmbientBackground } from './AmbientBackground';

interface Props {
  children?: ReactNode;
  /** Adds bottom space so content clears the floating tab bar. */
  withTabBar?: boolean;
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  /**
   * 'full' (default): glows, rising motes and the AR floor.
   * 'plain': just the dusk gradient and glows, for screens that draw their own animated scene
   * (e.g. Welcome), so two full scenes aren't animating on top of each other.
   */
  background?: 'full' | 'plain';
}

/** Standard screen shell: ambient background + safe area + optional scroll. */
export function Screen({ children, withTabBar = false, scroll = true, contentStyle, background = 'full' }: Props) {
  const inner = [styles.content, withTabBar && { paddingBottom: TAB_BAR_SPACE }, contentStyle];
  return (
    <View style={styles.root}>
      <AmbientBackground plain={background === 'plain'} />
      <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
        {scroll ? (
          <ScrollView contentContainerStyle={inner} showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.root, inner]}>{children}</View>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: spacing.xl, gap: spacing.lg, flexGrow: 1 },
});
