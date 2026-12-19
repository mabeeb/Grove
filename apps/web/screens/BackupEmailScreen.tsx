import React, { useRef, useState } from 'react';
import { Keyboard, StyleSheet, Text, View } from 'react-native';
import { EMAIL_NOT_SENT } from '../components/auth/AuthForms';
import { Card, CodeInput, Note, TextLink } from '../components/auth/Bits';
import { Field, type FieldRef } from '../components/auth/Field';
import { LiquidButton } from '../components/auth/LiquidButton';
import { AppPage, AUTH_FONT, PageHeader, UI2 } from '../components/ui2';
import {
  AuthApiError,
  isValidEmail,
  normalizeVerificationCode,
  requestBackupConfirmCode,
  requestBackupEmail,
  verifyBackupEmail,
  type OwnerProof,
  type ResendCodeResult,
} from '../utils/auth';
import { TYPE_IT, useForgetOnLeaving } from '../utils/forget';
import { useUser } from '../utils/UserContext';

/**
 * Me › Account › Backup email: where a code can go when the person can't open the account's own email
 * ("Can't get into your email?"). The address counts only once its 6-digit code is entered; until then
 * a backup email that's already confirmed stays in use. A backup email can take over the account, so
 * it needs the password first, or, for an account made with Google, a code sent to the main email
 * (owner, 18 Dec 2026). New wording here is a draft for the owner.
 */
export default function BackupEmailScreen({ navigation }: any) {
  const { accessToken, accountUser, updateAccountUser } = useUser();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // Which code is being waited for: the main email's (Google accounts) or the new backup email's.
  const [step, setStep] = useState<'email' | 'confirm' | 'verify'>('email');
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [mailFailed, setMailFailed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const passwordRef = useRef<FieldRef>(null);
  const saved = accountUser?.backup_email;
  const hasPassword = accountUser?.has_password !== false;
  const cleanEmail = email.trim().toLowerCase();

  useForgetOnLeaving(() => setPassword(''));

  const run = async (work: (token: string) => Promise<void>) => {
    if (busy || !accessToken) return;
    Keyboard.dismiss();
    setError(null);
    setBusy(true);
    try {
      await work(accessToken);
    } catch (err) {
      if (err instanceof AuthApiError && err.code === 'wrong_password') setPassword('');
      setError(err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const waitForCode = (next: 'confirm' | 'verify', res: ResendCodeResult) => {
    setDevCode(res.dev_code ?? null);
    setMailFailed(res.email_sent === false && !res.dev_code);
    setCode('');
    setStep(next);
  };

  const askForBackup = async (token: string, proof?: OwnerProof) => {
    const res = await requestBackupEmail(token, cleanEmail, proof);
    setPassword('');
    waitForCode('verify', res);
  };

  const start = () => {
    if (!isValidEmail(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (hasPassword && !password) {
      setError('Please enter your password.');
      return;
    }
    void run(async (token) => {
      if (hasPassword) await askForBackup(token, { password });
      else waitForCode('confirm', await requestBackupConfirmCode(token));
    });
  };

  const submitCode = () => {
    const clean = normalizeVerificationCode(code);
    if (clean.length !== 6) {
      setError('Enter the 6-digit code sent to your email.');
      return;
    }
    void run(async (token) => {
      if (step === 'confirm') {
        await askForBackup(token, { confirm_code: clean });
        return;
      }
      await updateAccountUser(await verifyBackupEmail(token, clean));
      setStep('email');
      setEmail('');
      setCode('');
      setDevCode(null);
    });
  };

  const resend = () =>
    void run(async (token) => {
      if (step === 'confirm') {
        waitForCode('confirm', await requestBackupConfirmCode(token));
        return;
      }
      try {
        await askForBackup(token);
      } catch (err) {
        // The last code ran out, so the server wants to know again that it's the owner.
        if (!(err instanceof AuthApiError) || !['wrong_password', 'invalid_code'].includes(err.code)) throw err;
        setStep('email');
        if (hasPassword) setError('Please enter your password.');
      }
    });

  return (
    <AppPage
      hasTabBar={false}
      header={
        <PageHeader
          variant="inner"
          title="Backup email"
          subtitle="If you can't get into your main email, we'll send the code here."
          onBack={() => navigation.goBack()}
        />
      }
    >
      {saved ? <Note kind="info" text={`Your backup email is ${saved}.`} /> : null}
      <Card>
        {step !== 'email' ? (
          <>
            {step === 'confirm' ? <Text style={styles.sentTo}>First, enter the code we sent to your main email.</Text> : null}
            <Text style={styles.sentTo}>Sent to {step === 'confirm' ? accountUser?.email : cleanEmail}</Text>
            {mailFailed ? <View style={styles.gap}><Note text={EMAIL_NOT_SENT} /></View> : null}
            {devCode ? <View style={styles.gap}><Note kind="info" text={`Local test code: ${devCode}`} /></View> : null}
            <View style={styles.gap}>
              <CodeInput
                value={code}
                onChange={(v) => {
                  setCode(v);
                  setError(null);
                }}
                editable={!busy}
                onSubmit={submitCode}
              />
            </View>
          </>
        ) : (
          <>
            <Field
              label={saved ? 'New backup email' : 'Email address'}
              hint="you@example.com"
              value={email}
              onChangeText={(v) => {
                setEmail(v);
                setError(null);
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType={hasPassword ? 'next' : 'send'}
              submitBehavior={hasPassword ? 'submit' : undefined}
              onSubmitEditing={hasPassword ? () => passwordRef.current?.focus() : start}
              editable={!busy}
            />
            {hasPassword ? (
              <View style={{ marginTop: 16 }}>
                <Field
                  ref={passwordRef}
                  label="Password"
                  password
                  value={password}
                  onChangeText={(v) => {
                    setPassword(v);
                    setError(null);
                  }}
                  {...TYPE_IT}
                  returnKeyType="send"
                  onSubmitEditing={start}
                  editable={!busy}
                />
              </View>
            ) : null}
          </>
        )}
        {error ? <View style={styles.gap}><Note text={error} /></View> : null}
        <View style={{ height: 18 }} />
        {step !== 'email' ? (
          <>
            <LiquidButton label={step === 'confirm' ? 'Continue' : 'Verify email'} onPress={submitCode} busy={busy} />
            <View style={styles.links}>
              <TextLink label="Resend code" onPress={resend} disabled={busy} />
              <TextLink
                label="Use a different email"
                onPress={() => {
                  setStep('email');
                  setError(null);
                }}
                disabled={busy}
              />
            </View>
          </>
        ) : (
          <LiquidButton label="Send code" onPress={start} busy={busy} />
        )}
      </Card>
    </AppPage>
  );
}

const styles = StyleSheet.create({
  gap: { marginTop: 12 },
  sentTo: { fontFamily: AUTH_FONT.sans, fontSize: 14, lineHeight: 20, color: UI2.ink2 },
  links: { marginTop: 8, flexDirection: 'row', justifyContent: 'space-between' },
});
