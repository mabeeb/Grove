import React, { useState } from 'react';
import { Keyboard, StyleSheet, Text, View } from 'react-native';
import { EMAIL_NOT_SENT } from '../components/auth/AuthForms';
import { Card, CodeInput, Note, TextLink } from '../components/auth/Bits';
import { Field } from '../components/auth/Field';
import { LiquidButton } from '../components/auth/LiquidButton';
import { AppPage, AUTH_FONT, PageHeader, UI2 } from '../components/ui2';
import { isValidEmail, normalizeVerificationCode, requestBackupEmail, verifyBackupEmail } from '../utils/auth';
import { useUser } from '../utils/UserContext';

/**
 * Me › Account › Backup email: where a code can go when the person can't open the account's own email
 * ("Can't get into your email?"). The address counts only once its 6-digit code is entered; until then
 * a backup email that's already confirmed stays in use. New wording here is a draft for the owner.
 */
export default function BackupEmailScreen({ navigation }: any) {
  const { accessToken, accountUser, updateAccountUser } = useUser();
  const [email, setEmail] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [mailFailed, setMailFailed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const saved = accountUser?.backup_email;

  const run = async (work: (token: string) => Promise<void>) => {
    if (busy || !accessToken) return;
    Keyboard.dismiss();
    setError(null);
    setBusy(true);
    try {
      await work(accessToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const send = (to: string) => {
    const clean = to.trim().toLowerCase();
    if (!isValidEmail(clean)) {
      setError('Please enter a valid email address.');
      return;
    }
    void run(async (token) => {
      const res = await requestBackupEmail(token, clean);
      setDevCode(res.dev_code ?? null);
      setMailFailed(res.email_sent === false && !res.dev_code);
      setCode('');
      setSentTo(clean);
    });
  };

  const verify = () => {
    if (normalizeVerificationCode(code).length !== 6) {
      setError('Enter the 6-digit code sent to your email.');
      return;
    }
    void run(async (token) => {
      await updateAccountUser(await verifyBackupEmail(token, code));
      setSentTo(null);
      setEmail('');
      setCode('');
      setDevCode(null);
    });
  };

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
        {sentTo ? (
          <>
            <Text style={styles.sentTo}>Sent to {sentTo}</Text>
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
                onSubmit={verify}
              />
            </View>
          </>
        ) : (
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
            returnKeyType="send"
            onSubmitEditing={() => send(email)}
            editable={!busy}
          />
        )}
        {error ? <View style={styles.gap}><Note text={error} /></View> : null}
        <View style={{ height: 18 }} />
        {sentTo ? (
          <>
            <LiquidButton label="Verify email" onPress={verify} busy={busy} />
            <View style={styles.links}>
              <TextLink label="Resend code" onPress={() => send(sentTo)} disabled={busy} />
              <TextLink
                label="Use a different email"
                onPress={() => {
                  setSentTo(null);
                  setError(null);
                }}
                disabled={busy}
              />
            </View>
          </>
        ) : (
          <LiquidButton label="Send code" onPress={() => send(email)} busy={busy} />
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
