import React, { memo, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useReduceMotion } from '../../theme';
import { AUTH_FONT, UI2 } from './tokens';

export function interpolateCount(from: number, to: number, progress: number): number {
  const t = Math.max(0, Math.min(1, progress));
  const eased = 1 - Math.pow(1 - t, 3);
  return Math.round(from + (to - from) * eased);
}

interface BigNumberProps {
  value: number | string;
  label: string;
  size?: 56 | 40 | 30;
  suffix?: string;
  animate?: boolean;
  accessibilityLabel?: string;
}

/**
 * Large display number (56, 40, or 30) with a 13 label underneath
 * (Coding tasks/11, sections 2.2, 2.5 #13, 2.6).
 * Counts up smoothly when numeric value changes unless calm mode is active.
 */
export const BigNumber = memo(function BigNumber({
  value,
  label,
  size = 40,
  suffix = '',
  animate = true,
  accessibilityLabel,
}: BigNumberProps) {
  const calm = useReduceMotion();
  const isNumeric = typeof value === 'number' && Number.isFinite(value);
  const [shown, setShown] = useState<number>(isNumeric ? value : 0);
  const prevRef = useRef<number>(isNumeric ? value : 0);

  useEffect(() => {
    if (!isNumeric) return;
    if (calm || !animate || prevRef.current === value) {
      prevRef.current = value;
      setShown(value);
      return;
    }
    const startVal = prevRef.current;
    const endVal = value;
    prevRef.current = endVal;
    const duration = 360;
    const start = Date.now();
    const id = setInterval(() => {
      const elapsed = Date.now() - start;
      const ratio = elapsed / duration;
      if (ratio >= 1) {
        setShown(endVal);
        clearInterval(id);
      } else {
        setShown(interpolateCount(startVal, endVal, ratio));
      }
    }, 16);
    return () => clearInterval(id);
  }, [animate, calm, isNumeric, value]);

  const displayText = `${isNumeric ? shown : value}${suffix}`;
  const fullA11y = accessibilityLabel ?? `${value}${suffix} ${label}`;

  return (
    <View style={styles.wrap} accessible accessibilityLabel={fullA11y}>
      <Text
        style={[
          styles.number,
          { fontSize: size, lineHeight: Math.round(size * 1.06) },
        ]}
      >
        {displayText}
      </Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: {
    gap: 2,
  },
  number: {
    fontFamily: AUTH_FONT.display,
    fontWeight: '700',
    letterSpacing: -1.2,
    color: UI2.ink,
    fontVariant: ['tabular-nums'],
  },
  label: {
    fontFamily: AUTH_FONT.sans,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    color: UI2.ink2,
  },
});
