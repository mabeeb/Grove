import React, { memo, useEffect, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { DetailsFields } from './DetailsFields';
import {
  AuthApiError,
  isValidEmail,
  completeBackupRecovery,
  loginAccount,
  normalizeVerificationCode,
  registerAccount,
  requestBackupRecovery,
  requestPasswordReset,
  resendVerificationCode,
  resetPassword,
  sendRecoveryRequest,
  validatePassword,
  completeGoogleSignUp,
  verifyAccountEmail,
} from '../../utils/auth';
import { googleSignInAvailable, startGoogleSignIn } from '../../utils/googleSignIn';
import { checkSignUp, isTeenDob, teenConsentFor } from '../../utils/signUp';
import { useAppConfig } from '../../utils/appConfig';
import { useUser } from '../../utils/UserContext';
import { Card, CodeInput, Note, PasswordRule, TextLink, Tick } from './Bits';
import { Field, type FieldRef } from './Field';
import { GLOW_LEFT_TOP, GLOW_RIGHT_TOP } from './glows';
import { Glow, type GlowSpot } from './Glow';
import { LiquidButton } from './LiquidButton';
import { AUTH, AUTH_FONT } from './look';

/** What the code step needs: where the code went, and why the person is here. */
export interface CodeStart {
  email: string;
  /** The news line ("We sent a 6-digit verification code to ..."). */
  info?: string | null;
  /** The code itself, only when the laptop server runs with test codes on. */
  devCode?: string | null;
  /** False when the server couldn't email the code. */
  emailSent?: boolean;
}

/** Where step 2 of "Forgot password?" starts. */
export interface ResetStart {
  email: string;
  devCode?: string | null;
  /** Set when the code went to the backup email: what the server said about it. */
  backupInfo?: string;
}

// Draft wording (10 Dec 2026), waiting for the owner's OK.
export const EMAIL_NOT_SENT = "We couldn't send the email just now. Please tap Resend code in a minute.";
// The app's own words for an ended sign-in (utils/auth.ts, fetchCurrentAccount).
const SESSION_ENDED = 'Your session has expired. Please sign in again.';
// The owner's rule (10 Dec 2026); draft wording.
const RULE_NOTE = 'Use 8 or more characters, with a letter, a number and a symbol (like - . |).';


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

const BackArrow = (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={AUTH.ink} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M15 5l-7 7 7 7" />
  </Svg>
);

/**
 * One signed-out page: the glows behind, a round glass back button, a big title, an optional line
 * under it, the white card, and the last line (for example "Sign up?"). It scrolls when it doesn't
 * fit and keeps the box being typed in above the keyboard.
 */
export function AuthPage({
  title,
  line,
  onBack,
  glow = GLOW_LEFT_TOP,
  children,
  footer,
}: {
  title: string;
  line?: string;
  onBack?: () => void;
  glow?: GlowSpot[];
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.page}>
      <Glow spots={glow} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}
        >
          <View style={styles.column}>
            {onBack ? (
              <LiquidButton label="Back" variant="glass" round height={46} icon={BackArrow} onPress={onBack} style={{ marginBottom: 22 }} />
            ) : (
              <View style={{ height: 24 }} />
            )}
            <Text style={styles.title} accessibilityRole="header">
              {title}
            </Text>
            {line ? <Text style={styles.line}>{line}</Text> : null}
            <Card style={{ marginTop: 18 }}>{children}</Card>
            {footer ? <View style={styles.footer}>{footer}</View> : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

/**
 * Sign in. A wrong email and a wrong password get the same message, so nobody can find out who has an
 * account. The password goes only to Grove's server, is never stored or logged by the app, and is
 * cleared from memory once used.
 */
export const SignInForm = memo(function SignInForm({
  onBack,
  onSignUp,
  onForgot,
  onNeedsCode,
  emailRef,
  ended = false,
}: {
  onBack: () => void;
  onSignUp: () => void;
  onForgot: () => void;
  onNeedsCode: (start: CodeStart) => void;
  /** Kept up to date with the email box, for "Forgot password?". */
  emailRef: React.MutableRefObject<string>;
  /** The server ended the sign-in: say why this page is showing, until the next try. */
  ended?: boolean;
}) {
  const { loginUser, syncAllowed } = useUser();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showEnded, setShowEnded] = useState(ended);
  const passwordRef = useRef<FieldRef>(null);
  const alive = useAlive();
  // This page stays open under the next one: what was typed doesn't.
  const leave = (go: () => void) => () => { setPassword(''); setError(null); go(); };

  const submit = async () => {
    if (busy) return;
    setError(null);
    setShowEnded(false);
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }
    Keyboard.dismiss();
    setBusy(true);
    try {
      const session = await loginAccount(cleanEmail, password);
      setPassword('');
      // Signed in: the app opens (the questionnaire first if it isn't done yet).
      await loginUser(session.user.id, session.access_token, session.user.sync_allowed ?? syncAllowed, session.user, session.refresh_token);
    } catch (err) {
      if (err instanceof AuthApiError && err.code === 'email_not_verified') {
        setPassword('');
        let start: CodeStart;
        try {
          const resent = await resendVerificationCode(cleanEmail);
          start = {
            email: cleanEmail,
            devCode: resent.dev_code ?? null,
            emailSent: resent.email_sent,
            info: `Your email isn't verified yet. We sent a fresh 6-digit code to ${cleanEmail}.`,
          };
        } catch {
          start = {
            email: cleanEmail,
            info: `Your email isn't verified yet. Enter the 6-digit code sent to ${cleanEmail}, or tap Resend code.`,
          };
        }
        onNeedsCode(start);
        return;
      }
      if (!alive.current) return;
      if (err instanceof AuthApiError) setPassword(''); // the server said no: start fresh. Kept when the internet failed.
      setError(err instanceof Error ? err.message : 'Could not sign in.');
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  return (
    <AuthPage
      title="Sign in"
      onBack={onBack}
      footer={<TextLink label="Sign up?" onPress={leave(onSignUp)} disabled={busy} align="center" />}
    >
      {showEnded ? <View style={{ marginBottom: 16 }}><Note kind="info" text={SESSION_ENDED} /></View> : null}
      <Field
        label="Email address"
        hint="you@example.com"
        value={email}
        onChangeText={(v) => {
          setEmail(v);
          emailRef.current = v;
          if (error) setError(null);
        }}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordRef.current?.focus()}
        editable={!busy}
      />
      <View style={{ height: 16 }} />
      <Field
        ref={passwordRef}
        label="Password"
        password
        value={password}
        onChangeText={(v) => {
          setPassword(v);
          if (error) setError(null);
        }}
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={submit}
        editable={!busy}
      />
      <TextLink label="Forgot password?" onPress={leave(onForgot)} disabled={busy} align="flex-end" />
      {error ? (
        <View style={{ marginBottom: 12 }}>
          <Note text={error} />
        </View>
      ) : null}
      <LiquidButton label="Sign in" onPress={submit} busy={busy} />
      {googleSignInAvailable ? (
        <>
          <View style={styles.or}>
            <View style={styles.orLine} />
            <Text style={styles.orText}>or</Text>
            <View style={styles.orLine} />
          </View>
          <LiquidButton label="Sign in with Google" variant="glass" onPress={startGoogleSignIn} disabled={busy} />
        </>
      ) : null}
    </AuthPage>
  );
});

/**
 * Sign-up: the same fields, checks, words and order as before (shared in `utils/signUp.ts`), the
 * guardian consent for ages 13 to 17, then the 6-digit code step. The password goes only to Grove's
 * server, is never stored or logged by the app, and is cleared from memory once the account is made.
 */
export const SignUpForm = memo(function SignUpForm({
  onBack,
  onSignIn,
  onNeedsCode,
}: {
  onBack: () => void;
  onSignIn: () => void;
  onNeedsCode: (start: CodeStart) => void;
}) {
  const { answers } = useUser();
  const { signups } = useAppConfig();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [dob, setDob] = useState('');
  const [guardianConsent, setGuardianConsent] = useState(false);
  const [guardianName, setGuardianName] = useState('');
  const [guardianEmail, setGuardianEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const alive = useAlive();
  const passwordRef = useRef<FieldRef>(null);
  const nicknameRef = useRef<FieldRef>(null);

  const clearError = () => {
    if (error) setError(null);
    if (errorCode) setErrorCode(null);
  };

  const submit = async () => {
    if (busy) return;
    setError(null);
    setErrorCode(null);
    const fields = { email, password, dob, guardianConsent, guardianName, guardianEmail };
    const problem = checkSignUp(fields);
    if (problem) {
      setError(problem);
      return;
    }
    Keyboard.dismiss();
    setBusy(true);
    try {
      const res = await registerAccount({
        email: email.trim().toLowerCase(),
        password,
        nickname: nickname.trim() || answers?.nickname?.trim() || 'Member',
        date_of_birth: dob,
        teen_consent: teenConsentFor(fields),
      });
      setPassword('');
      onNeedsCode({
        email: res.user.email,
        devCode: res.dev_code ?? null,
        emailSent: res.email_sent,
        info: `We sent a 6-digit verification code to ${res.user.email}.`,
      });
    } catch (err) {
      if (alive.current) {
        setError(err instanceof Error ? err.message : 'Could not create your account.');
        setErrorCode(err instanceof AuthApiError ? err.code : null);
      }
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  const cleanEmail = email.trim().toLowerCase();

  // Nobody fills in a long form only to be refused. Draft wording (18 Dec 2026).
  if (!signups) {
    return (
      <AuthPage
        title="Create your account"
        line="New sign-ups are closed for now. Please try again later."
        onBack={onBack}
        glow={GLOW_RIGHT_TOP}
        footer={<TextLink label="Sign in?" onPress={() => { setPassword(''); onSignIn(); }} align="center" />}
      >
        <Note kind="info" text="Already have an account? You can still sign in." />
      </AuthPage>
    );
  }

  return (
    <AuthPage
      title="Create your account"
      line="Keep your progress photos privately on your account across phones."
      onBack={onBack}
      glow={GLOW_RIGHT_TOP}
      footer={<TextLink label="Sign in?" onPress={() => { setPassword(''); onSignIn(); }} disabled={busy} align="center" />}
    >
      <Field
        label="Email address"
        hint="you@example.com"
        value={email}
        onChangeText={(v) => {
          setEmail(v);
          clearError();
        }}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordRef.current?.focus()}
        editable={!busy}
      />
      <View style={styles.gap} />
      <Field
        ref={passwordRef}
        label="Password"
        hint="At least 8 characters"
        password
        value={password}
        onChangeText={(v) => {
          setPassword(v);
          clearError();
        }}
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => nicknameRef.current?.focus()}
        editable={!busy}
      />
      <View style={{ marginTop: 10 }}>
        <PasswordRule value={password} />
      </View>
      <Text style={styles.note}>{RULE_NOTE}</Text>
      <View style={styles.gap} />
      <DetailsFields
        nickname={nickname}
        onChangeNickname={(v) => {
          setNickname(v);
          clearError();
        }}
        nicknameRef={nicknameRef}
        dob={dob}
        onChangeDob={(v) => {
          setDob(v);
          clearError();
        }}
        guardianConsent={guardianConsent}
        onToggleGuardianConsent={() => {
          setGuardianConsent((v) => !v);
          clearError();
        }}
        guardianName={guardianName}
        onChangeGuardianName={(v) => {
          setGuardianName(v);
          clearError();
        }}
        guardianEmail={guardianEmail}
        onChangeGuardianEmail={(v) => {
          setGuardianEmail(v);
          clearError();
        }}
        busy={busy}
      />

      {error ? (
        <View style={{ marginTop: 16 }}>
          <Note text={error} />
          {/* Shown only when it can help: the email already has an account, perhaps not verified yet. */}
          {errorCode === 'email_taken' ? (
            <TextLink label="Enter 6-digit verification code" onPress={() => onNeedsCode({ email: cleanEmail })} disabled={busy} />
          ) : null}
        </View>
      ) : null}
      <View style={{ height: 18 }} />
      <LiquidButton label="Create account" onPress={submit} busy={busy} />
    </AuthPage>
  );
});

/**
 * The 6-digit code step: "Verify email", "Resend code" and "Use a different email". A right code
 * signs the person in. The server allows 5 tries per code and 20 minutes.
 */
export const CodeForm = memo(function CodeForm({
  email,
  info: firstInfo,
  devCode: firstDevCode,
  emailSent: firstEmailSent,
  onBack,
  onDifferentEmail,
}: CodeStart & { onBack: () => void; onDifferentEmail: () => void }) {
  const { loginUser, syncAllowed } = useUser();
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState<string | null>(firstDevCode ?? null);
  const firstFailed = firstEmailSent === false && !firstDevCode;
  const [mailFailed, setMailFailed] = useState(firstFailed);
  const [info, setInfo] = useState<string | null>(firstFailed ? null : (firstInfo ?? null));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const alive = useAlive();

  const verify = async () => {
    if (busy) return;
    setError(null);
    setInfo(null);
    const cleanCode = normalizeVerificationCode(code);
    if (cleanCode.length !== 6) {
      setError('Enter the 6-digit code sent to your email.');
      return;
    }
    Keyboard.dismiss();
    setBusy(true);
    try {
      const session = await verifyAccountEmail(email, cleanCode);
      await loginUser(session.user.id, session.access_token, session.user.sync_allowed ?? syncAllowed, session.user, session.refresh_token);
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
    setMailFailed(false);
    setBusy(true);
    try {
      const res = await resendVerificationCode(email);
      setDevCode(res.dev_code ?? null);
      setCode('');
      const failed = res.email_sent === false && !res.dev_code;
      setMailFailed(failed);
      if (!failed) setInfo(`A fresh 6-digit code was sent to ${email.trim().toLowerCase()}.`);
    } catch (err) {
      if (alive.current) setError(err instanceof Error ? err.message : 'Could not resend the verification code.');
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  return (
    <AuthPage title="Verify your email" line="Enter the 6-digit code to finish setting up your account." onBack={onBack}>
      <Text style={styles.sentTo}>Sent to {email}</Text>
      {info ? <View style={styles.noteGap}><Note kind="info" text={info} /></View> : null}
      {mailFailed ? <View style={styles.noteGap}><Note text={EMAIL_NOT_SENT} /></View> : null}
      {devCode ? <View style={styles.noteGap}><Note kind="info" text={`Local test code: ${devCode}`} /></View> : null}
      <View style={{ marginTop: 14 }}>
        <CodeInput
          value={code}
          onChange={(v) => {
            setCode(v);
            if (error) setError(null);
          }}
          editable={!busy}
          onSubmit={verify}
        />
      </View>
      {error ? <View style={styles.noteGap}><Note text={error} /></View> : null}
      <View style={{ height: 18 }} />
      <LiquidButton label="Verify email" onPress={verify} busy={busy} />
      <View style={styles.links}>
        <TextLink label="Resend code" onPress={resend} disabled={busy} />
        <TextLink label="Use a different email" onPress={onDifferentEmail} disabled={busy} />
      </View>
    </AuthPage>
  );
});

/**
 * "Forgot password?", step 1: the email, then "Send code". It always goes on to step 2, whatever the
 * server finds, so nobody can tell whether an email has an account.
 */
export const ResetRequestForm = memo(function ResetRequestForm({
  initialEmail,
  onBack,
  onSent,
  onNoEmail,
}: {
  initialEmail: string;
  onBack: () => void;
  onSent: (start: ResetStart) => void;
  /** "Can't get into your email?", with the email typed so far. */
  onNoEmail: (email: string) => void;
}) {
  const [email, setEmail] = useState(initialEmail);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const alive = useAlive();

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
    <AuthPage title="Reset your password" line="We'll email you a 6-digit code." onBack={onBack}>
      <Field
        label="Email address"
        hint="you@example.com"
        value={email}
        onChangeText={(v) => {
          setEmail(v);
          if (error) setError(null);
        }}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="send"
        onSubmitEditing={send}
        editable={!busy}
      />
      {error ? <View style={styles.noteGap}><Note text={error} /></View> : null}
      <View style={{ height: 18 }} />
      <LiquidButton label="Send code" onPress={send} busy={busy} />
      <View style={styles.links}>
        <TextLink label="Can't get into your email?" onPress={() => onNoEmail(email.trim())} disabled={busy} />
      </View>
    </AuthPage>
  );
});

/**
 * "Forgot password?", step 2: the code, a new password (the owner's rule), "Save new password" and
 * "Resend code". Saving signs the account out on every other phone and browser and signs in here.
 * With `backupInfo` the code went to the backup email instead (from "Can't get into your email?").
 */
export const ResetCodeForm = memo(function ResetCodeForm({
  email,
  devCode: firstDevCode,
  backupInfo,
  onBack,
}: ResetStart & { onBack: () => void }) {
  const { loginUser, syncAllowed } = useUser();
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [devCode, setDevCode] = useState<string | null>(firstDevCode ?? null);
  const viaBackup = backupInfo !== undefined;
  const [info, setInfo] = useState<string | null>(backupInfo ?? null);
  // On by default: this person can't open the account's own email any more.
  const [switchEmail, setSwitchEmail] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const alive = useAlive();
  const passwordRef = useRef<FieldRef>(null);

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
      const session = viaBackup
        ? await completeBackupRecovery({ accountEmail: email, code, newPassword: password, switchToBackupEmail: switchEmail })
        : await resetPassword(email, code, password);
      setPassword('');
      await loginUser(session.user.id, session.access_token, session.user.sync_allowed ?? syncAllowed, session.user, session.refresh_token);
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
      if (viaBackup) {
        const res = await requestBackupRecovery(email);
        setDevCode(res.dev_code ?? null);
        setInfo(res.message);
      } else {
        const res = await requestPasswordReset(email);
        setDevCode(res.dev_code ?? null);
        setInfo(`A fresh 6-digit code was sent to ${email}.`);
      }
      setCode('');
    } catch (err) {
      if (alive.current) setError(err instanceof Error ? err.message : 'Could not send a reset code.');
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  return (
    <AuthPage title="Reset your password" onBack={onBack}>
      {viaBackup ? null : <Text style={styles.sentTo}>Sent to {email}</Text>}
      {info ? <View style={styles.noteGap}><Note kind="info" text={info} /></View> : null}
      {devCode ? <View style={styles.noteGap}><Note kind="info" text={`Local test code: ${devCode}`} /></View> : null}
      <View style={{ marginTop: 14 }}>
        <CodeInput
          value={code}
          onChange={(v) => {
            setCode(v);
            if (error) setError(null);
            if (v.length === 6) passwordRef.current?.focus();
          }}
          editable={!busy}
        />
      </View>
      <View style={styles.gap} />
      <Field
        ref={passwordRef}
        label="New password"
        password
        value={password}
        onChangeText={(v) => {
          setPassword(v);
          if (error) setError(null);
        }}
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={save}
        editable={!busy}
      />
      <View style={{ marginTop: 10 }}>
        <PasswordRule value={password} />
      </View>
      <Text style={styles.note}>{RULE_NOTE}</Text>
      {viaBackup ? (
        <View style={styles.noteGap}>
          <Tick label={SWITCH_EMAIL} checked={switchEmail} onToggle={() => setSwitchEmail((v) => !v)} disabled={busy} />
        </View>
      ) : null}
      {error ? <View style={styles.noteGap}><Note text={error} /></View> : null}
      <View style={{ height: 18 }} />
      <LiquidButton label="Save new password" onPress={save} busy={busy} />
      <View style={styles.links}>
        <TextLink label="Resend code" onPress={resend} disabled={busy} />
      </View>
    </AuthPage>
  );
});

// Draft wording (18 Dec 2026), waiting for the owner's OK.
const SWITCH_EMAIL = 'Sign in with my backup email from now on';

/**
 * "Can't get into your email?" (the words are RecoverAccount.dc.html's). Either a code to the backup
 * email, or, without one, a request that a person on the team checks. Neither answer shows whether
 * the email has an account.
 */
export const RecoverForm = memo(function RecoverForm({
  initialEmail,
  onBack,
  onSent,
}: {
  initialEmail: string;
  onBack: () => void;
  onSent: (start: ResetStart) => void;
}) {
  const [email, setEmail] = useState(initialEmail);
  const [newEmail, setNewEmail] = useState('');
  const [nickname, setNickname] = useState('');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState<'code' | 'request' | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [received, setReceived] = useState<string | null>(null);
  const newEmailRef = useRef<FieldRef>(null);
  const nicknameRef = useRef<FieldRef>(null);
  const detailsRef = useRef<FieldRef>(null);
  const alive = useAlive();

  const clearErrors = () => {
    setCodeError(null);
    setRequestError(null);
  };

  const sendCode = async () => {
    if (busy) return;
    clearErrors();
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      setCodeError('Please enter a valid email address.');
      return;
    }
    Keyboard.dismiss();
    setBusy('code');
    try {
      const res = await requestBackupRecovery(cleanEmail);
      onSent({ email: cleanEmail, devCode: res.dev_code ?? null, backupInfo: res.message });
    } catch (err) {
      if (alive.current) setCodeError(err instanceof Error ? err.message : 'Could not send a reset code.');
    } finally {
      if (alive.current) setBusy(null);
    }
  };

  const sendRequest = async () => {
    if (busy) return;
    clearErrors();
    if (!isValidEmail(email) || !isValidEmail(newEmail)) {
      setRequestError('Please enter a valid email address.');
      return;
    }
    Keyboard.dismiss();
    setBusy('request');
    try {
      const message = await sendRecoveryRequest({ oldEmail: email, newEmail, nickname, details });
      if (alive.current) setReceived(message);
    } catch (err) {
      if (alive.current) setRequestError(err instanceof Error ? err.message : 'Could not send your request. Please try again.');
    } finally {
      if (alive.current) setBusy(null);
    }
  };

  if (received) {
    return (
      <AuthPage title="Can't get into your email?" onBack={onBack}>
        <Note kind="info" text={received} />
      </AuthPage>
    );
  }

  const emailProps = {
    hint: 'you@example.com',
    keyboardType: 'email-address',
    autoCapitalize: 'none',
    autoComplete: 'email',
    textContentType: 'emailAddress',
    editable: !busy,
  } as const;

  return (
    <AuthPage
      title="Can't get into your email?"
      line="If you added a backup email, we'll send the code there."
      onBack={onBack}
      glow={GLOW_RIGHT_TOP}
    >
      <Field
        {...emailProps}
        label="The email on your account"
        value={email}
        onChangeText={(v) => {
          setEmail(v);
          clearErrors();
        }}
        returnKeyType="send"
        onSubmitEditing={sendCode}
      />
      {codeError ? <View style={styles.noteGap}><Note text={codeError} /></View> : null}
      <View style={{ height: 18 }} />
      <LiquidButton label="Send a code to my backup email" onPress={sendCode} busy={busy === 'code'} disabled={busy === 'request'} />

      <View style={styles.section}>
        <Text style={styles.sectionTitle} accessibilityRole="header">No backup email?</Text>
        <Text style={styles.sentTo}>Tell us about your account. A person on our team checks it, usually within 2 working days.</Text>
      </View>
      <Field
        {...emailProps}
        ref={newEmailRef}
        label="A new email we can reach you at"
        value={newEmail}
        onChangeText={(v) => {
          setNewEmail(v);
          clearErrors();
        }}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => nicknameRef.current?.focus()}
      />
      <View style={styles.gap} />
      <Field
        ref={nicknameRef}
        label="Your nickname"
        value={nickname}
        onChangeText={(v) => {
          setNickname(v);
          clearErrors();
        }}
        maxLength={60}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => detailsRef.current?.focus()}
        editable={!busy}
      />
      <View style={styles.gap} />
      <Field
        ref={detailsRef}
        label="When you joined, and your last workout"
        value={details}
        onChangeText={(v) => {
          setDetails(v);
          clearErrors();
        }}
        maxLength={500}
        returnKeyType="send"
        onSubmitEditing={sendRequest}
        editable={!busy}
      />
      <Text style={styles.note}>We'll also email your old address, so you'd know if it wasn't you.</Text>
      {requestError ? <View style={styles.noteGap}><Note text={requestError} /></View> : null}
      <View style={{ height: 18 }} />
      <LiquidButton label="Send request" variant="glass" onPress={sendRequest} busy={busy === 'request'} disabled={busy === 'code'} />
    </AuthPage>
  );
});

export interface GoogleDetailsStart {
  email: string;
  suggestedNickname?: string;
  suggestedDob?: string | null;
  signupToken: string;
}

/**
 * First-time Google sign-up confirmation ("A few details first").
 */
export const GoogleDetailsForm = memo(function GoogleDetailsForm({
  email,
  suggestedNickname = '',
  suggestedDob = null,
  signupToken,
  onBack,
}: GoogleDetailsStart & { onBack: () => void }) {
  const { answers, loginUser, syncAllowed } = useUser();
  const [nickname, setNickname] = useState(suggestedNickname);
  const [dob, setDob] = useState(suggestedDob || '');
  const [guardianConsent, setGuardianConsent] = useState(false);
  const [guardianName, setGuardianName] = useState('');
  const [guardianEmail, setGuardianEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const alive = useAlive();

  const clearError = () => {
    if (error) setError(null);
  };

  const submit = async () => {
    if (busy) return;
    setError(null);
    const fields = {
      email,
      password: 'Valid1!Password',
      dob,
      guardianConsent,
      guardianName,
      guardianEmail,
    };
    const problem = checkSignUp(fields);
    if (problem) {
      setError(problem);
      return;
    }
    Keyboard.dismiss();
    setBusy(true);
    try {
      const session = await completeGoogleSignUp({
        signup_token: signupToken,
        nickname: nickname.trim() || answers?.nickname?.trim() || 'Member',
        date_of_birth: dob,
        teen_consent: teenConsentFor(fields),
      });
      await loginUser(session.user.id, session.access_token, session.user.sync_allowed ?? syncAllowed, session.user, session.refresh_token);
    } catch (err) {
      if (alive.current) {
        setError(err instanceof Error ? err.message : 'Could not finish creating your account.');
      }
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  return (
    <AuthPage
      title="A few details first"
      line="Confirm your details before we build your plan."
      onBack={onBack}
      glow={GLOW_RIGHT_TOP}
    >
      <Note kind="info" text={`Signing up with ${email}. Check or edit your name and date of birth below.`} />
      <View style={styles.gap} />
      <DetailsFields
        nickname={nickname}
        onChangeNickname={(v) => {
          setNickname(v);
          clearError();
        }}
        dob={dob}
        onChangeDob={(v) => {
          setDob(v);
          clearError();
        }}
        guardianConsent={guardianConsent}
        onToggleGuardianConsent={() => {
          setGuardianConsent((v) => !v);
          clearError();
        }}
        guardianName={guardianName}
        onChangeGuardianName={(v) => {
          setGuardianName(v);
          clearError();
        }}
        guardianEmail={guardianEmail}
        onChangeGuardianEmail={(v) => {
          setGuardianEmail(v);
          clearError();
        }}
        busy={busy}
      />
      {error ? (
        <View style={{ marginTop: 16 }}>
          <Note text={error} />
        </View>
      ) : null}
      <View style={{ height: 18 }} />
      <LiquidButton label="Continue" onPress={submit} busy={busy} />
    </AuthPage>
  );
});

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: AUTH.bg },
  scroll: { flexGrow: 1, paddingHorizontal: 18 },
  column: { width: '100%', maxWidth: 440, alignSelf: 'center', flexGrow: 1 },
  title: { fontFamily: AUTH_FONT.display, fontSize: 42, lineHeight: 46, fontWeight: '700', letterSpacing: -1.4, color: AUTH.ink },
  line: { marginTop: 8, fontFamily: AUTH_FONT.sans, fontSize: 15, lineHeight: 21, color: AUTH.ink2 },
  footer: { marginTop: 'auto', paddingTop: 18, alignItems: 'center' },
  gap: { height: 16 },
  label: { fontFamily: AUTH_FONT.sans, fontSize: 13, fontWeight: '600', color: AUTH.ink2 },
  note: { marginTop: 8, fontFamily: AUTH_FONT.sans, fontSize: 13, lineHeight: 18, color: AUTH.ink2 },
  noteGap: { marginTop: 12 },
  sentTo: { fontFamily: AUTH_FONT.sans, fontSize: 14, lineHeight: 20, color: AUTH.ink2 },
  links: { marginTop: 8, flexDirection: 'row', justifyContent: 'space-between' },
  section: { marginTop: 24, paddingTop: 20, marginBottom: 16, gap: 6, borderTopWidth: 1, borderTopColor: AUTH.line },
  sectionTitle: { fontFamily: AUTH_FONT.display, fontSize: 20, lineHeight: 24, fontWeight: '700', color: AUTH.ink },
  or: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 16 },
  orLine: { flex: 1, height: 1, backgroundColor: AUTH.line },
  orText: { fontFamily: AUTH_FONT.sans, fontSize: 13, color: AUTH.ink2 },
});
