import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { DatePicker } from '../components/DatePicker';
import { Ayo } from '../components/Guide';
import { Button, Chip } from '../components/Guided';
import { Card, Eyebrow, Note, Page } from '../components/ui';
import { radius, type, useTokens } from '../theme';
import {
  AuthApiError,
  isValidEmail,
  loginAccount,
  normalizeVerificationCode,
  registerAccount,
  resendVerificationCode,
  validatePassword,
  verifyAccountEmail,
} from '../utils/auth';
import { useUser } from '../utils/UserContext';

export type AuthMode = 'register' | 'login' | 'verify';

/**
 * Where the account screen starts when the welcome screens hand over to it (build queue item 1,
 * until the pencil-and-wood sign-up and code step are built): sign-up from "Sign up?", or the
 * code step when a sign-in finds the email isn't verified yet.
 */
export interface AccountStart {
  mode: AuthMode;
  email?: string;
  info?: string | null;
  devCode?: string | null;
}

function isTeenDob(dob: string): boolean {
  const parts = dob.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return false;
  const [y, m, d] = parts;
  const now = new Date();
  let age = now.getFullYear() - y;
  const monthDiff = now.getMonth() + 1 - m;
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < d)) age -= 1;
  return age >= 13 && age < 18;
}

export default function AccountScreen({ navigation, start }: { navigation?: any; start?: AccountStart | null }) {
  const t = useTokens();
  const { answers, accessToken, accountUser, syncAllowed, loginUser, signOutAccount } = useUser();

  const [mode, setMode] = useState<AuthMode>(start?.mode ?? 'register');
  const [email, setEmail] = useState(start?.email ?? '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [nickname, setNickname] = useState('');
  const [dob, setDob] = useState('');
  const [guardianConsent, setGuardianConsent] = useState(false);
  const [guardianName, setGuardianName] = useState('');
  const [guardianEmail, setGuardianEmail] = useState('');
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState<string | null>(start?.devCode ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(start?.info ?? null);

  const currentYear = new Date().getFullYear();
  const isTeen = isTeenDob(dob);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setInfo(null);
  };

  const handleRegister = async () => {
    setError(null);
    setInfo(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    const pwErr = validatePassword(password);
    if (pwErr) {
      setError(pwErr);
      return;
    }
    if (!dob) {
      setError('Please enter your date of birth.');
      return;
    }
    if (isTeen && guardianConsent) {
      if (!guardianName.trim()) {
        setError("Please enter your parent or guardian's full name.");
        return;
      }
      if (!isValidEmail(guardianEmail)) {
        setError('Please enter a valid parent or guardian email address.');
        return;
      }
    }

    const teenConsentPayload = isTeen
      ? guardianConsent
        ? {
            given: true,
            guardian_name: guardianName.trim(),
            guardian_email: guardianEmail.trim().toLowerCase(),
            consent_date: new Date().toISOString().split('T')[0],
            sync_allowed: true,
          }
        : { given: false, sync_allowed: false }
      : undefined;

    setBusy(true);
    try {
      const res = await registerAccount({
        email: cleanEmail,
        password,
        nickname: nickname.trim() || answers?.nickname?.trim() || 'Member',
        date_of_birth: dob,
        teen_consent: teenConsentPayload,
      });
      setEmail(res.user.email);
      setDevCode(res.dev_code ?? null);
      setCode('');
      setMode('verify');
      setInfo(`We sent a 6-digit verification code to ${res.user.email}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create your account.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerify = async () => {
    setError(null);
    setInfo(null);
    const cleanCode = normalizeVerificationCode(code);
    if (cleanCode.length !== 6) {
      setError('Enter the 6-digit code sent to your email.');
      return;
    }
    setBusy(true);
    try {
      const session = await verifyAccountEmail(email, cleanCode);
      await loginUser(session.user.id, session.access_token, session.user.sync_allowed ?? syncAllowed, session.user);
      setPassword('');
      setCode('');
      setDevCode(null);
      if (navigation?.canGoBack?.()) {
        navigation.goBack();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That verification code is invalid or expired.');
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      const res = await resendVerificationCode(email);
      setDevCode(res.dev_code ?? null);
      setInfo(`A fresh 6-digit code was sent to ${email.trim().toLowerCase()}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resend the verification code.');
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = async () => {
    setError(null);
    setInfo(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }
    setBusy(true);
    try {
      const session = await loginAccount(cleanEmail, password);
      await loginUser(session.user.id, session.access_token, session.user.sync_allowed ?? syncAllowed, session.user);
      setPassword('');
      if (navigation?.canGoBack?.()) {
        navigation.goBack();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not sign in.';
      // Only the server's own code says the email isn't verified (it only says so to someone with the
      // right password). Matching the words of the wrong-password message used to send a new code
      // to any email typed with a wrong password (fixed 9 Dec 2026).
      const isUnverified =
        err instanceof AuthApiError && (err.code === 'email_not_verified' || err.code === 'unverified');
      if (isUnverified) {
        setEmail(cleanEmail);
        setMode('verify');
        try {
          const resent = await resendVerificationCode(cleanEmail);
          setDevCode(resent.dev_code ?? null);
          setInfo(`Your email isn't verified yet. We sent a fresh 6-digit code to ${cleanEmail}.`);
        } catch {
          setInfo(`Your email isn't verified yet. Enter the 6-digit code sent to ${cleanEmail}, or tap Resend code.`);
        }
      } else if (err instanceof AuthApiError && err.code === 'invalid_credentials') {
        setError(err.message);
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    try {
      await signOutAccount();
      setMode('login');
      setError(null);
      setInfo('Signed out. Your local plan stays on this device.');
    } finally {
      setBusy(false);
    }
  };

  if (accessToken && accountUser) {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg }}>
        <Page>
          <Card>
            <Eyebrow>Signed-in account</Eyebrow>
            <Text style={[type.heading, { color: t.text }]}>{accountUser.email}</Text>
            <View style={{ gap: 4 }}>
              {accountUser.nickname ? (
                <Text style={[type.bodySmall, { color: t.text2 }]}>Name: {accountUser.nickname}</Text>
              ) : null}
              <Text style={[type.bodySmall, { color: t.text2 }]}>Date of birth: {accountUser.date_of_birth}</Text>
            </View>
          </Card>

          <Note tone="ok" icon="lock" title="Saved to your account:">
            Your answers, plan, settings and progress sync to this account. Sign in on a new phone, or install the app again, and they come back. Only you can open your progress photos.
          </Note>

          <Button
            variant="danger"
            label={busy ? 'Signing out...' : 'Sign out'}
            onPress={handleSignOut}
            disabled={busy}
          />
        </Page>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Page>
        <Card>
          <View style={styles.guideRow}>
            <Ayo mood="idle" size={74} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[type.heading, { color: t.text }]}>
                {mode === 'verify'
                  ? 'Verify your email'
                  : mode === 'login'
                    ? 'Welcome back'
                    : 'Create your account'}
              </Text>
              <Text style={[type.bodySmall, { color: t.text2 }]}>
                {mode === 'verify'
                  ? 'Enter the 6-digit code to finish setting up your account.'
                  : 'Keep your progress photos privately on your account across phones.'}
              </Text>
            </View>
          </View>

          {mode !== 'verify' ? (
            <View style={styles.modeRow}>
              <Chip
                label="Create account"
                selected={mode === 'register'}
                onPress={() => switchMode('register')}
              />
              <Chip
                label="Sign in"
                selected={mode === 'login'}
                onPress={() => switchMode('login')}
              />
            </View>
          ) : null}
        </Card>

        {error ? <Note tone="danger">{error}</Note> : null}
        {error && mode !== 'verify' && isValidEmail(email) ? (
          <Button
            ghost
            label="Enter 6-digit verification code"
            onPress={() => {
              setEmail(email.trim().toLowerCase());
              switchMode('verify');
            }}
            disabled={busy}
          />
        ) : null}
        {info ? <Note tone="info">{info}</Note> : null}
        {devCode ? (
          <Note tone="warn" title="Local test code:">
            {devCode}
          </Note>
        ) : null}

        {mode === 'verify' ? (
          <Card>
            <Text style={[type.subheading, { color: t.text }]}>6-digit code</Text>
            <Text style={[type.note, { color: t.text3 }]}>Sent to {email}</Text>
            <TextInput
              value={code}
              onChangeText={(v) => setCode(normalizeVerificationCode(v))}
              placeholder="000000"
              placeholderTextColor={t.text3}
              keyboardType="number-pad"
              maxLength={6}
              accessibilityLabel="6-digit verification code"
              style={[
                styles.input,
                styles.codeInput,
                { borderColor: t.lineStrong, backgroundColor: t.surface, color: t.text },
              ]}
            />
            <Button
              label={busy ? 'Checking...' : 'Verify email'}
              onPress={handleVerify}
              disabled={busy}
            />
            <Button
              ghost
              label="Resend code"
              onPress={handleResend}
              disabled={busy}
            />
            <Button
              ghost
              label="Use a different email"
              onPress={() => switchMode('register')}
              disabled={busy}
            />
          </Card>
        ) : (
          <Card>
            <View style={{ gap: 6 }}>
              <Text style={[type.label, { color: t.text2 }]}>Email</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                placeholderTextColor={t.text3}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                accessibilityLabel="Email address"
                style={[styles.input, { borderColor: t.lineStrong, backgroundColor: t.surface, color: t.text }]}
              />
            </View>

            <View style={{ gap: 6 }}>
              <Text style={[type.label, { color: t.text2 }]}>Password</Text>
              <View style={[styles.passwordRow, { borderColor: t.lineStrong, backgroundColor: t.surface }]}>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="At least 8 characters"
                  placeholderTextColor={t.text3}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  accessibilityLabel="Password"
                  style={[styles.passwordInput, { color: t.text }]}
                />
                <Pressable
                  onPress={() => setShowPassword((v) => !v)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                  style={styles.toggleBtn}
                >
                  <Text style={[type.note, { color: t.primaryText, fontWeight: '600' }]}>
                    {showPassword ? 'Hide' : 'Show'}
                  </Text>
                </Pressable>
              </View>
            </View>

            {mode === 'register' ? (
              <>
                <View style={{ gap: 6 }}>
                  <Text style={[type.label, { color: t.text2 }]}>Name or nickname</Text>
                  <TextInput
                    value={nickname}
                    onChangeText={setNickname}
                    placeholder="What should Fola call you?"
                    placeholderTextColor={t.text3}
                    maxLength={60}
                    accessibilityLabel="Name or nickname"
                    style={[styles.input, { borderColor: t.lineStrong, backgroundColor: t.surface, color: t.text }]}
                  />
                </View>

                <View style={{ gap: 6 }}>
                  <Text style={[type.label, { color: t.text2 }]}>Date of birth</Text>
                  <DatePicker
                    value={dob}
                    onChange={setDob}
                    minYear={1920}
                    maxYear={currentYear}
                    label="Date of birth"
                  />
                  <Text style={[type.note, { color: t.text3 }]}>
                    Accounts require age 13 or over. Progress photos require age 18 or over.
                  </Text>
                </View>

                {isTeen ? (
                  <View style={{ gap: 10, padding: 12, borderRadius: radius.md, borderWidth: 1, borderColor: t.line, backgroundColor: t.surface }}>
                    <Text style={[type.subheading, { color: t.text }]}>Parent or guardian consent (ages 13–17)</Text>
                    <Text style={[type.note, { color: t.text2 }]}>
                      Under Nigerian data protection law, a parent or guardian must give permission before we sync your workout data to our servers. Without guardian consent, your account stays offline on this device only.
                    </Text>
                    <Chip
                      label={guardianConsent ? '✓ Guardian consents to cloud sync' : 'Tap if parent or guardian consents to sync'}
                      selected={guardianConsent}
                      onPress={() => setGuardianConsent((v) => !v)}
                    />
                    {guardianConsent ? (
                      <>
                        <TextInput
                          value={guardianName}
                          onChangeText={setGuardianName}
                          placeholder="Guardian's full name"
                          placeholderTextColor={t.text3}
                          accessibilityLabel="Guardian full name"
                          style={[styles.input, { borderColor: t.lineStrong, backgroundColor: t.surface, color: t.text }]}
                        />
                        <TextInput
                          value={guardianEmail}
                          onChangeText={setGuardianEmail}
                          placeholder="Guardian's email"
                          placeholderTextColor={t.text3}
                          keyboardType="email-address"
                          autoCapitalize="none"
                          autoCorrect={false}
                          accessibilityLabel="Guardian email"
                          style={[styles.input, { borderColor: t.lineStrong, backgroundColor: t.surface, color: t.text }]}
                        />
                      </>
                    ) : null}
                  </View>
                ) : null}

                <Button
                  label={busy ? 'Creating account...' : 'Create account'}
                  onPress={handleRegister}
                  disabled={busy}
                />
              </>
            ) : (
              <Button
                label={busy ? 'Signing in...' : 'Sign in'}
                onPress={handleLogin}
                disabled={busy}
              />
            )}
          </Card>
        )}
      </Page>
    </View>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  guideRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  modeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: {
    borderWidth: 1.5,
    borderRadius: radius.sm,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 16,
  },
  codeInput: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: 6,
    textAlign: 'center',
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: radius.sm,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 16,
  },
  toggleBtn: {
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
});
