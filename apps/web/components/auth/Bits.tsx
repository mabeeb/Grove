import React, { forwardRef, memo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { normalizeVerificationCode } from '../../utils/auth';
import { AUTH, AUTH_FONT, cardShadow } from './look';

/** A solid white card with a soft shadow. */
export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, cardShadow, style]}>{children}</View>;
}

/** A message: "alert" (something to fix) or "info" (news). Read out when it appears. */
export const Note = memo(function Note({ text, kind = 'alert' }: { text: string; kind?: 'alert' | 'info' }) {
  const alert = kind === 'alert';
  return (
    <View
      style={[styles.note, { backgroundColor: alert ? AUTH.dangerBg : AUTH.infoBg }]}
      accessibilityRole={alert ? 'alert' : undefined}
      accessibilityLiveRegion="polite"
    >
      <View style={[styles.noteIcon, { backgroundColor: alert ? AUTH.danger : AUTH.accent }]}>
        <Text style={styles.noteIconText}>{alert ? '!' : 'i'}</Text>
      </View>
      <Text style={[styles.noteText, { color: alert ? AUTH.danger : AUTH.ink }]}>{text}</Text>
    </View>
  );
});

/** A text link (teal, bold), at least 44 points tall to tap. */
export function TextLink({ label, onPress, disabled, align = 'flex-start' }: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  align?: 'flex-start' | 'center' | 'flex-end';
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} disabled={disabled} style={[styles.link, { alignSelf: align }]}>
      <Text style={styles.linkText}>{label}</Text>
    </Pressable>
  );
}

/** A tick box with its words beside it. */
export function Tick({ label, checked, onToggle, disabled, accessibilityLabel }: {
  label: string;
  checked: boolean;
  onToggle: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
      aria-checked={checked}
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onToggle}
      disabled={disabled}
      style={styles.tickRow}
    >
      <View style={[styles.tickBox, checked && { backgroundColor: AUTH.accent, borderColor: AUTH.accent }]}>
        {checked ? (
          <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M5 12l5 5L20 7" />
          </Svg>
        ) : null}
      </View>
      <Text style={styles.tickText}>{label}</Text>
    </Pressable>
  );
}

/**
 * The 6-digit code as six boxes, one digit each. One hidden box takes the typing, so typing fills them
 * left to right, deleting goes back, and pasting a code (or the phone offering it from an email)
 * fills all six. No maxLength: "123 456" or "Your code: 123456" is longer before the digits are picked out.
 */
export const CodeInput = forwardRef<React.ComponentRef<typeof TextInput>, {
  value: string;
  onChange: (code: string) => void;
  editable?: boolean;
  onSubmit?: () => void;
}>(function CodeInput({ value, onChange, editable = true, onSubmit }, ref) {
  const [focused, setFocused] = useState(false);
  const digits = normalizeVerificationCode(value);
  const current = Math.min(digits.length, 5);
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  React.useImperativeHandle(ref, () => inputRef.current as React.ComponentRef<typeof TextInput>);
  return (
    <Pressable onPress={() => inputRef.current?.focus()} accessible={false} style={styles.codeRow}>
      {Array.from({ length: 6 }, (_, i) => {
        const active = focused && i === current;
        return (
          <View key={i} style={[styles.codeBox, active && styles.codeBoxOn]} pointerEvents="none">
            <Text style={styles.codeDigit}>{digits[i] ?? ''}</Text>
            {active && !digits[i] ? <View style={styles.caret} /> : null}
          </View>
        );
      })}
      <TextInput
        ref={inputRef}
        value={digits}
        onChangeText={(v) => onChange(normalizeVerificationCode(v))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onSubmitEditing={onSubmit}
        editable={editable}
        keyboardType="number-pad"
        inputMode="numeric"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        autoCorrect={false}
        spellCheck={false}
        caretHidden
        accessibilityLabel="6-digit verification code"
        accessibilityHint={`${digits.length} of 6 digits entered`}
        style={styles.hiddenInput}
      />
    </Pressable>
  );
});

/** The password rule as four bars and four words that turn teal as each part is met. */
export function PasswordRule({ value }: { value: string }) {
  const parts = [
    { ok: value.length >= 8, text: '8+ characters' },
    { ok: /\p{L}/u.test(value), text: 'a letter' },
    { ok: /\p{Nd}/u.test(value), text: 'a number' },
    { ok: /[^\p{L}\p{Nd}\s]/u.test(value), text: 'a symbol' },
  ];
  const met = parts.filter((p) => p.ok).length;
  return (
    <View style={{ gap: 6 }} accessibilityLabel={`Password: ${met} of 4 parts of the rule met`}>
      <View style={styles.bars}>
        {parts.map((_, i) => (
          <View key={i} style={[styles.bar, i < met && { backgroundColor: AUTH.accent }]} />
        ))}
      </View>
      <View style={styles.ruleRow}>
        {parts.map((p) => (
          <Text key={p.text} style={[styles.ruleText, p.ok && { color: AUTH.accent, fontWeight: '600' }]}>
            {p.text}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: AUTH.card, borderRadius: 28, borderWidth: 1, borderColor: 'rgba(17,24,39,0.05)', padding: 20 },
  note: { flexDirection: 'row', gap: 10, borderRadius: 16, padding: 12, alignItems: 'flex-start' },
  noteIcon: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  noteIconText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  noteText: { flex: 1, fontFamily: AUTH_FONT.sans, fontSize: 14, lineHeight: 20 },
  link: { minHeight: 44, justifyContent: 'center' },
  linkText: { fontFamily: AUTH_FONT.sans, fontSize: 15, fontWeight: '700', color: AUTH.accentDark },
  tickRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  tickBox: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, borderColor: 'rgba(17,24,39,0.25)', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  tickText: { flex: 1, fontFamily: AUTH_FONT.sans, fontSize: 15, color: AUTH.ink },
  codeRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  codeBox: { flex: 1, height: 58, borderRadius: 14, borderWidth: 1, borderColor: AUTH.line, backgroundColor: AUTH.field, alignItems: 'center', justifyContent: 'center' },
  codeBoxOn: { borderColor: AUTH.accent, borderWidth: 1.5, backgroundColor: '#FFFFFF' },
  codeDigit: { fontFamily: AUTH_FONT.display, fontSize: 24, fontWeight: '700', color: AUTH.ink },
  caret: { position: 'absolute', width: 2, height: 24, borderRadius: 1, backgroundColor: AUTH.accent },
  hiddenInput: {
    position: 'absolute',
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
    opacity: 0,
    color: 'transparent',
    fontSize: 16,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none', cursor: 'pointer' } as object) : null),
  },
  bars: { flexDirection: 'row', gap: 6 },
  bar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: 'rgba(17,24,39,0.10)' },
  ruleRow: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 2 },
  ruleText: { fontFamily: AUTH_FONT.sans, fontSize: 12, color: AUTH.ink2 },
});
