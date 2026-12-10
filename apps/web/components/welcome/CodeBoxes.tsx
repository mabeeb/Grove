import React, { forwardRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { normalizeVerificationCode } from '../../utils/auth';
import { GRAPHITE, PENCIL_FIELD } from './palette';

const BOX_W = 44;
const BOX_H = 52;

// One hand-drawn pencil square, 44 × 52, with two slightly uneven passes like the field frames.
// The six boxes use three drawings in turn, so they don't look stamped.
const OUTLINES = [
  'M4.4 4.9 C 16 4.2, 28 4.6, 39.6 4.4 C 40 19, 39.7 33, 39.4 47.6 C 28 48, 16 47.6, 4.6 47.9 C 4.2 33, 4.6 19, 4.4 4.9 Z',
  'M4.8 4.4 C 16 4.8, 28 4.3, 39.3 4.8 C 39.8 19, 39.4 33, 39.8 47.3 C 28 47.8, 16 48.1, 4.3 47.5 C 4.7 33, 4.2 19, 4.8 4.4 Z',
  'M4.2 4.6 C 16 4.4, 28 4.9, 39.8 4.6 C 39.5 19, 40 33, 39.5 47.8 C 28 47.4, 16 47.9, 4.5 47.6 C 4.1 33, 4.4 19, 4.2 4.6 Z',
];
const SECOND_PASS = [
  'M3.6 5.8 C 15 4.9, 29 5.4, 40.4 3.9 M40.5 5.6 C 40.3 20, 40.6 34, 40.1 48.4 M38.4 48.6 C 27 48.9, 15 48.3, 3.7 48.7 M5.1 48.2 C 4.8 33, 5.2 19, 4.1 3.8',
  'M4.1 4.0 C 16 5.3, 28 4.6, 40.6 5.2 M39.9 3.9 C 40.6 19, 40.1 34, 40.5 48.1 M40.1 48.5 C 28 48.6, 16 48.9, 3.5 48.2 M3.6 47.4 C 3.9 33, 3.5 19, 4.0 5.4',
  'M3.8 4.0 C 15 5.1, 29 4.2, 40.3 5.5 M40.7 4.7 C 40.2 20, 40.8 33, 40.2 48.8 M39.6 47.9 C 28 48.8, 16 48.2, 3.9 48.6 M4.8 48.9 C 4.6 33, 4.9 19, 4.6 3.9',
];

interface CodeBoxesProps {
  value: string;
  onChange: (code: string) => void;
  /** Total width to spread the six boxes over (the form's width). */
  width: number;
  editable?: boolean;
  onFocus?: () => void;
  onSubmit?: () => void;
}

/**
 * The 6-digit code as six separate pencil boxes, one digit each (spec 11.15, the code step). One
 * hidden box takes the typing, so typing fills them left to right, deleting goes back, and pasting a
 * code (or the phone offering the code from an email) fills all six at once. Tapping any box opens
 * the number keyboard. The digits are plain, 24 points, so they're easy to read.
 */
export const CodeBoxes = forwardRef<React.ComponentRef<typeof TextInput>, CodeBoxesProps>(function CodeBoxes(
  { value, onChange, width, editable = true, onFocus, onSubmit },
  ref,
) {
  const [focused, setFocused] = useState(false);
  const digits = normalizeVerificationCode(value);
  const gap = (width - 6 * BOX_W) / 5;
  const current = Math.min(digits.length, 5);
  const inputRef = React.useRef<React.ComponentRef<typeof TextInput>>(null);
  React.useImperativeHandle(ref, () => inputRef.current as React.ComponentRef<typeof TextInput>);

  return (
    <Pressable onPress={() => inputRef.current?.focus()} accessible={false} style={[styles.row, { width, gap }]}>
      {Array.from({ length: 6 }, (_, i) => {
        const digit = digits[i] ?? '';
        const active = focused && i === current;
        return (
          <View key={i} style={styles.box} pointerEvents="none">
            <View style={[styles.paper, active && styles.paperActive]} />
            <Svg width={BOX_W} height={BOX_H} viewBox={`0 0 ${BOX_W} ${BOX_H}`} style={StyleSheet.absoluteFill}>
              <Path
                d={OUTLINES[i % 3]}
                fill="none"
                stroke={GRAPHITE.g700}
                strokeWidth={active ? 2 : 1.5}
                strokeLinejoin="round"
              />
              <Path
                d={SECOND_PASS[i % 3]}
                fill="none"
                stroke={GRAPHITE.g500}
                strokeWidth={0.8}
                strokeOpacity={0.7}
                strokeLinecap="round"
              />
            </Svg>
            <Text style={styles.digit}>{digit}</Text>
            {active && !digit ? <View style={styles.caret} /> : null}
          </View>
        );
      })}
      <TextInput
        ref={inputRef}
        value={digits}
        onChangeText={(v) => onChange(normalizeVerificationCode(v))}
        onFocus={() => {
          setFocused(true);
          onFocus?.();
        }}
        onBlur={() => setFocused(false)}
        onSubmitEditing={onSubmit}
        editable={editable}
        keyboardType="number-pad"
        inputMode="numeric"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        autoCorrect={false}
        spellCheck={false}
        // No maxLength: a pasted "123 456" or "Your code: 123456" is longer than 6 before the digits are picked out.
        caretHidden
        accessibilityLabel="6-digit verification code"
        accessibilityHint={`${digits.length} of 6 digits entered`}
        style={styles.hiddenInput}
      />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', height: BOX_H },
  box: { width: BOX_W, height: BOX_H, alignItems: 'center', justifyContent: 'center' },
  paper: {
    position: 'absolute',
    left: 5,
    top: 5,
    right: 5,
    bottom: 5,
    borderRadius: 6,
    backgroundColor: PENCIL_FIELD.paper,
  },
  paperActive: { backgroundColor: 'rgba(226, 233, 214, 0.97)' },
  digit: { fontSize: 24, color: PENCIL_FIELD.text, fontWeight: '500' },
  caret: { position: 'absolute', width: 2, height: 24, borderRadius: 1, backgroundColor: GRAPHITE.g700 },
  // The box that takes the typing sits over the six, invisible; taps reach it directly.
  hiddenInput: {
    position: 'absolute',
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
    opacity: 0,
    color: 'transparent',
    fontSize: 16, // 16 or more, or Safari on an iPhone zooms in when it's tapped
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none', cursor: 'pointer' } as object) : null),
  },
});
