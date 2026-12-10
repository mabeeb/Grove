import React, { forwardRef, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { CarvedLine } from './CarvedText';
import { PENCIL_FIELD } from './palette';

const BOX_WIDE = require('../../assets/welcome/pencil-box-wide.png');

interface PencilFieldProps extends Omit<TextInputProps, 'style' | 'secureTextEntry'> {
  /** The field's name for screen readers; also the hint inside the box unless `hint` is given. */
  label: string;
  /** The hint inside the box, when a carved label sits above it instead (sign-up, spec 11.15). */
  hint?: string;
  width: number;
  fontLoaded: boolean;
  /** A password field: hidden text with a carved "Show" / "Hide" at the right edge. */
  password?: boolean;
}

/**
 * A field from the welcome reference design (`.fld.w`): the hand-drawn pencil frame
 * (`assets/welcome/pencil-box-wide.png`, stretched), pale paper inside it, and the typed text in
 * the plain system font (never carved, so it stays readable).
 */
export type PencilFieldRef = React.ComponentRef<typeof TextInput>;

export const PencilField = forwardRef<PencilFieldRef, PencilFieldProps>(function PencilField(
  { label, hint, width, fontLoaded, password = false, ...inputProps },
  ref,
) {
  const [shown, setShown] = useState(false);
  return (
    <View style={[styles.wrap, { width }]}>
      <Image source={BOX_WIDE} style={styles.frame} resizeMode="stretch" accessible={false} />
      <View style={styles.paper} pointerEvents="none" />
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        // Never learn or suggest what's typed here (keyboards can keep a history of words).
        autoCorrect={false}
        spellCheck={false}
        placeholder={hint ?? label}
        placeholderTextColor={PENCIL_FIELD.hint}
        secureTextEntry={password && !shown}
        style={[styles.input, { paddingRight: password ? 74 : 20 }]}
        {...inputProps}
      />
      {password ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={shown ? 'Hide password' : 'Show password'}
          onPress={() => setShown((s) => !s)}
          hitSlop={12}
          style={styles.eye}
        >
          <CarvedLine text={shown ? 'Hide' : 'Show'} size={13} tone="dark" fontLoaded={fontLoaded} />
        </Pressable>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { height: 48, justifyContent: 'center' },
  frame: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
  // Reference `.fld:before`: inset 6 9 9 6, rounded 10, drawn over the frame's inside.
  paper: {
    position: 'absolute',
    top: 6,
    right: 9,
    bottom: 9,
    left: 6,
    borderRadius: 10,
    backgroundColor: PENCIL_FIELD.paper,
  },
  // Reference `.w input`: 17-point system font, padding 0 64 8 20.
  input: {
    position: 'absolute',
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
    paddingLeft: 20,
    paddingTop: 0,
    paddingBottom: 8,
    fontSize: 17,
    color: PENCIL_FIELD.text,
    // No browser focus ring around the pencil box (the box itself is the field).
    ...(Platform.OS === 'web' ? ({ outlineWidth: 0, outlineStyle: 'none' } as object) : null),
  },
  eye: { position: 'absolute', right: 20, top: 12 },
});
