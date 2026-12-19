import React, { useState } from 'react';
import { Keyboard, StyleSheet, Text, View } from 'react-native';
import { AuthApiError, normalizeVerificationCode, requestBackupConfirmCode, type OwnerProof } from '../utils/auth';
import { TYPE_IT, useForgetOnLeaving } from '../utils/forget';
import { useUser } from '../utils/UserContext';
import { EMAIL_NOT_SENT } from './auth/AuthForms';
import { AUTH_FONT, CodeInput, Field, LiquidButton, Note, TextLink, UI2 } from './ui2';

interface Props {
  label: string;
  passwordLabel?: string;
  /** What must be right before asking who it is. Returns what's wrong, or null. */
  check?: () => string | null;
  onProved: (token: string, proof: OwnerProof) => Promise<void>;
}

/**
 * Being signed in isn't enough for what can't be undone: the password, or for an account made with
 * Google a code sent to its email. Wording is a draft for the owner (19 Dec 2026).
 */
export function OwnerCheck({ label, passwordLabel = 'Your password', check, onProved }: Props) {
  const { accessToken, accountUser } = useUser();
  const hasPassword = accountUser?.has_password !== false;
  const [password, setPassword] = useState('');
  const [code, setCode] = useState<string | null>(null); // null until one is sent
  const [devCode, setDevCode] = useState<string | null>(null);
  const [mailFailed, setMailFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useForgetOnLeaving(() => { setPassword(''); setError(null); });

  const run = async (work: (token: string) => Promise<void>) => {
    if (busy || !accessToken) return;
    Keyboard.dismiss();
    const wrong = check?.();
    setError(wrong ?? null);
    if (wrong) return;
    setBusy(true);
    try {
      await work(accessToken);
    } catch (err) {
      if (err instanceof AuthApiError && err.code === 'wrong_password') setPassword('');
      setError(err instanceof TypeError ? "Can't reach Grove right now. Please try again in a bit." : err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const sendCode = () => run(async (token) => {
    const sent = await requestBackupConfirmCode(token);
    setDevCode(sent.dev_code ?? null);
    setMailFailed(sent.email_sent === false && !sent.dev_code);
    setCode('');
  });

  const go = () => run(async (token) => {
    if (hasPassword) {
      if (!password) throw new Error('Please enter your password.');
      await onProved(token, { password });
      setPassword('');
      return;
    }
    const clean = normalizeVerificationCode(code ?? '');
    if (clean.length !== 6) throw new Error('Enter the 6-digit code sent to your email.');
    await onProved(token, { confirm_code: clean });
    setCode(null);
  });

  return (
    <View>
      {hasPassword ? (
        <Field
          label={passwordLabel} password value={password} editable={!busy} {...TYPE_IT}
          returnKeyType="done" onSubmitEditing={go} onChangeText={(v) => { setPassword(v); setError(null); }}
        />
      ) : code === null ? (
        <Text style={styles.words}>To check it's you, we'll send a code to {accountUser?.email}.</Text>
      ) : (
        <View style={{ gap: 12 }}>
          <Text style={styles.words}>Sent to {accountUser?.email}</Text>
          {mailFailed ? <Note text={EMAIL_NOT_SENT} /> : null}
          {devCode ? <Note kind="info" text={`Local test code: ${devCode}`} /> : null}
          <CodeInput value={code} editable={!busy} onSubmit={go} onChange={(v) => { setCode(v); setError(null); }} />
        </View>
      )}
      {error ? <View style={{ marginTop: 12 }}><Note text={error} /></View> : null}
      <View style={{ height: 18 }} />
      {!hasPassword && code === null
        ? <LiquidButton label="Send code" onPress={sendCode} busy={busy} />
        : <LiquidButton label={label} onPress={go} busy={busy} />}
      {!hasPassword && code !== null ? <TextLink label="Resend code" onPress={sendCode} disabled={busy} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  words: { fontFamily: AUTH_FONT.sans, fontSize: 14, lineHeight: 20, color: UI2.ink2 },
});
