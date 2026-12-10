import React, { useId } from 'react';
import { Platform, View } from 'react-native';
import Svg, { Defs, Line, LinearGradient, Stop, Text as SvgText } from 'react-native-svg';
import { CARVED_TONES, type CarvedTone } from './palette';
import {
  CINZEL_ASCENT,
  CINZEL_LINE_HEIGHT,
  measureCinzel,
  type CinzelWeight,
} from './cinzelMetrics';

/** Font family names registered with expo-font in `screens/WelcomePreview.tsx`. */
export const CINZEL_FAMILY: Record<CinzelWeight, string> = {
  bold: 'CinzelBold',
  semibold: 'CinzelSemiBold',
};

const SERIF_FALLBACK = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' });

interface CarvedLineProps {
  text: string;
  /** Font size in points. */
  size: number;
  tone?: CarvedTone;
  /** False until expo-font has loaded Cinzel; the system serif stands in meanwhile. */
  fontLoaded: boolean;
  weight?: CinzelWeight;
  /** Extra space after each letter, in em (the reference uses 0.04 em). */
  letterSpacingEm?: number;
  /** A dotted underline 3 points under the baseline, for the small links. */
  underline?: boolean;
  /** How far the light edge and the deep cut sit from the letters (1 point; 2 for big words). */
  depth?: number;
}

/**
 * One line of carved writing, as in the welcome reference design: the letters are filled with
 * fine sideways grain bands, a deep cut sits 1 point up and left, and a light edge 1 point down
 * and right. The layout box is the line box (width of the text × the font's line height), so it
 * lines up with the reference's measurements; the carving copies overflow it slightly.
 */
export function CarvedLine({
  text,
  size,
  tone = 'dark',
  fontLoaded,
  weight = 'bold',
  letterSpacingEm = 0.04,
  underline = false,
  depth = 1,
}: CarvedLineProps) {
  const rawId = useId();
  const gradId = `carve_${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;
  const palette = CARVED_TONES[tone];
  const letterSpacing = size * letterSpacingEm;
  const width = Math.ceil(measureCinzel(text, size, letterSpacing, weight));
  const height = Math.round(size * CINZEL_LINE_HEIGHT);
  const pad = depth + 2;
  const baseline = pad + size * CINZEL_ASCENT;
  const underlineY = baseline + 3.5;

  // Hard-edged bands repeating every 7 points from the top of the line box, like the
  // reference's repeating-linear-gradient (0–2, 2–3, 3–7).
  const periods = Math.ceil((height + 2 * pad) / 7) + 1;
  const stops: { offset: number; color: string }[] = [];
  const total = periods * 7;
  for (let p = 0; p < periods; p++) {
    const y0 = p * 7;
    const bands: [number, number, string][] = [
      [y0, y0 + 2, palette.stripes[0]],
      [y0 + 2, y0 + 3, palette.stripes[1]],
      [y0 + 3, y0 + 7, palette.stripes[2]],
    ];
    for (const [a, b, color] of bands) {
      stops.push({ offset: a / total, color }, { offset: b / total, color });
    }
  }

  const fontFamily = fontLoaded ? CINZEL_FAMILY[weight] : SERIF_FALLBACK;
  const fontWeight = fontLoaded ? 'normal' : 'bold';
  const layer = (dx: number, dy: number, fill: string, key: string) => (
    <React.Fragment key={key}>
      <SvgText
        x={pad + dx}
        y={baseline + dy}
        fontFamily={fontFamily}
        fontWeight={fontWeight}
        fontSize={size}
        letterSpacing={letterSpacing}
        fill={fill}
      >
        {text}
      </SvgText>
      {underline ? (
        <Line
          x1={pad + dx}
          x2={pad + dx + width - letterSpacing}
          y1={underlineY + dy}
          y2={underlineY + dy}
          stroke={fill}
          strokeWidth={1}
          strokeDasharray={[1, 1]}
        />
      ) : null}
    </React.Fragment>
  );

  return (
    <View style={{ width, height }} pointerEvents="none">
      <Svg
        width={width + 2 * pad}
        height={height + 2 * pad}
        style={{ position: 'absolute', left: -pad, top: -pad }}
      >
        <Defs>
          <LinearGradient
            id={gradId}
            gradientUnits="userSpaceOnUse"
            x1={0}
            y1={pad}
            x2={0}
            y2={pad + total}
          >
            {stops.map((s, i) => (
              <Stop key={i} offset={s.offset} stopColor={s.color} />
            ))}
          </LinearGradient>
        </Defs>
        {layer(-depth, -depth, palette.groove, 'groove')}
        {layer(depth, depth, palette.highlight, 'light')}
        {layer(0, 0, `url(#${gradId})`, 'face')}
      </Svg>
    </View>
  );
}
