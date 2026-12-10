import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { DatePicker } from '../DatePicker';
import { AuthApiError, registerAccount } from '../../utils/auth';
import { checkSignUp, isTeenDob, teenConsentFor } from '../../utils/signUp';
import { useUser } from '../../utils/UserContext';
import type { AccountStart } from '../../screens/AccountScreen';
import { CarvedLine } from './CarvedText';
import { measureCinzel } from './cinzelMetrics';
import { GRAPHITE } from './palette';
import { PaperMist } from './PaperMist';
import { PaperTag } from './PaperTag';
import { PencilField, type PencilFieldRef } from './PencilField';
import { PencilNote } from './PencilNote';
import { PencilTick } from './PencilTick';

const LABEL_SIZE = 13;
const HEADING_SIZE = 26;
const LINK_SIZE = 15;
// The paper mist starts this far above the heading and is fully there by the heading's middle.
const MIST_ABOVE = 96;
const MIST_FADE = 112;

type Section =
  'email' | 'password' | 'nickname' | 'dob' | 'consent' | 'guardianName' | 'guardianEmail' | 'error' | 'button';

interface SignUpFormProps {
  fontsLoaded: boolean;
  /** The stage's width (the scroll area spans it, so "Sign in?" can sit in the corner). */
  stageWidth: number;
  /** The form's left edge and width on the stage (spec 11.7: 86 % of the screen, at most 360). */
  left: number;
  width: number;
  /** Where the form starts: about 35 % down the screen (spec 11.15). */
  top: number;
  /** The bottom of the part of the stage that can be seen: the stage's bottom, or the top of the keyboard. */
  visibleBottom: number;
  /** "Sign in?" sits this far from the screen's right edge, like "Sign up?" on the sign-in page. */
  linkRight: number;
  /** Back to the sign-in form. */
  onSignIn: () => void;
  /** After sign-up (or "Enter 6-digit verification code"): the 6-digit code step. */
  onNeedsCode?: (start: AccountStart) => void;
}

/**
 * Sign-up in the pencil-and-wood look, on screen B's background (spec 05, section 11.15; build
 * queue item 1, step 4b). It works exactly as today's sign-up in `AccountScreen.tsx`: the same fields,
 * checks, words and order (shared in `utils/signUp.ts`), the guardian consent for ages 13 to 17 (empty
 * and unticked to start), and the 6-digit code step afterwards (today's, until step 4c).
 *
 * Kept safe: the password goes only to Grove's server (`registerAccount`, `POST /v1/auth/register`,
 * where it's kept as a bcrypt hash), is never stored or logged by the app, is cleared from memory once
 * the account is made, and the keyboard is told not to learn or suggest it.
 *
 * It scrolls when it doesn't fit (the background stays still), and keeps the box being typed in above
 * the phone's keyboard.
 */
export const SignUpForm = memo(function SignUpForm({
  fontsLoaded,
  stageWidth,
  left,
  width,
  top,
  visibleBottom,
  linkRight,
  onSignIn,
  onNeedsCode,
}: SignUpFormProps) {
  const { answers } = useUser();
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
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );

  const passwordRef = useRef<PencilFieldRef>(null);
  const nicknameRef = useRef<PencilFieldRef>(null);
  const guardianEmailRef = useRef<PencilFieldRef>(null);
  const currentYear = new Date().getFullYear();
  const isTeen = isTeenDob(dob);

  // Keep the box being typed in, or a new message, in view above the keyboard.
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const scrollY = useRef(0);
  // Where each part sits: y inside its parent (the form, or the consent block for the guardian's boxes).
  const formY = useRef(top);
  const layouts = useRef<Partial<Record<Section, { y: number; h: number; inside?: Section }>>>({});
  const focused = useRef<Section | null>(null);
  const reveal = useCallback(
    (section: Section | null) => {
      const r = section ? layouts.current[section] : undefined;
      if (!r) return;
      const parent = r.inside ? layouts.current[r.inside] : undefined;
      const y = formY.current + (parent?.y ?? 0) + r.y;
      const fitBottom = y + r.h + 16 - visibleBottom;
      if (fitBottom > scrollY.current) scrollRef.current?.scrollTo({ y: fitBottom, animated: true });
      else if (y - 12 < scrollY.current) scrollRef.current?.scrollTo({ y: Math.max(0, y - 12), animated: true });
    },
    [visibleBottom],
  );
  useEffect(() => {
    const t = setTimeout(() => reveal(focused.current), 60);
    return () => clearTimeout(t);
  }, [visibleBottom, reveal]);
  const place = (section: Section, inside?: Section) => (e: LayoutChangeEvent) => {
    layouts.current[section] = {
      y: e.nativeEvent.layout.y,
      h: e.nativeEvent.layout.height,
      inside,
    };
    if (section === 'error') setTimeout(() => reveal('error'), 30);
  };
  const focus = (section: Section) => () => {
    focused.current = section;
    reveal(section);
  };
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollY.current = e.nativeEvent.contentOffset.y;
  };

  const clearError = () => {
    if (error) setError(null);
    if (errorCode) setErrorCode(null);
  };

  const submit = async () => {
    if (busy) return;
    setError(null);
    setErrorCode(null);
    const fields = {
      email,
      password,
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
      const res = await registerAccount({
        email: email.trim().toLowerCase(),
        password,
        nickname: nickname.trim() || answers?.nickname?.trim() || 'Member',
        date_of_birth: dob,
        teen_consent: teenConsentFor(fields),
      });
      setPassword('');
      onNeedsCode?.({
        mode: 'verify',
        email: res.user.email,
        devCode: res.dev_code ?? null,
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
  const headingW = measureCinzel('Create your account', HEADING_SIZE, HEADING_SIZE * 0.04);
  const signInW = measureCinzel('Sign in?', LINK_SIZE, LINK_SIZE * 0.04);

  return (
    <ScrollView
      ref={scrollRef}
      style={[styles.scroll, { width: stageWidth, height: visibleBottom }]}
      contentContainerStyle={{ paddingTop: top, paddingBottom: 18 }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      onScroll={onScroll}
      scrollEventThrottle={16}
    >
      {/* The paper the form sits on: it scrolls with the form, while the scene behind stays still. */}
      <View style={[styles.mist, { top: top - MIST_ABOVE }]} pointerEvents="none">
        <PaperMist fade={MIST_FADE} />
      </View>
      {/* The heading is a little wider than the form at 26 points, so it's centred on the screen. */}
      <View
        style={{ alignItems: 'center' }}
        accessible
        accessibilityRole="header"
        accessibilityLabel="Create your account"
      >
        <View style={{ width: Math.ceil(headingW) }}>
          <CarvedLine text="Create your account" size={HEADING_SIZE} tone="dark" fontLoaded={fontsLoaded} depth={2} />
        </View>
      </View>
      <View style={{ marginLeft: left, width }} onLayout={(e) => (formY.current = e.nativeEvent.layout.y)}>
        <Text style={styles.line}>Keep your progress photos privately on your account across phones.</Text>

        <View style={styles.section} onLayout={place('email')}>
          <CarvedLine text="Email" size={LABEL_SIZE} tone="dark" fontLoaded={fontsLoaded} />
          <PencilField
            label="Email address"
            hint="you@example.com"
            width={width}
            fontLoaded={fontsLoaded}
            value={email}
            onChangeText={(v) => {
              setEmail(v);
              clearError();
            }}
            onFocus={focus('email')}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => passwordRef.current?.focus()}
            editable={!busy}
          />
        </View>

        <View style={styles.section} onLayout={place('password')}>
          <CarvedLine text="Password" size={LABEL_SIZE} tone="dark" fontLoaded={fontsLoaded} />
          <PencilField
            ref={passwordRef}
            label="Password"
            hint="At least 8 characters"
            width={width}
            fontLoaded={fontsLoaded}
            password
            value={password}
            onChangeText={(v) => {
              setPassword(v);
              clearError();
            }}
            onFocus={focus('password')}
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => nicknameRef.current?.focus()}
            editable={!busy}
          />
          {/* The owner's rule (10 Dec 2026); draft wording. */}
          <Text style={styles.note}>Use 8 or more characters, with a letter, a number and a symbol (like - . |).</Text>
        </View>

        <View style={styles.section} onLayout={place('nickname')}>
          <CarvedLine text="Name or nickname" size={LABEL_SIZE} tone="dark" fontLoaded={fontsLoaded} />
          <PencilField
            ref={nicknameRef}
            label="Name or nickname"
            hint="What should Fola call you?"
            width={width}
            fontLoaded={fontsLoaded}
            value={nickname}
            onChangeText={(v) => {
              setNickname(v);
              clearError();
            }}
            onFocus={focus('nickname')}
            maxLength={60}
            autoComplete="nickname"
            textContentType="nickname"
            returnKeyType="done"
            editable={!busy}
          />
        </View>

        <View
          style={styles.section}
          onLayout={place('dob')}
          onTouchStart={() => {
            focused.current = 'dob';
          }}
        >
          <CarvedLine text="Date of birth" size={LABEL_SIZE} tone="dark" fontLoaded={fontsLoaded} />
          <DatePicker
            value={dob}
            onChange={(v) => {
              setDob(v);
              clearError();
            }}
            minYear={1920}
            maxYear={currentYear}
            label="Date of birth"
            look="pencil"
            fontLoaded={fontsLoaded}
          />
          <Text style={styles.note}>Accounts require age 13 or over. Progress photos require age 18 or over.</Text>
        </View>

        {isTeen ? (
          <View style={styles.section} onLayout={place('consent')}>
            <CarvedLine
              text="Parent or guardian consent (ages 13–17)"
              size={LABEL_SIZE}
              tone="dark"
              fontLoaded={fontsLoaded}
            />
            <Text style={styles.note}>
              Under Nigerian data protection law, a parent or guardian must give permission before we sync your workout
              data to our servers. Without guardian consent, your account stays offline on this device only.
            </Text>
            <PencilTick
              label={
                guardianConsent ? '✓ Guardian consents to cloud sync' : 'Tap if parent or guardian consents to sync'
              }
              accessibilityLabel="Parent or guardian consents to cloud sync"
              checked={guardianConsent}
              onToggle={() => {
                setGuardianConsent((v) => !v);
                clearError();
              }}
              disabled={busy}
            />
            {guardianConsent ? (
              <>
                <View onLayout={place('guardianName', 'consent')}>
                  <PencilField
                    label="Guardian full name"
                    hint="Guardian's full name"
                    width={width}
                    fontLoaded={fontsLoaded}
                    value={guardianName}
                    onChangeText={(v) => {
                      setGuardianName(v);
                      clearError();
                    }}
                    onFocus={focus('guardianName')}
                    autoComplete="off"
                    returnKeyType="next"
                    submitBehavior="submit"
                    onSubmitEditing={() => guardianEmailRef.current?.focus()}
                    editable={!busy}
                  />
                </View>
                <View onLayout={place('guardianEmail', 'consent')}>
                  <PencilField
                    ref={guardianEmailRef}
                    label="Guardian email"
                    hint="Guardian's email"
                    width={width}
                    fontLoaded={fontsLoaded}
                    value={guardianEmail}
                    onChangeText={(v) => {
                      setGuardianEmail(v);
                      clearError();
                    }}
                    onFocus={focus('guardianEmail')}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="off"
                    returnKeyType="done"
                    editable={!busy}
                  />
                </View>
              </>
            ) : null}
          </View>
        ) : null}

        {error ? (
          <View style={styles.section} onLayout={place('error')}>
            <PencilNote text={error} width={width} />
            {/* Today's way to the code step (AccountScreen.tsx), shown only when it can help: the email
                already has an account, perhaps one made earlier and not verified yet. */}
            {errorCode === 'email_taken' ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Enter 6-digit verification code"
                onPress={() => onNeedsCode?.({ mode: 'verify', email: cleanEmail })}
                disabled={busy}
                style={styles.smallLink}
              >
                <CarvedLine
                  text="Enter 6-digit verification code"
                  size={LABEL_SIZE}
                  tone="dark"
                  fontLoaded={fontsLoaded}
                  underline
                />
              </Pressable>
            ) : null}
          </View>
        ) : null}

        <View style={{ marginTop: 16 }} onLayout={place('button')}>
          <PaperTag
            label="Create account"
            variant="form"
            width={width}
            fontLoaded={fontsLoaded}
            onPress={submit}
            busy={busy}
          />
        </View>
      </View>

      {/* "Sign in?" in the bottom right corner, the last thing on the page (mirrors "Sign up?"). */}
      <View
        style={{
          alignItems: 'flex-end',
          marginTop: 14,
          paddingRight: Math.max(0, linkRight - 10),
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Sign in?"
          onPress={onSignIn}
          disabled={busy}
          style={[styles.link, { width: Math.ceil(signInW) + 20 }]}
        >
          <CarvedLine text="Sign in?" size={LINK_SIZE} tone="dark" fontLoaded={fontsLoaded} underline />
        </Pressable>
      </View>
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  scroll: { position: 'absolute', left: 0, top: 0 },
  mist: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  // Spec 11.15: plain Graphite 700, 15 points (a sentence reads better plain than carved).
  line: {
    marginTop: 6,
    fontSize: 15,
    lineHeight: 20,
    color: GRAPHITE.g700,
    textAlign: 'center',
  },
  section: { marginTop: 14, gap: 6 },
  // Spec 11.15: plain Graphite 500, 13 points.
  note: { fontSize: 13, lineHeight: 18, color: GRAPHITE.g500 },
  smallLink: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
  },
  link: { height: 44, paddingHorizontal: 10, justifyContent: 'center' },
});
