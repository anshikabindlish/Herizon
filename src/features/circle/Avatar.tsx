/** Owner: Ishika. Companion avatar: a photo when given, otherwise (or if it fails to load) illustrated initials. */
import { useState } from 'react';
import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop, Text as SvgText } from 'react-native-svg';

import { colors, fonts } from '@/theme';

const initials = (name: string) =>
  name
    .replace(/^Dr\.?\s+/i, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('');

export function Avatar({
  name,
  image,
  accent = colors.gold,
  size = 56,
  ring = false,
  dashed = false,
}: {
  name: string;
  image?: ImageSourcePropType;
  accent?: string;
  size?: number;
  ring?: boolean;
  dashed?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const ringStyle = ring ? { borderWidth: 2, borderColor: accent, borderStyle: dashed ? ('dashed' as const) : ('solid' as const), padding: 2 } : null;
  const inner = size - (ring ? 8 : 0);
  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2 }, styles.wrap, ringStyle]} accessibilityLabel={name}>
      {image && !failed ? (
        <Image source={image} onError={() => setFailed(true)} style={{ width: inner, height: inner, borderRadius: inner / 2 }} resizeMode="cover" />
      ) : (
        <Svg width={inner} height={inner} viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id={`a-${name}`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={accent} stopOpacity="0.95" />
              <Stop offset="1" stopColor="#3B2E8C" stopOpacity="0.9" />
            </LinearGradient>
          </Defs>
          <Circle cx="50" cy="50" r="50" fill={`url(#a-${name})`} />
          <Circle cx="50" cy="50" r="46" fill="none" stroke="rgba(246,238,247,0.25)" strokeWidth="1.5" />
          <SvgText x="50" y="62" fontSize="36" fontFamily={fonts.serif} fill={colors.text} textAnchor="middle">
            {initials(name)}
          </SvgText>
        </Svg>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: colors.bg },
});
