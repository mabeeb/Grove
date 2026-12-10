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
import { googleSignInAvailable } from '../utils/googleSignIn';
import { GroveLogo } from '../components/welcome/GroveLogo';
import { PaperTag } from '../components/welcome/PaperTag';
import { PencilField, type PencilFieldRef } from '../components/welcome/PencilField';
import { PencilNote } from '../components/welcome/PencilNote';
import { SignUpForm } from '../components/welcome/SignUpForm';
import { CodeForm, type CodeStart } from '../components/welcome/CodeForm';
import { ResetCodeForm, ResetRequestForm, type ResetStart } from '../components/welcome/ResetForms';
import { measureCinzel } from '../components/welcome/cinzelMetrics';
import { EASE, NATIVE, tween } from '../components/welcome/motion';
import { AuthApiError, isValidEmail, loginAccount, resendVerificationCode } from '../utils/auth';
import { useUser } from '../utils/UserContext';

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
 * screen A.
 *
 * Step 4b (10 Dec 2026): "Sign up?" opens sign-up in the same look on screen B (spec 11.15): the
 * sign-in form sinks back into the shadows (0.6 s) and sign-up rises (1.0 s), while the background
 * keeps going; "Sign in?" or the back gesture goes back the same way.
 *
 * Step 4c (10 Dec 2026): the 6-digit code step is a page here too (after sign-up, or when a right
 * password meets an email that isn't verified yet), with six boxes; a right code signs in and opens
 * the app. The old plain screens in `AccountScreen.tsx` were removed (owner, 10 Dec 2026).
 */

type Screen = 'A' | 'B';
/** The pages on screen B's background. */
type Page = 'signin' | 'signup' | 'code' | 'reset' | 'resetcode';

const FORM = { left: 26, top: 512, width: 322 };
const FORM_H = 166; // the two fields, the gaps and the "Sign in" tag
const FORGOT_TOP = 675;
const LAST_LINE_TOP = 718;
const LINK_SIZE = 15;
const SIGN_UP_RIGHT = 16; // the text's right edge, 16 points from the screen's edge (spec 11.7)
// Sign-up and the other taller forms start about 35 % down the screen (spec 11.15).
const TALL_FORM_TOP = Math.round(STAGE_H * 0.35);
const PAGE_SINK_MS = 600;
const PAGE_RISE_MS = 1000;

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

export function WelcomePreview() {
  const scheme = useColorScheme();
  const [fontsLoaded] = useFonts({
    CinzelBold: require('../assets/fonts/Cinzel-Bold.ttf'),
    CinzelSemiBold: require('../assets/fonts/Cinzel-SemiBold.ttf'),
  });
  const [screen, setScreen] = useState<Screen>('A');
  const pageBg = scheme === 'dark' ? '#1B1917' : '#E6E0D5';

  return (
    <View style={[styles.page, { backgroundColor: pageBg }]}>
      <Stage screen={screen} onScreen={setScreen} fontsLoaded={fontsLoaded} />
    </View>
  );
}

interface StageProps {
  screen: Screen;
  onScreen: (s: Screen) => void;
  fontsLoaded: boolean;
}

/**
 * Both screens on the 375 × 812 stage, stacked, so one can fade into the other. memo: it renders
 * again only when its own props change, never while the heartbeat or birds move.
 */
const Stage = React.memo(function Stage({ screen, onScreen, fontsLoaded }: StageProps) {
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

  // Screen B's pages: sign-in, sign-up and the 6-digit code step (later also the password reset),
  // kept as a stack, so "back" always goes one page back. One page sinks back into the shadows, then
  // the next rises; the background never changes (spec 11.15). Pages under the top one stay mounted
  // but hidden (so "Use a different email" finds sign-up as it was left); a page taken off the stack
  // is removed once it has sunk away, with whatever was typed into it.
  const [stack, setStack] = useState<Page[]>(['signin']);
  const stackRef = useRef<Page[]>(['signin']);
  const [sinking, setSinking] = useState<Page | null>(null);
  const [codeStart, setCodeStart] = useState<(CodeStart & { key: number }) | null>(null);
  const [resetEmail, setResetEmail] = useState('');
  const [resetStart, setResetStart] = useState<(ResetStart & { key: number }) | null>(null);
  // What's typed in the sign-in form's email box, so "Forgot password?" can start with it.
  const signInEmail = useRef('');
  const page = stack[stack.length - 1];
  const isMounted = (p: Page) => p === 'signin' || stack.includes(p) || sinking === p;
  const pages = useRef({
    signin: { opacity: new Animated.Value(1), y: new Animated.Value(0), blur: new Animated.Value(0) },
    signup: { opacity: new Animated.Value(0), y: new Animated.Value(24), blur: new Animated.Value(6) },
    code: { opacity: new Animated.Value(0), y: new Animated.Value(24), blur: new Animated.Value(6) },
    reset: { opacity: new Animated.Value(0), y: new Animated.Value(24), blur: new Animated.Value(6) },
    resetcode: { opacity: new Animated.Value(0), y: new Animated.Value(24), blur: new Animated.Value(6) },
  }).current;
  const animateRef = useRef(animate);
  animateRef.current = animate;
  const switching = useRef<Animated.CompositeAnimation | null>(null);
  const showStack = useCallback(
    (nextStack: Page[]) => {
      const prev = stackRef.current[stackRef.current.length - 1];
      const next = nextStack[nextStack.length - 1];
      stackRef.current = nextStack;
      setStack(nextStack);
      if (prev === next) return;
      Keyboard.dismiss();
      const from = pages[prev];
      const to = pages[next];
      const leaving = !nextStack.includes(prev) && prev !== 'signin';
      switching.current?.stop();
      if (!animateRef.current) {
        from.opacity.setValue(0);
        to.opacity.setValue(1);
        to.y.setValue(0);
        to.blur.setValue(0);
        setSinking(null);
        return;
      }
      setSinking(leaving ? prev : null);
      const sink = Animated.parallel([tween(from.opacity, 0, PAGE_SINK_MS, EASE.in), tween(from.y, 24, PAGE_SINK_MS, EASE.in)]);
      switching.current = sink;
      sink.start(({ finished }) => {
        if (!finished) return;
        if (leaving) setSinking(null);
        to.opacity.setValue(0);
        to.y.setValue(24);
        to.blur.setValue(6);
        const rise: Animated.CompositeAnimation[] = [
          tween(to.opacity, 1, PAGE_RISE_MS, EASE.out),
          tween(to.y, 0, PAGE_RISE_MS, EASE.out),
        ];
        if (!NATIVE) {
          rise.push(Animated.timing(to.blur, { toValue: 0, duration: PAGE_RISE_MS, easing: EASE.out, useNativeDriver: false }));
        }
        const all = Animated.parallel(rise);
        switching.current = all;
        all.start();
      });
    },
    [pages],
  );
  useEffect(() => () => switching.current?.stop(), []);
  // On the web each page forward is a step in the browser's history, so its back button matches.
  const webHistory = Platform.OS === 'web' && typeof window !== 'undefined';
  const pushPage = useCallback(
    (next: Page) => {
      if (webHistory) window.history.pushState({ grove: next }, '');
      showStack([...stackRef.current.filter((p) => p !== next), next]);
    },
    [showStack, webHistory],
  );
  // One page back: from the code step or sign-up to the page before, from sign-in to screen A.
  const goBack = useCallback(() => {
    if (stackRef.current.length > 1) showStack(stackRef.current.slice(0, -1));
    else onScreen('A');
  }, [showStack, onScreen]);
  // A back link on the page ("Sign in?", "Use a different email"): through the browser's history on
  // the web (its popstate then calls goBack), straight back on a phone.
  const backOne = useCallback(() => {
    if (webHistory && window.history.state?.grove && stackRef.current.length > 1) window.history.back();
    else goBack();
  }, [goBack, webHistory]);
  const openSignUp = useCallback(() => pushPage('signup'), [pushPage]);
  const openCode = useCallback(
    (start: CodeStart) => {
      setCodeStart({ ...start, key: Date.now() });
      pushPage('code');
    },
    [pushPage],
  );
  // "Forgot password?": step 1 starts with the email typed on the sign-in page, if any.
  const openReset = useCallback(() => {
    setResetEmail(signInEmail.current.trim());
    pushPage('reset');
  }, [pushPage]);
  const onResetSent = useCallback(
    (start: ResetStart) => {
      setResetStart({ ...start, key: Date.now() });
      pushPage('resetcode');
    },
    [pushPage],
  );
  // After a new password is saved: the page sinks into the shadows, then the app opens (spec 11.15).
  const sinkAway = useCallback(async () => {
    if (!animateRef.current) return;
    const current = pages[stackRef.current[stackRef.current.length - 1]];
    switching.current?.stop();
    await new Promise<void>((resolve) =>
      Animated.parallel([tween(current.opacity, 0, PAGE_SINK_MS, EASE.in), tween(current.y, 24, PAGE_SINK_MS, EASE.in)]).start(() =>
        resolve(),
      ),
    );
  }, [pages]);
  // "Use a different email": back to sign-up as it was left, or, from the sign-in path, sign-up in
  // place of the code step.
  const differentEmail = useCallback(() => {
    const st = stackRef.current;
    if (st[st.length - 2] === 'signup') {
      backOne();
      return;
    }
    if (webHistory) window.history.replaceState({ grove: 'signup' }, '');
    showStack([...st.slice(0, -1).filter((p) => p !== 'signup'), 'signup']);
  }, [backOne, showStack, webHistory]);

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
  const lift = keyboardTop === null || page !== 'signin' ? 0 : Math.max(0, passwordBottom + 12 - keyboardTop) / scale;
  // Taller forms scroll instead: their scroll area ends at the top of the keyboard.
  const visibleBottom =
    keyboardTop === null ? STAGE_H : Math.min(STAGE_H, Math.max(240, (keyboardTop - stageTop) / scale));

  const signUpW = measureCinzel('Sign up?', LINK_SIZE, LINK_SIZE * 0.04);
  // Back from B to A (spec 11.9, "Going back"): a swipe in from the left edge of the screen, the
  // Android back button, or the browser's back button.
  useEffect(() => {
    if (screen !== 'B') return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      goBack();
      return true;
    });
    let onPop: (() => void) | null = null;
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.history.pushState({ grove: 'sign-in' }, '');
      onPop = () => goBack();
      window.addEventListener('popstate', onPop);
    }
    return () => {
      sub.remove();
      if (onPop) window.removeEventListener('popstate', onPop);
    };
  }, [screen, goBack]);
  const goBackRef = useRef(goBack);
  goBackRef.current = goBack;
  const edgeSwipe = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => g.x0 < 28 && g.dx > 12 && Math.abs(g.dy) < Math.abs(g.dx),
      onPanResponderRelease: (_e, g) => {
        if (g.dx > 70) goBackRef.current();
      },
    }),
  ).current;

  const hiddenA = screen !== 'A';
  const hiddenB = screen !== 'B';
  // On the web a "box-none" view turns touches back on for its children, so every pass-through
  // view inside a hidden screen or page must say "none" too, or its links catch taps meant for another.
  const onSignInPage = !hiddenB && page === 'signin';
  const onSignUpPage = !hiddenB && page === 'signup';
  const onCodePage = !hiddenB && page === 'code';
  const onResetPage = !hiddenB && page === 'reset';
  const onResetCodePage = !hiddenB && page === 'resetcode';
  const touchSignIn = onSignInPage ? 'box-none' : 'none';
  const tallPage = {
    fontsLoaded,
    stageWidth: STAGE_W,
    left: FORM.left,
    width: FORM.width,
    top: TALL_FORM_TOP,
    visibleBottom,
  };

  return (
    <View style={[styles.stage, { transform: [{ scale }] }]}>
      {/* Screen A: Welcome */}
      <Animated.View
        style={[StyleSheet.absoluteFill, { opacity: aOpacity, zIndex: hiddenA ? 0 : 1 }]}
        pointerEvents={hiddenA ? 'none' : 'box-none'}
        aria-hidden={hiddenA}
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
        aria-hidden={hiddenB}
        accessibilityElementsHidden={hiddenB}
        importantForAccessibility={hiddenB ? 'no-hide-descendants' : 'auto'}
        {...(hiddenB ? {} : edgeSwipe.panHandlers)}
      >
        <GardenScene view="B" animate={animate} live={liveB} />
        {/* The sign-in page */}
        <Animated.View
          style={[StyleSheet.absoluteFill, { opacity: pages.signin.opacity, transform: [{ translateY: pages.signin.y }] }]}
          pointerEvents={touchSignIn}
          aria-hidden={!onSignInPage}
          accessibilityElementsHidden={!onSignInPage}
          importantForAccessibility={onSignInPage ? 'auto' : 'no-hide-descendants'}
        >
          <View style={{ position: 'absolute', left: 0, top: -lift, width: STAGE_W, height: STAGE_H }} pointerEvents={touchSignIn}>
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
              pointerEvents={touchSignIn}
            >
              <SignInForm fontsLoaded={fontsLoaded} onNeedsCode={openCode} emailRef={signInEmail} />
            </Animated.View>

            <Animated.View style={[styles.lineRow, { top: FORGOT_TOP, opacity: forgotOpacity }]} pointerEvents={touchSignIn}>
              <Pressable accessibilityRole="button" accessibilityLabel="Forgot password?" onPress={openReset} style={styles.link}>
                <CarvedLine text="Forgot password?" size={LINK_SIZE} tone="light" fontLoaded={fontsLoaded} underline />
              </Pressable>
            </Animated.View>

            {/* The last line: "Sign in with Google" centred, carved like "Forgot password?" (owner,
                9 Dec 2026), and "Sign up?" in the bottom right corner (reference `#alt`). */}
            <Animated.View style={[styles.lastLine, { top: LAST_LINE_TOP, opacity: lastLineOpacity }]} pointerEvents={touchSignIn}>
              {googleSignInAvailable ? (
                <View style={styles.googleRow} pointerEvents={touchSignIn}>
                  <GoogleSignInLink fontLoaded={fontsLoaded} />
                </View>
              ) : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Sign up?"
                onPress={openSignUp}
                style={[styles.link, { position: 'absolute', left: STAGE_W - SIGN_UP_RIGHT - signUpW - 10, top: 0 }]}
              >
                <CarvedLine text="Sign up?" size={LINK_SIZE} tone="light" fontLoaded={fontsLoaded} underline />
              </Pressable>
            </Animated.View>
          </View>
        </Animated.View>

        {/* The sign-up page (step 4b), while it's on the stack or sinking away */}
        {isMounted('signup') ? (
          <PageLayer fx={pages.signup} active={onSignUpPage}>
            <SignUpForm
              fontsLoaded={fontsLoaded}
              stageWidth={STAGE_W}
              left={FORM.left}
              width={FORM.width}
              top={TALL_FORM_TOP}
              visibleBottom={visibleBottom}
              linkRight={SIGN_UP_RIGHT}
              onSignIn={backOne}
              onNeedsCode={openCode}
            />
          </PageLayer>
        ) : null}

        {/* The 6-digit code step (step 4c), while it's on the stack or sinking away */}
        {isMounted('code') && codeStart?.email ? (
          <PageLayer fx={pages.code} active={onCodePage}>
            <CodeForm
              key={codeStart.key}
              fontsLoaded={fontsLoaded}
              stageWidth={STAGE_W}
              left={FORM.left}
              width={FORM.width}
              top={TALL_FORM_TOP}
              visibleBottom={visibleBottom}
              email={codeStart.email}
              info={codeStart.info}
              devCode={codeStart.devCode}
              emailSent={codeStart.emailSent}
              onDifferentEmail={differentEmail}
            />
          </PageLayer>
        ) : null}

        {/* "Forgot password?" (step 4d): the email, then the code and the new password */}
        {isMounted('reset') ? (
          <PageLayer fx={pages.reset} active={onResetPage}>
            <ResetRequestForm {...tallPage} initialEmail={resetEmail} onSent={onResetSent} />
          </PageLayer>
        ) : null}
        {isMounted('resetcode') && resetStart ? (
          <PageLayer fx={pages.resetcode} active={onResetCodePage}>
            <ResetCodeForm
              key={resetStart.key}
              {...tallPage}
              email={resetStart.email}
              devCode={resetStart.devCode}
              onSinkAway={sinkAway}
            />
          </PageLayer>
        ) : null}
      </Animated.View>
    </View>
  );
});

/**
 * One page on screen B's background: it fades, moves and (on the web) blurs with its own values,
 * and is hidden from touches and screen readers while it isn't the page on show.
 */
function PageLayer({
  fx,
  active,
  children,
}: {
  fx: { opacity: Animated.Value; y: Animated.Value; blur: Animated.Value };
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        { opacity: fx.opacity, transform: [{ translateY: fx.y }] },
        !NATIVE ? ({ filter: fx.blur.interpolate({ inputRange: [0, 6], outputRange: ['blur(0px)', 'blur(6px)'] }) } as object) : null,
      ]}
      pointerEvents={active ? 'box-none' : 'none'}
      aria-hidden={!active}
      accessibilityElementsHidden={!active}
      importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
    >
      {children}
    </Animated.View>
  );
}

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
  emailRef,
}: {
  fontsLoaded: boolean;
  onNeedsCode?: (start: CodeStart) => void;
  /** Kept up to date with the email box, for "Forgot password?". */
  emailRef?: React.MutableRefObject<string>;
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
    // The messages of the old plain sign-in screen (removed 10 Dec 2026), kept word for word.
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
          if (emailRef) emailRef.current = v;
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
