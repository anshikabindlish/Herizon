/** Owner: Ishika. Grace's illustrated avatar (SVG): a warm, simple portrait in the app's palette. */
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Stop } from 'react-native-svg';

export function GraceAvatar({ size = 56 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessibilityLabel="Grace, your AI coach">
      <Defs>
        <LinearGradient id="g-bg" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#7A2E77" />
          <Stop offset="1" stopColor="#B4476F" />
        </LinearGradient>
        <LinearGradient id="g-top" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#E8C9A0" />
          <Stop offset="1" stopColor="#C9A274" />
        </LinearGradient>
      </Defs>
      <Circle cx="32" cy="32" r="32" fill="url(#g-bg)" />
      {/* hair, back */}
      <Path d="M14 40c-2-14 5-27 18-27s20 13 18 27c-1 7-5 10-8 10H22c-3 0-7-3-8-10z" fill="#2A1726" />
      {/* shoulders */}
      <Path d="M12 64c1-10 9-15 20-15s19 5 20 15z" fill="url(#g-top)" />
      {/* neck + face */}
      <Path d="M28 44h8v7h-8z" fill="#C98F6B" />
      <Ellipse cx="32" cy="33" rx="11" ry="13" fill="#D9A07C" />
      {/* hair, front sweep */}
      <Path d="M20 30c2-9 8-13 14-13 6 0 10 4 11 10-6-1-11-4-14-8-2 5-6 9-11 11z" fill="#2A1726" />
      {/* face */}
      <Circle cx="27.5" cy="34" r="1.3" fill="#2A1726" />
      <Circle cx="36.5" cy="34" r="1.3" fill="#2A1726" />
      <Path d="M28.5 39.5c2 2 5 2 7 0" stroke="#7A2E3F" strokeWidth="1.4" strokeLinecap="round" fill="none" />
      <Circle cx="24.5" cy="37.5" r="2" fill="#F3A7BF" opacity="0.45" />
      <Circle cx="39.5" cy="37.5" r="2" fill="#F3A7BF" opacity="0.45" />
      {/* earring */}
      <Circle cx="21.3" cy="38.5" r="1.4" fill="#E8C9A0" />
    </Svg>
  );
}
