import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Keyboard,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  useColorScheme,
  useWindowDimensions,
  View,
} from 'react-native';
import { useFonts } from 'expo-font';
import { useReduceMotion } from '../theme';
import { CarvedLine } from '../components/welcome/CarvedText';
import { GardenScene, STAGE_H, STAGE_W } from '../components/welcome/GardenScene';
import { GoogleSignInLink } from '../components/welcome/GoogleButton';
import { GroveLogo } from '../components/welcome/GroveLogo';
import { PaperTag } from '../components/welcome/PaperTag';
import { PencilField, type PencilFieldRef } from '../components/welcome/PencilField';
import { PencilNote } from '../components/welcome/PencilNote';
import { measureCinzel } from '../components/welcome/cinzelMetrics';
import { EASE, NATIVE, tween } from '../components/welcome/motion';
import { AuthApiError, isValidEmail, loginAccount, resendVerificationCode } from '../utils/auth';
import { useUser } from '../utils/UserContext';
import type { AccountStart } from './AccountScreen';

/**
 * Build queue item 1: the welcome screen (A) and the sign-in screen (B), shown first while nobody is
 * signed in (spec: `Coding tasks/05 Welcome and sign-in screens (4 Dec 2026).md`).
 *
 * Everything is placed as in the reference design, `apps/web/assets/welcome/index.html`, on its
 * 375 × 812 point stage, scaled to fit the window. The motion follows the owner's tests on 9 Dec 2026:
 * leaves falling off the tree, birds living on it, the "Sign in" heartbeat, "Grove" popping out and
 * bouncing into its corner, the slow fade from A to B, and the form rising from the shadows. Calm mode
 * (reduce motion) keeps it all still.
 *
 * The preview buttons were removed (owner, 9 Dec 2026: "remove all the preview button").
 *
 * Step 4a (9 Dec 2026): "Sign in" on screen B signs in for real (the Enter key too); a wrong email or
 * password shows the server's message in a pencil note; an email that isn't verified yet goes to the
 * 6-digit code step; swiping in from the left edge (or the Android or browser back button) returns to
 * screen A. Until the pencil-and-wood sign-up and code step are built (4b, 4c), "Sign up?" and the
 * code step hand over to today's account screen.
 */

type Screen = 'A' | 'B';

const FORM = { left: 26, top: 512, width: 322 };
const FORM_H = 166; // the two fields, the gaps and the "Sign in" tag
const FORGOT_TOP = 675;
const LAST_LINE_TOP = 718;
const LINK_SIZE = 15;
const SIGN_UP_RIGHT = 16; // the text's right edge, 16 points from the screen's edge (spec 11.7)

// The resting logo (reference `#logo`): right 14, bottom 116; the coin, a 6-point gap, "Grove".
const LOGO_W = 34 + 6 + Math.ceil(measureCinzel('Grove', 20, 20 * 0.04));
const LOGO_H = 34;
const LOGO_LEFT = STAGE_W - 14 - LOGO_W;
const LOGO_TOP = STAGE_H - 116 - LOGO_H;
// Where it pops out: the middle, 42 % down, about 90 % of the screen wide (reference `intro()`).
const POP_DX = STAGE_W / 2 - (LOGO_LEFT + LOGO_W / 2);
const POP_DY = STAGE_H * 0.42 - (LOGO_TOP + LOGO_H / 2);
const POP_SCALE = Math.min(3.6, (STAGE_W * 0.9) / LOGO_W);

// The reference's entrance starts at 2 s, after its drawing-in; with no drawing-in it starts at
// 0.8 s (spec 11.4), and everything after it moves 1.2 s earlier to match.
const INTRO_DELAY = 800;
const BUTTON_FADE_AT = 2200;
const HEARTBEAT_AT = 3000;

interface WelcomePreviewProps {
  /** Opens today's account screen on sign-up. */
  onSignUp?: () => void;
  /** Opens today's account screen on the 6-digit code step, for an email that isn't verified yet. */
  onNeedsCode?: (start: AccountStart) => void;
}

export function WelcomePreview({ onSignUp, onNeedsCode }: WelcomePreviewProps) {
  const scheme = useColorScheme();
  const [fontsLoaded] = useFonts({
    CinzelBold: require('../assets/fonts/Cinzel-Bold.ttf'),
    CinzelSemiBold: require('../assets/fonts/Cinzel-SemiBold.ttf'),
  });
  const [screen, setScreen] = useState<Screen>('A');
  const pageBg = scheme === 'dark' ? '#1B1917' : '#E6E0D5';

  return (
    <View style={[styles.page, { backgroundColor: pageBg }]}>
      <Stage screen={screen} onScreen={setScreen} fontsLoaded={fontsLoaded} onSignUp={onSignUp} onNeedsCode={onNeedsCode} />
    </View>
  );
}

interface StageProps {
  screen: Screen;
  onScreen: (s: Screen) => void;
  fontsLoaded: boolean;
  onSignUp?: () => void;
  onNeedsCode?: (start: AccountStart) => void;
}

/**
 * Both screens on the 375 × 812 stage, stacked, so one can fade into the other. memo: it renders
 * again only when its own props change, never while the heartbeat or birds move.
 */
const Stage = React.memo(function Stage({ screen, onScreen, fontsLoaded, onSignUp, onNeedsCode }: StageProps) {
  const { width: winW, height: winH } = useWindowDimensions();
  const reduceMotion = useReduceMotion();
  const animate = !reduceMotion;
  // Only the screen on show runs its birds and leaves; the other one stops once the fade is over.
  const [liveA, setLiveA] = useState(screen === 'A');
  const [liveB, setLiveB] = useState(screen === 'B');
  useEffect(() => {
    if (screen === 'A') setLiveA(true);
    else setLiveB(true);
    const t = setTimeout(() => (screen === 'A' ? setLiveB(false) : setLiveA(false)), 1200);
    return () => clearTimeout(t);
  }, [screen]);
  const openSignIn = useCallback(() => onScreen('B'), [onScreen]);

  const scale = Math.min(winW / STAGE_W, winH / STAGE_H);
  const stageTop = (winH - STAGE_H * scale) / 2;

  // The two screens' visibility, for the slow fade between them.
  const aOpacity = useRef(new Animated.Value(screen === 'A' ? 1 : 0)).current;
  const bOpacity = useRef(new Animated.Value(screen === 'B' ? 1 : 0)).current;
  // Screen A's entrance: the logo, the coin's spin, the button, and the button's heartbeat.
  const logo = useRef({
    opacity: new Animated.Value(1),
    x: new Animated.Value(0),
    y: new Animated.Value(0),
    scale: new Animated.Value(1),
  }).current;
  const coinSpin = useRef(new Animated.Value(0)).current;
  const buttonOpacity = useRef(new Animated.Value(1)).current;
  const beat = useRef(new Animated.Value(0)).current;
  // Screen B's form rising from the shadows.
  const form = useRef({ opacity: new Animated.Value(1), y: new Animated.Value(0), blur: new Animated.Value(0) }).current;
  const forgotOpacity = useRef(new Animated.Value(1)).current;
  const lastLineOpacity = useRef(new Animated.Value(1)).current;

  // Screen A's entrance, when the screen opens.
  useEffect(() => {
    if (screen !== 'A') return undefined;
    if (!animate) {
      logo.opacity.setValue(1);
      logo.x.setValue(0);
      logo.y.setValue(0);
      logo.scale.setValue(1);
      buttonOpacity.setValue(1);
      beat.setValue(0);
      return undefined;
    }
    logo.opacity.setValue(0);
    logo.x.setValue(POP_DX);
    logo.y.setValue(POP_DY);
    logo.scale.setValue(0);
    coinSpin.setValue(0);
    buttonOpacity.setValue(0);
    beat.setValue(0);
    // Reference keyframes over 2 s: pop to 115 % (0.5 s), settle to 100 % (0.14 s, ease-out), hold
    // (0.46 s), drop into the corner shrinking to its resting size (0.6 s, ease-in), then two bounces.
    const intro = Animated.parallel([
      Animated.sequence([
        Animated.delay(INTRO_DELAY),
        Animated.parallel([tween(logo.opacity, 1, 500), tween(logo.scale, POP_SCALE * 1.15, 500)]),
        tween(logo.scale, POP_SCALE, 140, EASE.out),
        Animated.delay(460),
        Animated.parallel([
          tween(logo.x, 0, 600, EASE.in),
          tween(logo.y, 0, 600, EASE.in),
          tween(logo.scale, 1, 600, EASE.in),
        ]),
        tween(logo.y, -10, 120),
        tween(logo.y, 0, 90),
        tween(logo.y, -4, 60),
        tween(logo.y, 0, 30),
      ]),
      tween(coinSpin, 1, 900, EASE.out, INTRO_DELAY),
      tween(buttonOpacity, 1, 600, EASE.linear, BUTTON_FADE_AT),
    ]);
    // The heartbeat (reference `hb`, 1.5 s): a strong beat, a softer one, then rest.
    const heartbeat = Animated.sequence([
      Animated.delay(HEARTBEAT_AT),
      Animated.loop(
        Animated.sequence([
          tween(beat, 1, 180, EASE.inOut),
          tween(beat, 0, 180, EASE.inOut),
          tween(beat, 0.7, 210, EASE.inOut),
          tween(beat, 0, 270, EASE.inOut),
          Animated.delay(660),
        ]),
      ),
    ]);
    intro.start();
    heartbeat.start();
    return () => {
      intro.stop();
      heartbeat.stop();
    };
    // Plays when the screen opens, not when coming back from B.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animate]);

  // The slow fade between the screens, and the form rising each time B is shown.
  const first = useRef(true);
  useEffect(() => {
    const toA = screen === 'A' ? 1 : 0;
    if (!animate || first.current) {
      first.current = false;
      aOpacity.setValue(toA);
      bOpacity.setValue(1 - toA);
      form.opacity.setValue(1);
      form.y.setValue(0);
      form.blur.setValue(0);
      forgotOpacity.setValue(1);
      lastLineOpacity.setValue(1);
      if (!animate || screen === 'A') return undefined;
    }
    const anims: Animated.CompositeAnimation[] = [
      tween(aOpacity, toA, 1000, EASE.inOut),
      tween(bOpacity, 1 - toA, 1000, EASE.inOut),
    ];
    if (screen === 'B') {
      form.opacity.setValue(0);
      form.y.setValue(24);
      form.blur.setValue(6);
      forgotOpacity.setValue(0);
      lastLineOpacity.setValue(0);
      anims.push(
        tween(form.opacity, 1, 1400, EASE.out, 500),
        tween(form.y, 0, 1400, EASE.out, 500),
        tween(forgotOpacity, 1, 350, EASE.linear, 1100),
        tween(lastLineOpacity, 1, 350, EASE.linear, 1300),
      );
      if (!NATIVE) {
        anims.push(Animated.timing(form.blur, { toValue: 0, duration: 1400, delay: 500, easing: EASE.out, useNativeDriver: false }));
      }
    }
    const all = Animated.parallel(anims);
    all.start();
    return () => all.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, animate]);

  // Keep the fields above the phone's keyboard: lift the form just enough (spec 11.7, "The keyboard").
  const [keyboardTop, setKeyboardTop] = useState<number | null>(null);
  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const s = Keyboard.addListener(showEvt, (e) => setKeyboardTop(e.endCoordinates.screenY));
    const h = Keyboard.addListener(hideEvt, () => setKeyboardTop(null));
    return () => {
      s.remove();
      h.remove();
    };
  }, []);
  const passwordBottom = stageTop + (FORM.top + 106) * scale;
  const lift = keyboardTop === null ? 0 : Math.max(0, passwordBottom + 12 - keyboardTop) / scale;

  const signUpW = measureCinzel('Sign up?', LINK_SIZE, LINK_SIZE * 0.04);
  // Back from B to A (spec 11.9, "Going back"): a swipe in from the left edge of the screen, the
  // Android back button, or the browser's back button.
  useEffect(() => {
    if (screen !== 'B') return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onScreen('A');
      return true;
    });
    let onPop: (() => void) | null = null;
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.history.pushState({ grove: 'sign-in' }, '');
      onPop = () => onScreen('A');
      window.addEventListener('popstate', onPop);
    }
    return () => {
      sub.remove();
      if (onPop) window.removeEventListener('popstate', onPop);
    };
  }, [screen, onScreen]);
  const onScreenRef = useRef(onScreen);
  onScreenRef.current = onScreen;
  const edgeSwipe = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => g.x0 < 28 && g.dx > 12 && Math.abs(g.dy) < Math.abs(g.dx),
      onPanResponderRelease: (_e, g) => {
        if (g.dx > 70) onScreenRef.current('A');
      },
    }),
  ).current;

  const hiddenA = screen !== 'A';
  const hiddenB = screen !== 'B';
  // On the web a "box-none" view turns touches back on for its children, so every pass-through
  // view inside the hidden screen must say "none" too, or its links catch taps meant for the other.
  const touchB = hiddenB ? 'none' : 'box-none';

  return (
    <View style={[styles.stage, { transform: [{ scale }] }]}>
      {/* Screen A: Welcome */}
      <Animated.View
        style={[StyleSheet.absoluteFill, { opacity: aOpacity, zIndex: hiddenA ? 0 : 1 }]}
        pointerEvents={hiddenA ? 'none' : 'box-none'}
        accessibilityElementsHidden={hiddenA}
        importantForAccessibility={hiddenA ? 'no-hide-descendants' : 'auto'}
      >
        <GardenScene view="A" animate={animate} live={liveA} />
        <Animated.View
          style={[
            styles.logo,
            {
              opacity: logo.opacity,
              transform: [{ translateX: logo.x }, { translateY: logo.y }, { scale: logo.scale }],
            },
          ]}
        >
          <GroveLogo fontLoaded={fontsLoaded} coinSpin={animate ? coinSpin : undefined} />
        </Animated.View>
        <Animated.View style={[styles.welcomeButton, { opacity: buttonOpacity }]}>
          <PaperTag
            label="Sign in"
            variant="welcome"
            fontLoaded={fontsLoaded}
            onPress={openSignIn}
            beat={animate ? beat : undefined}
          />
        </Animated.View>
      </Animated.View>

      {/* Screen B: Sign in (the back view of the tree) */}
      <Animated.View
        style={[StyleSheet.absoluteFill, { opacity: bOpacity, zIndex: hiddenB ? 0 : 1 }]}
        pointerEvents={hiddenB ? 'none' : 'box-none'}
        accessibilityElementsHidden={hiddenB}
        importantForAccessibility={hiddenB ? 'no-hide-descendants' : 'auto'}
        {...(hiddenB ? {} : edgeSwipe.panHandlers)}
      >
        <GardenScene view="B" animate={animate} live={liveB} />
        <View style={{ position: 'absolute', left: 0, top: -lift, width: STAGE_W, height: STAGE_H }} pointerEvents={touchB}>
          <Animated.View
            style={[
              styles.form,
              {
                left: FORM.left,
                // Anchored at the bottom of the "Sign in" tag, so a message under the password
                // field moves the fields up instead of covering the links below.
                bottom: STAGE_H - (FORM.top + FORM_H),
                width: FORM.width,
                opacity: form.opacity,
                transform: [{ translateY: form.y }],
              },
              !NATIVE ? ({ filter: form.blur.interpolate({ inputRange: [0, 6], outputRange: ['blur(0px)', 'blur(6px)'] }) } as object) : null,
            ]}
            pointerEvents={touchB}
          >
            <SignInForm fontsLoaded={fontsLoaded} onNeedsCode={onNeedsCode} />
          </Animated.View>

          <Animated.View style={[styles.lineRow, { top: FORGOT_TOP, opacity: forgotOpacity }]} pointerEvents={touchB}>
            <Pressable accessibilityRole="button" accessibilityLabel="Forgot password?" style={styles.link}>
              <CarvedLine text="Forgot password?" size={LINK_SIZE} tone="light" fontLoaded={fontsLoaded} underline />
            </Pressable>
          </Animated.View>

          {/* The last line: "Sign in with Google" centred, carved like "Forgot password?" (owner,
              9 Dec 2026), and "Sign up?" in the bottom right corner (reference `#alt`). */}
          <Animated.View style={[styles.lastLine, { top: LAST_LINE_TOP, opacity: lastLineOpacity }]} pointerEvents={touchB}>
            <View style={styles.googleRow} pointerEvents={touchB}>
              <GoogleSignInLink fontLoaded={fontsLoaded} />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sign up?"
              onPress={onSignUp}
              style={[styles.link, { position: 'absolute', left: STAGE_W - SIGN_UP_RIGHT - signUpW - 10, top: 0 }]}
            >
              <CarvedLine text="Sign up?" size={LINK_SIZE} tone="light" fontLoaded={fontsLoaded} underline />
            </Pressable>
          </Animated.View>
        </View>
      </Animated.View>
    </View>
  );
});

/**
 * The sign-in form on screen B (spec 4.2 and 11.7). Its own component, so typing or a message
 * renders only the form, never the moving scene.
 *
 * Kept safe: the password is sent only to Grove's server (`loginAccount`, `POST /v1/auth/login`, where
 * it's checked against a bcrypt hash), is never stored or logged by the app, is cleared from memory
 * as soon as the sign-in succeeds or the email needs verifying, and the keyboard is told not to learn
 * or suggest it. A wrong email and a wrong password get the same message, so nobody can find out who
 * has an account.
 */
const SignInForm = memo(function SignInForm({
  fontsLoaded,
  onNeedsCode,
}: {
  fontsLoaded: boolean;
  onNeedsCode?: (start: AccountStart) => void;
}) {
  const { loginUser, syncAllowed } = useUser();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const passwordRef = useRef<PencilFieldRef>(null);
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );

  const submit = async () => {
    if (busy) return;
    setError(null);
    const cleanEmail = email.trim().toLowerCase();
    // Today's messages, from AccountScreen.tsx.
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
      // Signed in: the account gate closes and the app opens.
      await loginUser(session.user.id, session.access_token, session.user.sync_allowed ?? syncAllowed, session.user);
    } catch (err) {
      if (err instanceof AuthApiError && err.code === 'email_not_verified') {
        setPassword('');
        let start: AccountStart;
        try {
          const resent = await resendVerificationCode(cleanEmail);
          start = {
            mode: 'verify',
            email: cleanEmail,
            devCode: resent.dev_code ?? null,
            info: `Your email isn't verified yet. We sent a fresh 6-digit code to ${cleanEmail}.`,
          };
        } catch {
          start = {
            mode: 'verify',
            email: cleanEmail,
            info: `Your email isn't verified yet. Enter the 6-digit code sent to ${cleanEmail}, or tap Resend code.`,
          };
        }
        onNeedsCode?.(start);
        return;
      }
      if (alive.current) setError(err instanceof Error ? err.message : 'Could not sign in.');
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  return (
    <View>
      <PencilField
        label="Email"
        width={FORM.width}
        fontLoaded={fontsLoaded}
        value={email}
        onChangeText={(v) => {
          setEmail(v);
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
      <View style={{ height: 10 }} />
      <PencilField
        ref={passwordRef}
        label="Password"
        width={FORM.width}
        fontLoaded={fontsLoaded}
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
      {error ? (
        <View style={{ marginTop: 10 }}>
          <PencilNote text={error} width={FORM.width} />
        </View>
      ) : null}
      <View style={{ height: 12 }} />
      <PaperTag label="Sign in" variant="form" width={FORM.width} fontLoaded={fontsLoaded} onPress={submit} busy={busy} />
    </View>
  );
});

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  stage: { width: STAGE_W, height: STAGE_H, overflow: 'hidden', backgroundColor: '#F2ECE1' },
  logo: { position: 'absolute', left: LOGO_LEFT, top: LOGO_TOP },
  // Reference `#go`: left 62, top 702, 250 × 58.
  welcomeButton: { position: 'absolute', left: 62, top: 702 },
  form: { position: 'absolute' },
  lineRow: { position: 'absolute', left: 0, right: 0, height: 44, alignItems: 'center' },
  lastLine: { position: 'absolute', left: 0, right: 0, height: 44 },
  googleRow: { position: 'absolute', left: 0, right: 0, top: 0, alignItems: 'center' },
  link: { height: 44, paddingHorizontal: 10, justifyContent: 'center' },
});

export default WelcomePreview;
