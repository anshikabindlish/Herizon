/** Owner: Ishika. Live waveform: bar heights from the recorder (0-1), with a calm idle shimmer. */
import { StyleSheet, View } from 'react-native';

import { colors } from '@/theme';

import { WAVEFORM_BARS } from '../recorder';

export function Waveform({ levels, active }: { levels: number[]; active: boolean }) {
  const bars = levels.length ? levels : Array.from({ length: WAVEFORM_BARS }, () => 0);
  return (
    <View style={styles.row} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {bars.map((v, i) => (
        <View
          key={i}
          style={[
            styles.bar,
            { height: 4 + Math.round(v * 40), backgroundColor: active ? colors.gold : 'rgba(246, 238, 247, 0.18)' },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3 },
  bar: { width: 4, borderRadius: 2 },
});
