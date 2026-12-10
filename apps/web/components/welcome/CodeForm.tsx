import React, { memo, useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import { normalizeVerificationCode, resendVerificationCode, verifyAccountEmail } from '../../utils/auth';
import { useUser } from '../../utils/UserContext';
import { CarvedLine } from './CarvedText';
import { CodeBoxes } from './CodeBoxes';
import { MistPage, useKeepInView } from './MistPage';
import { GRAPHITE } from './palette';
import { PaperTag } from './PaperTag';
import { PencilNote } from './PencilNote';

const LINK_SIZE = 14;

/** What the code step needs: where the code went, and why the person is here. */
export interface CodeStart {
  email: string;
  /** Today's news line ("We sent a 6-digit verification code to ..."). */
  info?: string | null;
  /** The code itself, only when the laptop server runs with test codes on. */
  devCode?: string | null;
  /** False when the server couldn't email the code. */
  emailSent?: boolean;
}

// Draft wording (10 Dec 2026), waiting for the owner's OK.
export const EMAIL_NOT_SENT = "We couldn't send the email just now. Please tap Resend code in a minute.";

interface CodeFormProps {
  fontsLoaded: boolean;
  stageWidth: number;
  left: number;
  width: number;
  top: number;
  visibleBottom: number;
  /** The email the code went to. */
  email: string;
  /** Why the person is here, in today's words ("We sent a 6-digit verification code to ..."). */
  info?: string | null;
  /** The code itself, only when the laptop server runs with test codes on (never in the real app). */
  devCode?: string | null;
  /** False when the server couldn't email the code (then the news line isn't shown: it would be wrong). */
  emailSent?: boolean;
  /** "Use a different email": back to sign-up. */
  onDifferentEmail: () => void;
}

/**
 * The 6-digit code step in the pencil-and-wood look, on screen B's background with the paper mist
 * (spec 05, section 11.15; build queue item 1, step 4c). It works exactly as today's code step in
 * `AccountScreen.tsx` (removed 10 Dec 2026): the same words, "Verify email", "Resend code" and "Use a different email",
 * and a right code signs the person in and opens the app. New (draft design approved 9 Dec 2026):
 * six boxes, one digit each, filled by typing or by pasting the whole code.
 *
 * Kept safe: the code goes only to Grove's server (`POST /v1/auth/verify-email`), which allows 5 tries
 * per code and 20 minutes; nothing is stored on the phone except the sign-in, in the Keychain.
 */
export const CodeForm = memo(function CodeForm({
  fontsLoaded,
  stageWidth,
  left,
  width,
  top,
  visibleBottom,
  email,
  info: firstInfo,
  devCode: firstDevCode,
  emailSent: firstEmailSent,
  onDifferentEmail,
}: CodeFormProps) {
  const { loginUser, syncAllowed } = useUser();
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState<string | null>(firstDevCode ?? null);
  const firstFailed = firstEmailSent === false && !firstDevCode;
  const [mailFailed, setMailFailed] = useState(firstFailed);
  const [info, setInfo] = useState<string | null>(firstFailed ? null : (firstInfo ?? null));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );

  // Keep the boxes, or a new message, in view above the keyboard.
  const keep = useKeepInView(visibleBottom, top);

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
    <MistPage
      keep={keep}
      fontsLoaded={fontsLoaded}
      stageWidth={stageWidth}
      top={top}
      visibleBottom={visibleBottom}
      heading="Verify your email"
      left={left}
      width={width}
    >
      <Text style={styles.line}>Enter the 6-digit code to finish setting up your account.</Text>
      <Text style={styles.sentTo}>Sent to {email}</Text>

      {info ? (
        <View style={styles.section}>
          <PencilNote kind="info" text={info} width={width} />
        </View>
      ) : null}
      {mailFailed ? (
        <View style={styles.section}>
          <PencilNote text={EMAIL_NOT_SENT} width={width} />
        </View>
      ) : null}
      {devCode ? (
        <View style={styles.section}>
          <PencilNote kind="info" text={`Local test code: ${devCode}`} width={width} />
        </View>
      ) : null}

      <View style={styles.section} onLayout={keep.place('boxes')}>
        <CodeBoxes
          value={code}
          onChange={(v) => {
            setCode(v);
            if (error) setError(null);
          }}
          width={width}
          editable={!busy}
          onFocus={keep.focus('boxes')}
          onSubmit={verify}
        />
      </View>

      {error ? (
        <View style={styles.section} onLayout={keep.place('error')}>
          <PencilNote text={error} width={width} />
        </View>
      ) : null}

      <View style={{ marginTop: 16 }}>
        <PaperTag
          label="Verify email"
          variant="form"
          width={width}
          fontLoaded={fontsLoaded}
          onPress={verify}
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
          <CarvedLine text="Resend code" size={LINK_SIZE} tone="dark" fontLoaded={fontsLoaded} underline />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Use a different email"
          onPress={onDifferentEmail}
          disabled={busy}
          style={styles.link}
        >
          <CarvedLine text="Use a different email" size={LINK_SIZE} tone="dark" fontLoaded={fontsLoaded} underline />
        </Pressable>
      </View>
    </MistPage>
  );
});

const styles = StyleSheet.create({
  line: { marginTop: 6, fontSize: 15, lineHeight: 20, color: GRAPHITE.g700, textAlign: 'center' },
  sentTo: { marginTop: 8, fontSize: 13, lineHeight: 18, color: GRAPHITE.g500, textAlign: 'center' },
  section: { marginTop: 14 },
  links: { marginTop: 10, flexDirection: 'row', justifyContent: 'space-between' },
  link: { minHeight: 44, paddingHorizontal: 4, justifyContent: 'center' },
});
