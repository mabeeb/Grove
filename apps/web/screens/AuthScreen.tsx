import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReduceMotion } from '../theme';
import {
  CodeForm,
  GoogleDetailsForm,
  RecoverForm,
  ResetCodeForm,
  ResetRequestForm,
  SignInForm,
  SignUpForm,
  type CodeStart,
  type GoogleDetailsStart,
  type ResetStart,
} from '../components/auth/AuthForms';
import { AppealForm } from '../components/auth/AppealForm';
import { Note } from '../components/auth/Bits';
import { onClosedAccount, type ClosedAccount } from '../utils/appeal';
import { signInWithGoogle } from '../utils/auth';
import { readGoogleReturn } from '../utils/googleSignIn';
import { useUser } from '../utils/UserContext';
import { Card } from '../components/auth/Bits';
import { Glow } from '../components/auth/Glow';
import { LiquidButton } from '../components/auth/LiquidButton';
import { AUTH, AUTH_FONT, NATIVE } from '../components/auth/look';

type Page = 'welcome' | 'signin' | 'signup' | 'code' | 'reset' | 'resetcode' | 'recover' | 'googledetails' | 'appeal';

/**
 * The signed-out pages (owner, 11 Dec 2026: "rebuild the sign in, welcome, sign up, forget password,
 * everything, then link to the questionnaire, so sign up or sign in first always"). They replace the
 * pencil-garden welcome screens; the forms work exactly as before (same checks, words and server
 * calls), only the look is new. After a sign-in or a verified sign-up the app opens: the questionnaire
 * first when it isn't done yet (`App.tsx`, MainApp).
 *
 * The pages are a stack, so "back" always goes one page back. Pages under the top one stay mounted
 * but hidden, so "Use a different email" finds sign-up as it was left. On the web each page forward
 * is a step in the browser's history, so its back button matches.
 */
export function AuthScreen() {
  return (
    <SafeAreaProvider>
      <AuthStack />
    </SafeAreaProvider>
  );
}

function AuthStack() {
  const { loginUser, syncAllowed, sessionEnded } = useUser();
  // A sign-in the server ended opens on the sign-in page, with a short note, not on the welcome page.
  const [stack, setStack] = useState<Page[]>(sessionEnded ? ['welcome', 'signin'] : ['welcome']);
  const stackRef = useRef<Page[]>(stack);
  const [codeStart, setCodeStart] = useState<(CodeStart & { key: number }) | null>(null);
  const [resetStart, setResetStart] = useState<(ResetStart & { key: number }) | null>(null);
  const [resetEmail, setResetEmail] = useState('');
  const [recoverEmail, setRecoverEmail] = useState('');
  const [googleStart, setGoogleStart] = useState<(GoogleDetailsStart & { key: number }) | null>(null);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [appeal, setAppeal] = useState<(ClosedAccount & { key: number }) | null>(null);
  const signInEmail = useRef('');
  const webHistory = Platform.OS === 'web' && typeof window !== 'undefined';

  const show = useCallback((next: Page[]) => {
    stackRef.current = next;
    setStack(next);
  }, []);
  const push = useCallback(
    (page: Page) => {
      if (webHistory) window.history.pushState({ grove: page }, '');
      show([...stackRef.current.filter((p) => p !== page), page]);
    },
    [show, webHistory],
  );
  const goBack = useCallback(() => {
    if (stackRef.current.length > 1) show(stackRef.current.slice(0, -1));
  }, [show]);
  // A back button or link: through the browser's history on the web (its popstate calls goBack).
  const back = useCallback(() => {
    if (webHistory && window.history.state?.grove && stackRef.current.length > 1) window.history.back();
    else goBack();
  }, [goBack, webHistory]);

  useEffect(() => {
    if (!webHistory) return undefined;
    const onPop = () => goBack();
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [goBack, webHistory]);

  // Any way of signing in to an account Grove closed leads to the appeal page.
  useEffect(() => onClosedAccount((closed) => { setAppeal({ ...closed, key: Date.now() }); push('appeal'); }), [push]);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const returned = readGoogleReturn();
    if (!returned) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await signInWithGoogle(returned.idToken, returned.nonce);
        if (cancelled) return;
        if (res.status === 'authenticated') {
          await loginUser(res.user.id, res.access_token, res.user.sync_allowed ?? syncAllowed, res.user, res.refresh_token);
        } else {
          setGoogleStart({
            email: res.email,
            suggestedNickname: res.suggested_nickname ?? '',
            suggestedDob: res.suggested_dob ?? null,
            signupToken: res.signup_token,
            key: Date.now(),
          });
          push('googledetails');
        }
      } catch (err) {
        if (!cancelled) {
          setGoogleError(err instanceof Error ? err.message : 'Google sign-in could not be completed.');
          push('signin');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loginUser, push, syncAllowed]);

  const openCode = useCallback(
    (start: CodeStart) => {
      setCodeStart({ ...start, key: Date.now() });
      push('code');
    },
    [push],
  );
  const openReset = useCallback(() => {
    setResetEmail(signInEmail.current.trim());
    push('reset');
  }, [push]);
  const onResetSent = useCallback(
    (start: ResetStart) => {
      setResetStart({ ...start, key: Date.now() });
      push('resetcode');
    },
    [push],
  );
  const openRecover = useCallback(
    (email: string) => {
      setRecoverEmail(email);
      push('recover');
    },
    [push],
  );
  // "Use a different email": back to sign-up as it was left, or sign-up in place of the code step.
  const differentEmail = useCallback(() => {
    const st = stackRef.current;
    if (st[st.length - 2] === 'signup') {
      back();
      return;
    }
    if (webHistory) window.history.replaceState({ grove: 'signup' }, '');
    show([...st.slice(0, -1).filter((p) => p !== 'signup'), 'signup']);
  }, [back, show, webHistory]);

  const top = stack[stack.length - 1];
  const layer = (page: Page, child: React.ReactNode) =>
    stack.includes(page) ? (
      <Layer key={page} active={top === page}>
        {child}
      </Layer>
    ) : null;

  return (
    <View style={styles.root}>
      {layer('welcome', <Welcome onSignUp={() => push('signup')} onSignIn={() => push('signin')} />)}
      {layer(
        'signin',
        <SignInForm onBack={back} onSignUp={() => push('signup')} onForgot={openReset} onNeedsCode={openCode} emailRef={signInEmail} ended={sessionEnded} />,
      )}
      {layer('signup', <SignUpForm onBack={back} onSignIn={() => push('signin')} onNeedsCode={openCode} />)}
      {codeStart?.email
        ? layer(
            'code',
            <CodeForm key={codeStart.key} email={codeStart.email} info={codeStart.info} devCode={codeStart.devCode} emailSent={codeStart.emailSent} onBack={back} onDifferentEmail={differentEmail} />,
          )
        : null}
      {layer('reset', <ResetRequestForm initialEmail={resetEmail} onBack={back} onSent={onResetSent} onNoEmail={openRecover} />)}
      {layer('recover', <RecoverForm initialEmail={recoverEmail} onBack={back} onSent={onResetSent} />)}
      {resetStart ? layer('resetcode', <ResetCodeForm key={resetStart.key} email={resetStart.email} devCode={resetStart.devCode} backupInfo={resetStart.backupInfo} onBack={back} />) : null}
      {googleStart ? layer('googledetails', <GoogleDetailsForm {...googleStart} onBack={back} />) : null}
      {appeal ? layer('appeal', <AppealForm key={appeal.key} start={appeal} onBack={back} />) : null}
      {googleError ? <View style={{ position: 'absolute', top: 16, left: 18, right: 18 }}><Note text={googleError} /></View> : null}
    </View>
  );
}

/**
 * One page of the stack. The page on top rises into place (fades in, 24 points up); the others stay
 * mounted but hidden from touches and screen readers. Calm mode: pages switch at once.
 */
const Layer = memo(function Layer({ active, children }: { active: boolean; children: React.ReactNode }) {
  const calm = useReduceMotion();
  const fade = useRef(new Animated.Value(active ? 1 : 0)).current;
  useEffect(() => {
    if (!active) {
      fade.setValue(0);
      return;
    }
    if (calm) {
      fade.setValue(1);
      return;
    }
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 450, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE }).start();
  }, [active, calm, fade]);
  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        { opacity: fade, transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] },
        active ? null : styles.hidden,
      ]}
      pointerEvents={active ? 'auto' : 'none'}
      aria-hidden={!active}
      accessibilityElementsHidden={!active}
      importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
    >
      {children}
    </Animated.View>
  );
});

/** The first page a signed-out person sees. "Stronger at home." and the line under it are drafts. */
const Welcome = memo(function Welcome({ onSignUp, onSignIn }: { onSignUp: () => void; onSignIn: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.root}>
      <Glow
        rings
        spots={[
          { x: 1, y: 260, r: 280, opacity: 0.45 },
          { x: 0, y: 600, r: 240, opacity: 0.38 },
        ]}
      />
      <ScrollView contentContainerStyle={[styles.welcome, { paddingTop: insets.top + 28, paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.column}>
          <Text style={styles.logo} accessibilityRole="header" accessibilityLabel="Grove">
            Grove<Text style={{ color: AUTH.accent }}>.</Text>
          </Text>
          <View style={{ flex: 1, minHeight: 200 }} />
          <Text style={styles.hero}>
            Stronger{'\n'}
            <Text style={{ color: AUTH.accent }}>at home.</Text>
          </Text>
          <Text style={styles.sub}>Workouts planned for you, in 10 to 45 minutes. No gym needed.</Text>
          <Card style={{ marginTop: 22, padding: 14 }}>
            <View style={styles.facts}>
              {[
                ['74', 'home moves'],
                ['10–45', 'minutes'],
                ['0', 'gym gear'],
              ].map(([n, l]) => (
                <View key={l} style={styles.fact}>
                  <Text style={styles.factNum}>{n}</Text>
                  <Text style={styles.factLabel}>{l}</Text>
                </View>
              ))}
            </View>
            <LiquidButton label="Create account" onPress={onSignUp} />
            <LiquidButton label="Sign in" variant="glass" onPress={onSignIn} style={{ marginTop: 10 }} />
          </Card>
        </View>
      </ScrollView>
    </View>
  );
});

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: AUTH.bg, overflow: 'hidden' },
  hidden: Platform.OS === 'web' ? ({ visibility: 'hidden' } as object) : {},
  welcome: { flexGrow: 1, paddingHorizontal: 18 },
  column: { width: '100%', maxWidth: 440, alignSelf: 'center', flexGrow: 1 },
  logo: { fontFamily: AUTH_FONT.display, fontSize: 24, fontWeight: '700', letterSpacing: -0.4, color: AUTH.ink },
  hero: { fontFamily: AUTH_FONT.display, fontSize: 64, lineHeight: 62, fontWeight: '700', letterSpacing: -2.4, color: AUTH.ink },
  sub: { marginTop: 14, fontFamily: AUTH_FONT.sans, fontSize: 16, lineHeight: 23, color: AUTH.ink2, maxWidth: 300 },
  facts: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  fact: { flex: 1, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 12, backgroundColor: AUTH.chip },
  factNum: { fontFamily: AUTH_FONT.display, fontSize: 20, fontWeight: '700', color: AUTH.ink },
  factLabel: { fontFamily: AUTH_FONT.sans, fontSize: 12, color: AUTH.ink2 },
});

export default AuthScreen;
