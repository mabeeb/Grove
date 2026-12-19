import React, { forwardRef, memo, useEffect, useState } from 'react';
import { AppState, Platform, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { AUTH, AUTH_FONT } from './look';

export type FieldRef = React.ComponentRef<typeof TextInput>;

interface FieldProps extends Omit<TextInputProps, 'style' | 'secureTextEntry'> {
  /** The name above the box, also read by screen readers. */
  label: string;
  /** The hint inside the empty box. */
  hint?: string;
  /** A password box: hidden text and an eye button to show or hide it. */
  password?: boolean;
}

/**
 * A box on the signed-out pages: the name above it, a soft grey box that turns white with a teal ring
 * while it's being typed in. Passwords are hidden, never learned or suggested by the keyboard, and
 * an eye button shows or hides them. A shown password hides again when the box is emptied or the app is left.
 */
export const Field = memo(
  forwardRef<FieldRef, FieldProps>(function Field({ label, hint, password = false, onFocus, onBlur, ...inputProps }, ref) {
    const [focused, setFocused] = useState(false);
    const [shown, setShown] = useState(false);
    const empty = !inputProps.value;
    useEffect(() => { if (empty) setShown(false); }, [empty]);
    useEffect(() => {
      if (!password) return undefined;
      const left = AppState.addEventListener('change', (state) => { if (state !== 'active') setShown(false); });
      return () => left.remove();
    }, [password]);
    return (
      <View style={styles.wrap}>
        <Text style={styles.label}>{label}</Text>
        <View style={[styles.box, inputProps.multiline && styles.boxTall, focused && styles.boxOn]}>
          <TextInput
            ref={ref}
            accessibilityLabel={label}
            placeholder={hint}
            placeholderTextColor={AUTH.ink3}
            autoCorrect={false}
            spellCheck={false}
            secureTextEntry={password && !shown}
            onFocus={(e) => {
              setFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              onBlur?.(e);
            }}
            style={[styles.input, password ? { paddingRight: 52 } : null, inputProps.multiline ? styles.inputTall : null]}
            {...inputProps}
          />
          {password ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={shown ? 'Hide password' : 'Show password'}
              onPress={() => setShown((s) => !s)}
              style={styles.eye}
            >
              <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={AUTH.ink2} strokeWidth={1.8} strokeLinecap="round">
                <Path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
                <Circle cx={12} cy={12} r={3} />
                {shown ? <Path d="M4 20L20 4" /> : null}
              </Svg>
            </Pressable>
          ) : null}
        </View>
      </View>
    );
  }),
);

const styles = StyleSheet.create({
  boxTall: { height: 104 },
  inputTall: { paddingTop: 14, paddingBottom: 14, textAlignVertical: 'top' },
  wrap: { gap: 7 },
  label: { fontFamily: AUTH_FONT.sans, fontSize: 13, fontWeight: '600', color: AUTH.ink2 },
  box: {
    height: 54,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: AUTH.line,
    backgroundColor: AUTH.field,
    justifyContent: 'center',
  },
  boxOn: {
    borderColor: AUTH.accent,
    borderWidth: 1.5,
    backgroundColor: '#FFFFFF',
    ...(Platform.OS === 'web' ? ({ boxShadow: `0 0 0 4px ${AUTH.ring}` } as object) : null),
  },
  input: {
    flex: 1,
    paddingHorizontal: 16,
    fontFamily: AUTH_FONT.sans,
    fontSize: 16, // 16 or more, or Safari on an iPhone zooms in
    color: AUTH.ink,
    ...(Platform.OS === 'web' ? ({ outlineWidth: 0, outlineStyle: 'none' } as object) : null),
  },
  eye: { position: 'absolute', right: 4, top: 4, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
