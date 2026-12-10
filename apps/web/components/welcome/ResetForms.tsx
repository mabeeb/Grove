import React, { memo, useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  isValidEmail,
  normalizeVerificationCode,
  requestPasswordReset,
  resetPassword,
  validatePassword,
} from '../../utils/auth';
import { useUser } from '../../utils/UserContext';
import { CarvedLine } from './CarvedText';
import { CodeBoxes } from './CodeBoxes';
import { MistPage, useKeepInView } from './MistPage';
import { GRAPHITE } from './palette';
import { PaperTag } from './PaperTag';
import { PencilField, type PencilFieldRef } from './PencilField';
import { PencilNote } from './PencilNote';

const LINK_SIZE = 14;

interface PageProps {
  fontsLoaded: boolean;
  stageWidth: number;
  left: number;
  width: number;
  top: number;
  visibleBottom: number;
}

/** Where step 2 starts: the email the code went to, and the test code on a laptop server. */
export interface ResetStart {
  email: string;
  devCode?: string | null;
}

function useAlive() {
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );
  return alive;
}

/**
 * "Forgot password?", step 1 (spec 05, sections 5.1 and 11.15; build queue item 1, step 4d): the
 * email, then "Send code". It always goes on to step 2, whatever the server finds, so nobody can tell
 * whether an email has an account. Wording: the owner's approved drafts (9 Dec 2026).
 */
export const ResetRequestForm = memo(function ResetRequestForm({
  initialEmail,
  onSent,
  ...page
}: PageProps & { initialEmail: string; onSent: (start: ResetStart) => void }) {
  const [email, setEmail] = useState(initialEmail);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const alive = useAlive();
  const keep = useKeepInView(page.visibleBottom, page.top);

  const send = async () => {
    if (busy) return;
    setError(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    Keyboard.dismiss();
    setBusy(true);
    try {
      const res = await requestPasswordReset(cleanEmail);
      onSent({ email: cleanEmail, devCode: res.dev_code ?? null });
    } catch (err) {
      if (alive.current) setError(err instanceof Error ? err.message : 'Could not send a reset code.');
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  return (
    <MistPage keep={keep} heading="Reset your password" {...page}>
      <Text style={styles.line}>We'll email you a 6-digit code.</Text>
      <View style={styles.section} onLayout={keep.place('email')}>
        <PencilField
          label="Email"
          width={page.width}
          fontLoaded={page.fontsLoaded}
          value={email}
          onChangeText={(v) => {
            setEmail(v);
            if (error) setError(null);
          }}
          onFocus={keep.focus('email')}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="send"
          onSubmitEditing={send}
          editable={!busy}
        />
      </View>
      {error ? (
        <View style={styles.section} onLayout={keep.place('error')}>
          <PencilNote text={error} width={page.width} />
        </View>
      ) : null}
      <View style={{ marginTop: 16 }}>
        <PaperTag
          label="Send code"
          variant="form"
          width={page.width}
          fontLoaded={page.fontsLoaded}
          onPress={send}
          busy={busy}
        />
      </View>
    </MistPage>
  );
});

/**
 * "Forgot password?", step 2: the six code boxes, a new password (the owner's rule), "Save new
 * password" and "Resend code". Saving signs the account out on every other phone and browser and
 * signs in here; the page sinks into the shadows, then the app opens (spec 11.15, step 3).
 *
 * Kept safe: the new password goes only to Grove's server, is never stored on the phone, is cleared
 * from memory once saved, and the keyboard is told not to learn it.
 */
export const ResetCodeForm = memo(function ResetCodeForm({
  email,
  devCode: firstDevCode,
  onSinkAway,
  ...page
}: PageProps & ResetStart & { onSinkAway: () => Promise<void> }) {
  const { loginUser, syncAllowed } = useUser();
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [devCode, setDevCode] = useState<string | null>(firstDevCode ?? null);
  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const alive = useAlive();
  const keep = useKeepInView(page.visibleBottom, page.top);
  const passwordRef = useRef<PencilFieldRef>(null);

  const save = async () => {
    if (busy) return;
    setError(null);
    setInfo(null);
    if (normalizeVerificationCode(code).length !== 6) {
      setError('Enter the 6-digit code sent to your email.');
      return;
    }
    const pwErr = validatePassword(password);
    if (pwErr) {
      setError(pwErr);
      return;
    }
    Keyboard.dismiss();
    setBusy(true);
    try {
      const session = await resetPassword(email, code, password);
      setPassword('');
      await onSinkAway();
      // Signed in: the account gate closes and the app opens.
      await loginUser(session.user.id, session.access_token, session.user.sync_allowed ?? syncAllowed, session.user);
    } catch (err) {
      if (alive.current) setError(err instanceof Error ? err.message : 'That verification code is invalid or expired.');
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  const resend = async () => {
    if (busy) return;
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      const res = await requestPasswordReset(email);
      setDevCode(res.dev_code ?? null);
      setCode('');
      setInfo(`A fresh 6-digit code was sent to ${email}.`);
    } catch (err) {
      if (alive.current) setError(err instanceof Error ? err.message : 'Could not send a reset code.');
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  return (
    <MistPage keep={keep} heading="Reset your password" {...page}>
      <Text style={styles.sentTo}>Sent to {email}</Text>
      {info ? (
        <View style={styles.section}>
          <PencilNote kind="info" text={info} width={page.width} />
        </View>
      ) : null}
      {devCode ? (
        <View style={styles.section}>
          <PencilNote kind="info" text={`Local test code: ${devCode}`} width={page.width} />
        </View>
      ) : null}
      <View style={styles.section} onLayout={keep.place('boxes')}>
        <CodeBoxes
          value={code}
          onChange={(v) => {
            setCode(v);
            if (error) setError(null);
            if (v.length === 6) passwordRef.current?.focus();
          }}
          width={page.width}
          editable={!busy}
          onFocus={keep.focus('boxes')}
        />
      </View>
      <View style={styles.section} onLayout={keep.place('password')}>
        <PencilField
          ref={passwordRef}
          label="New password"
          width={page.width}
          fontLoaded={page.fontsLoaded}
          password
          value={password}
          onChangeText={(v) => {
            setPassword(v);
            if (error) setError(null);
          }}
          onFocus={keep.focus('password')}
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="go"
          onSubmitEditing={save}
          editable={!busy}
        />
        {/* The owner's rule (10 Dec 2026); the same note as sign-up. */}
        <Text style={styles.note}>Use 8 or more characters, with a letter, a number and a symbol (like - . |).</Text>
      </View>
      {error ? (
        <View style={styles.section} onLayout={keep.place('error')}>
          <PencilNote text={error} width={page.width} />
        </View>
      ) : null}
      <View style={{ marginTop: 16 }}>
        <PaperTag
          label="Save new password"
          variant="form"
          width={page.width}
          fontLoaded={page.fontsLoaded}
          onPress={save}
          busy={busy}
        />
      </View>
      <View style={styles.links}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Resend code"
          onPress={resend}
          disabled={busy}
          style={styles.link}
        >
          <CarvedLine text="Resend code" size={LINK_SIZE} tone="dark" fontLoaded={page.fontsLoaded} underline />
        </Pressable>
      </View>
    </MistPage>
  );
});

const styles = StyleSheet.create({
  line: { marginTop: 6, fontSize: 15, lineHeight: 20, color: GRAPHITE.g700, textAlign: 'center' },
  sentTo: { marginTop: 8, fontSize: 13, lineHeight: 18, color: GRAPHITE.g500, textAlign: 'center' },
  section: { marginTop: 14, gap: 6 },
  note: { fontSize: 13, lineHeight: 18, color: GRAPHITE.g500 },
  links: { marginTop: 10, flexDirection: 'row', justifyContent: 'flex-start' },
  link: { minHeight: 44, paddingHorizontal: 4, justifyContent: 'center' },
});
