import React, { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { WELCOME_PAPER } from './palette';

/**
 * A pale paper mist behind the taller forms on screen B (sign-up, and later the code step and the
 * password reset). Plain writing can't be read on the busy picture, so the form sits on a sheet of
 * the welcome paper that fades in from nothing over its first `fade` points; the scene still shows
 * faintly through it. It fills its parent.
 */
export function PaperMist({ fade = 110, strength = 0.86 }: { fade?: number; strength?: number }) {
  const id = `mist_${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={0} y2={fade}>
            <Stop offset={0} stopColor={WELCOME_PAPER.base} stopOpacity={0} />
            <Stop offset={0.55} stopColor={WELCOME_PAPER.base} stopOpacity={strength * 0.72} />
            <Stop offset={1} stopColor={WELCOME_PAPER.base} stopOpacity={strength} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
