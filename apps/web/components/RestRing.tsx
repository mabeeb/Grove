import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { type, useTokens } from '../theme';

const SIZE = 210;
const R = 96;
const ROUND = 2 * Math.PI * R;

/** The rest countdown inside a teal ring that empties. It never flashes. */
export function RestRing({ left, total, text }: { left: number; total: number; text: string }) {
  const t = useTokens();
  const share = Math.max(0, Math.min(1, left / Math.max(1, total)));
  return (
    <View style={styles.wrap} accessible accessibilityRole="timer" accessibilityLabel={`${left} seconds of rest left`}>
      <Svg width={SIZE} height={SIZE} style={StyleSheet.absoluteFill}>
        <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke={t.fill} strokeWidth={10} />
        <Circle
          cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke={t.primary} strokeWidth={10} strokeLinecap="round"
          strokeDasharray={`${ROUND}`} strokeDashoffset={ROUND * (1 - share)} transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
        />
      </Svg>
      <Text style={[type.timer, { color: t.text, fontSize: 56, lineHeight: 62 }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: SIZE, height: SIZE, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', marginVertical: 6 },
});
