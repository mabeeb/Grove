import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { PENCIL_FIELD } from './palette';

const BOX_SMALL = require('../../assets/welcome/pencil-box-small.png');

/**
 * A message under the password field (spec 11.7, "Errors and messages"): a small pencil-drawn box
 * with a hand-drawn "!" in a circle, and the text in plain Graphite 900, 15 points, never carved,
 * so it's easy to read. Screen readers announce it as soon as it appears.
 *
 * kind="info" (the code step, 10 Dec 2026): the same box with a pencil "i" instead, for news that
 * isn't a problem ("We sent a 6-digit verification code to ..."); screen readers read it politely.
 */
export function PencilNote({ text, width, kind = 'alert' }: { text: string; width?: number; kind?: 'alert' | 'info' }) {
  const info = kind === 'info';
  return (
    <View
      style={[styles.wrap, width !== undefined ? { width } : null]}
      accessible
      accessibilityRole={info ? 'text' : 'alert'}
      accessibilityLiveRegion={info ? 'polite' : 'assertive'}
      accessibilityLabel={text}
    >
      <Image source={BOX_SMALL} style={styles.frame} resizeMode="stretch" accessible={false} />
      <View style={styles.paper} pointerEvents="none" />
      <View style={styles.row}>
        <Svg width={20} height={20} viewBox="0 0 20 20">
          {/* a slightly uneven pencil circle with an exclamation mark */}
          <Circle cx={10} cy={10} r={8.4} fill="none" stroke="#4A4642" strokeWidth={1.3} />
          <Path d="M2.2 9.2 C 3 4.2, 8 1.4, 12.6 2.2" fill="none" stroke="#4A4642" strokeWidth={0.7} strokeOpacity={0.6} />
          {info ? (
            <>
              <Circle cx={10.1} cy={5.9} r={1.1} fill="#2A2826" />
              <Path d="M10 8.8 L 10.2 14.8" stroke="#2A2826" strokeWidth={1.8} strokeLinecap="round" />
            </>
          ) : (
            <>
              <Path d="M10 5.2 L 9.8 11.4" stroke="#2A2826" strokeWidth={1.8} strokeLinecap="round" />
              <Circle cx={9.9} cy={14.4} r={1.1} fill="#2A2826" />
            </>
          )}
        </Svg>
        <Text style={styles.text}>{text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { minHeight: 48, justifyContent: 'center' },
  frame: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
  paper: {
    position: 'absolute',
    top: 5,
    right: 8,
    bottom: 9,
    left: 5,
    borderRadius: 10,
    backgroundColor: PENCIL_FIELD.paper,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 16, paddingRight: 22, paddingTop: 10, paddingBottom: 14 },
  text: { flex: 1, fontSize: 15, lineHeight: 20, color: '#2A2826' },
});
