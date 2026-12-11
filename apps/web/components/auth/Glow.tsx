import React, { memo, useId, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, Path, RadialGradient, Stop } from 'react-native-svg';
import { AUTH } from './look';

/** A soft teal glow: centre as a share of the page's width, height in points, radius in points. */
export interface GlowSpot {
  x: number;
  y: number;
  r: number;
  opacity: number;
}

/**
 * The still teal glows behind a signed-out page, and on the welcome page the rings and the teal arc.
 * Drawn with react-native-svg so phones and the web look the same; nothing moves. It takes no touches
 * and screen readers skip it.
 */
export const Glow = memo(function Glow({ spots, rings = false }: { spots: GlowSpot[]; rings?: boolean }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  // Each glow needs its own gradient id: on the web every page's drawing shares one document.
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const { w, h } = size;
  const cx = w - 30;
  const cy = 250;
  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      {w > 0 ? (
        <Svg width={w} height={h}>
          <Defs>
            {spots.map((s, i) => (
              <RadialGradient key={i} id={`glow${uid}${i}`} cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor={AUTH.accent} stopOpacity={s.opacity} />
                <Stop offset="0.55" stopColor={AUTH.accent} stopOpacity={s.opacity * 0.45} />
                <Stop offset="1" stopColor={AUTH.accent} stopOpacity={0} />
              </RadialGradient>
            ))}
          </Defs>
          {spots.map((s, i) => (
            <Circle key={i} cx={s.x * w} cy={s.y} r={s.r} fill={`url(#glow${uid}${i})`} />
          ))}
          {rings ? (
            <G>
              {[90, 140, 190, 240, 290, 340].map((r) => (
                <Circle key={r} cx={cx} cy={cy} r={r} fill="none" stroke="rgba(17,24,39,0.08)" strokeWidth={1.2} />
              ))}
              <Path
                d={`M ${cx - 190} ${cy} A 190 190 0 0 1 ${cx - 70} ${cy - 177}`}
                stroke={AUTH.accent}
                strokeWidth={4}
                fill="none"
                strokeLinecap="round"
              />
            </G>
          ) : null}
        </Svg>
      ) : null}
    </View>
  );
});
