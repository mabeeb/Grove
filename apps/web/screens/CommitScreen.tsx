// After the plan is made (owner's design, 29 Nov 2026): a short note says the plan has been created and
// fades away; then a coin comes out with Ayo engraved on it in light green, with a faint glow that beats now
// and then like a heart, while orchid blossoms drift down a light green board from a branch in the corner.
// Near the bottom, a light note says "Hold to commit". Pressing and holding fills the coin; letting go early
// drains it (owner decision 23 Nov 2026, confirmed 29 Nov 2026: hold, not tap). A full hold commits: the coin
// pops, a soft green spreads out and covers the screen while the coin spins, then Home. The streak goal is the
// default 4 weeks; people change it on the Progress tab. If the plan is on hold (for example "see a doctor
// first"), the top note says so and stays.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUser } from '../utils/UserContext';
import { setStreakGoal, startTracking } from '../utils/streaks';
import { OrchidBoard } from '../components/OrchidBoard';
import { radius, type, useReduceMotion, useTokens } from '../theme';

const NATIVE = Platform.OS !== 'web';
const DEFAULT_GOAL_WEEKS = 4; // changeable later on the Progress tab
const NOTE_IN_MS = 320;
const NOTE_SHOW_MS = 2200;
const NOTE_OUT_MS = 320;
const FILL_MS = 1200; // how long to hold
const DRAIN_MS = 220;
const POP_MS = 120;
const COVER_MS = 900;
const SPIN_MS = 1400;
const AFTER_MS = 1000; // time to read "Committed!" before Home
const FADE_MS = 1100; // the held coin fading away after the commit (owner's request, 29 Nov 2026)
const COIN = 248;
const SHADE = 900;
const GLOW = [120, 92, 66, 42, 20]; // faint rings, each a little wider than the coin


// A ring `extra` wider than the coin, centred on it.
const ring = (extra: number) => ({
  position: 'absolute' as const, left: -extra / 2, top: -extra / 2,
  width: COIN + extra, height: COIN + extra, borderRadius: (COIN + extra) / 2,
});

export default function CommitScreen({ navigation }: any) {
  const t = useTokens();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const { plan } = useUser();
  const ready = plan?.status === 'plan';
  const [phase, setPhase] = useState<'note' | 'coin'>('note');
  const [holding, setHolding] = useState(false);
  const [tooShort, setTooShort] = useState(false);
  const [committed, setCommitted] = useState(false);
  const [covering, setCovering] = useState(false);
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null);
  const rootRef = useRef<React.ComponentRef<typeof View>>(null);
  const holdRef = useRef<React.ComponentRef<typeof View>>(null);
  const doneRef = useRef(false);
  const note = useRef(new Animated.Value(0)).current;
  const appear = useRef(new Animated.Value(0)).current;
  const beat = useRef(new Animated.Value(0)).current;
  const fill = useRef(new Animated.Value(0)).current;
  const cover = useRef(new Animated.Value(0)).current;
  const flip = useRef(new Animated.Value(0)).current;
  const coinPop = useRef(new Animated.Value(1)).current;
  const coinFade = useRef(new Animated.Value(1)).current;
  const press = useRef(new Animated.Value(1)).current; // the coin pressing in a little while held

  const goHome = () => navigation.reset({ index: 0, routes: [{ name: 'Home' }] });

  const showCoin = () => {
    setPhase('coin');
    if (reduce) {
      appear.setValue(1);
      return;
    }
    Animated.spring(appear, { toValue: 1, friction: 7, tension: 50, useNativeDriver: NATIVE }).start();
  };

  // The note first. A ready plan's note fades away before the coin comes out; a plan on hold keeps its note.
  useEffect(() => {
    startTracking().catch(() => {});
    if (!ready) {
      Animated.timing(note, { toValue: 1, duration: reduce ? 1 : NOTE_IN_MS, useNativeDriver: NATIVE }).start(() => showCoin());
      return;
    }
    const run = Animated.sequence([
      Animated.timing(note, { toValue: 1, duration: reduce ? 1 : NOTE_IN_MS, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE }),
      Animated.delay(NOTE_SHOW_MS),
      Animated.timing(note, { toValue: 0, duration: reduce ? 1 : NOTE_OUT_MS, easing: Easing.in(Easing.cubic), useNativeDriver: NATIVE }),
    ]);
    run.start(({ finished }) => { if (finished) showCoin(); });
    return () => run.stop();
  }, []);

  // The coin's faint glow beats now and then: two soft beats, then a rest. Still when reduce motion is on.
  useEffect(() => {
    if (phase !== 'coin' || reduce || committed) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(beat, { toValue: 1, duration: 160, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE }),
      Animated.timing(beat, { toValue: 0.4, duration: 140, easing: Easing.in(Easing.quad), useNativeDriver: NATIVE }),
      Animated.timing(beat, { toValue: 0.8, duration: 160, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE }),
      Animated.timing(beat, { toValue: 0, duration: 520, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE }),
      Animated.delay(2400),
    ]));
    loop.start();
    return () => loop.stop();
  }, [phase, reduce, committed]);

  // Where the green spreads from: the middle of the coin, in this screen's coordinates.
  const measureOrigin = () => {
    const root = rootRef.current;
    const coin = holdRef.current;
    if (!root || !coin) return;
    root.measureInWindow((rx, ry) => {
      coin.measureInWindow((x, y, w, h) => {
        if (w > 0) setOrigin({ x: x - rx + w / 2, y: y - ry + h / 2 });
      });
    });
  };

  const startFlip = () => {
    flip.setValue(0);
    Animated.timing(flip, { toValue: 1, duration: SPIN_MS, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE }).start(({ finished }) => {
      if (finished && !reduce) startFlip();
    });
  };

  const finishCommit = async () => {
    await setStreakGoal(DEFAULT_GOAL_WEEKS).catch(() => {});
    setCovering(true);
    if (!reduce) startFlip();
    // The held coin fades away slowly while the spinning coin and "Committed!" take its place.
    Animated.timing(coinFade, { toValue: 0, duration: reduce ? 1 : FADE_MS, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE }).start();
    Animated.timing(cover, { toValue: 1, duration: reduce ? 1 : COVER_MS, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE })
      .start(() => { setTimeout(goHome, AFTER_MS); });
  };

  const commit = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setCommitted(true);
    setHolding(false);
    setTooShort(false);
    fill.setValue(1);
    if (reduce) {
      finishCommit();
      return;
    }
    Animated.sequence([
      Animated.timing(coinPop, { toValue: 1.06, duration: POP_MS, useNativeDriver: NATIVE }),
      Animated.timing(coinPop, { toValue: 1, duration: POP_MS, useNativeDriver: NATIVE }),
    ]).start(() => { finishCommit(); });
  };

  // Finger down: fill from wherever the coin is now. Finger up early: drain it.
  const startHold = () => {
    if (doneRef.current) return;
    measureOrigin();
    setTooShort(false);
    setHolding(true);
    Animated.spring(press, { toValue: 0.97, friction: 7, tension: 120, useNativeDriver: NATIVE }).start();
    fill.stopAnimation((now) => {
      Animated.timing(fill, { toValue: 1, duration: Math.max(1, FILL_MS * (1 - now)), easing: Easing.linear, useNativeDriver: NATIVE })
        .start(({ finished }) => { if (finished) commit(); });
    });
  };

  const stopHold = () => {
    if (doneRef.current) return;
    setHolding(false);
    Animated.spring(press, { toValue: 1, friction: 6, tension: 120, useNativeDriver: NATIVE }).start();
    fill.stopAnimation((now) => {
      if (doneRef.current || now >= 1) return;
      setTooShort(true);
      Animated.timing(fill, { toValue: 0, duration: DRAIN_MS, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE }).start();
    });
  };

  // The web handlers below are added once, so they call the latest versions through this ref.
  const hold = useRef({ startHold, stopHold });
  hold.current = { startHold, stopHold };

  // On the web, a long press is also the browser's own gesture: it selects text, opens the Copy / Select all
  // menu (laptop touchscreens, phone browsers) and then cancels the touch, which ended the hold early.
  // This screen has nothing to copy, so those gestures are turned off here, and the coin takes Space or Enter
  // held down too.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const root = rootRef.current as any;
    if (!root || typeof root.addEventListener !== 'function') return;
    const block = (e: any) => e.preventDefault();
    root.addEventListener('contextmenu', block);
    root.addEventListener('selectstart', block);
    Object.assign(root.style, { userSelect: 'none', webkitUserSelect: 'none', webkitTouchCallout: 'none', touchAction: 'none' });
    return () => {
      root.removeEventListener('contextmenu', block);
      root.removeEventListener('selectstart', block);
    };
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web' || phase !== 'coin') return;
    const node = holdRef.current as any;
    if (!node || typeof node.addEventListener !== 'function') return;
    const noGesture = (e: any) => { if (e.cancelable) e.preventDefault(); };
    const isHoldKey = (e: any) => e.key === ' ' || e.key === 'Enter';
    const keyDown = (e: any) => { if (isHoldKey(e)) { e.preventDefault(); if (!e.repeat) hold.current.startHold(); } };
    const keyUp = (e: any) => { if (isHoldKey(e)) { e.preventDefault(); hold.current.stopHold(); } };
    node.addEventListener('touchstart', noGesture, { passive: false });
    node.addEventListener('keydown', keyDown);
    node.addEventListener('keyup', keyUp);
    node.setAttribute('tabindex', '0');
    node.style.cursor = 'pointer';
    return () => {
      node.removeEventListener('touchstart', noGesture);
      node.removeEventListener('keydown', keyDown);
      node.removeEventListener('keyup', keyUp);
    };
  }, [phase]);

  const noteY = note.interpolate({ inputRange: [0, 1], outputRange: [-14, 0] });
  const coinScale = appear.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] });
  const tagOpacity = appear.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 0, 1] });
  const glowScale = beat.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] });
  const glowOpacity = beat.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] });
  const shadeOpacity = fill.interpolate({ inputRange: [0, 1], outputRange: [0, 0.3] });
  const shadeScale = fill.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] });
  const coverOpacity = cover.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] });
  const coverScale = cover.interpolate({ inputRange: [0, 1], outputRange: [1, 3.5] });
  const overlayOpacity = cover.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 1, 1] });
  const flipY = flip.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  const tagText = holding ? 'Keep holding' : tooShort ? 'Hold a little longer' : 'Hold to commit';
  const shadeAt = origin
    ? { left: origin.x - SHADE / 2, top: origin.y - SHADE / 2 }
    : { left: '50%' as const, top: '50%' as const, marginLeft: -SHADE / 2, marginTop: -SHADE / 2 };

  return (
    <View ref={rootRef} style={[styles.root, { backgroundColor: t.surface }]}>
      <OrchidBoard />

      {/* A soft green spreading out from the coin while holding, then covering the screen. */}
      <Animated.View
        pointerEvents="none"
        style={[styles.shade, shadeAt, { backgroundColor: covering ? t.primarySoft : t.mint,
          opacity: covering ? coverOpacity : shadeOpacity, transform: [{ scale: covering ? coverScale : shadeScale }] }]}
      />

      <View style={styles.center} pointerEvents="box-none">
        {phase === 'coin' && (
          <Animated.View style={{ opacity: Animated.multiply(appear, coinFade), transform: [{ scale: coinScale }] }}>
            <View style={{ width: COIN, height: COIN }}>
              {/* The faint glow: thin rings of mint, layered so it fades out smoothly, beating together. */}
              <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: glowOpacity, transform: [{ scale: glowScale }] }]}>
                {GLOW.map((extra) => <View key={extra} style={[ring(extra), { backgroundColor: t.mint, opacity: 0.06 }]} />)}
              </Animated.View>
              {/* The hold area. It keeps the touch until the finger lifts, so nothing else can end the hold. */}
              <View
                ref={holdRef}
                onStartShouldSetResponder={() => !doneRef.current}
                onMoveShouldSetResponder={() => false}
                onResponderGrant={startHold}
                onResponderRelease={stopHold}
                onResponderTerminationRequest={() => false}
                onResponderTerminate={stopHold}
                accessible
                accessibilityRole="button"
                accessibilityLabel="Press and hold the coin to commit to your plan"
                accessibilityHint="Hold for about one second"
                accessibilityState={{ disabled: committed }}
                accessibilityActions={[{ name: 'activate', label: 'Commit' }]}
                onAccessibilityAction={(e) => { if (e.nativeEvent.actionName === 'activate') commit(); }}>
                <Animated.View style={{ transform: [{ scale: Animated.multiply(coinPop, press) }] }}>
                  <Coin size={COIN} fill={fill} />
                </Animated.View>
              </View>
            </View>
          </Animated.View>
        )}
      </View>

      {/* The note near the bottom: "Hold to commit", then "Keep holding". */}
      <Animated.View pointerEvents="none" style={[styles.tagRow, { bottom: insets.bottom + 56, opacity: committed ? 0 : tagOpacity }]}>
        <View style={[styles.tag, { backgroundColor: t.surface, borderColor: t.primarySoft }]}>
          <Text selectable={false} accessibilityLiveRegion="polite" style={[type.subheading, styles.tagText, { color: t.primaryText }]}>{tagText}</Text>
        </View>
      </Animated.View>

      {/* The top note: "Your plan has been created" (fades away), or why the plan is on hold (stays). */}
      <View pointerEvents="none" style={[styles.noteRow, { top: insets.top + 24 }]}>
        <Animated.View
          accessibilityLiveRegion="polite"
          style={[styles.note, { backgroundColor: t.surface, borderColor: t.line, shadowColor: t.forest,
            opacity: note, transform: [{ translateY: noteY }] }]}>
          {ready ? (
            <View style={[styles.check, { backgroundColor: t.primarySoft }]}>
              <View style={[styles.checkMark, { borderColor: t.primary }]} />
            </View>
          ) : null}
          <View style={{ flexShrink: 1, gap: 2 }}>
            <Text selectable={false} style={[type.body, { color: t.text, fontWeight: '600' }]}>
              {ready ? 'Your plan has been created' : 'Your answers are saved.'}
            </Text>
            {!ready && plan?.message ? <Text selectable={false} style={[type.bodySmall, { color: t.text2 }]}>{plan.message}</Text> : null}
          </View>
        </Animated.View>
      </View>

      {committed && (
        <Animated.View style={[styles.overlay, { opacity: overlayOpacity }]} pointerEvents="none">
          <Animated.View style={{ transform: [{ perspective: 800 }, { rotateY: flipY }, { scale: coinPop }] }}>
            <Coin size={170} />
          </Animated.View>
          <Text selectable={false} style={[type.title, { color: t.text, textAlign: 'center', marginTop: 16 }]}>Committed!</Text>
          <Text selectable={false} style={[type.body, { color: t.text2, textAlign: 'center' }]}>I'll be cheering for you!</Text>
          <Text selectable={false} style={[type.note, { color: t.text3, textAlign: 'center', marginTop: 8 }]}>Taking you home...</Text>
        </Animated.View>
      )}
    </View>
  );
}

// The coin: Ayo engraved on a milled coin, drawn by `Design source/tools/ayo_coin.py` (the same art as the app
// icon). While held, faint mint rises inside the coin's face.
const COIN_ART = require('../assets/ayo-coin.png');
const FACE_SHARE = 880 / 1024; // the coin's face (inside the beads and lip), as a share of the picture

function Coin({ size, fill }: { size: number; fill?: Animated.Value }) {
  const face = size * FACE_SHARE;
  const fillY = fill ? fill.interpolate({ inputRange: [0, 1], outputRange: [face, 0] }) : null;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Image source={COIN_ART} style={{ width: size, height: size }} accessibilityIgnoresInvertColors />
      {fillY ? (
        <View pointerEvents="none" style={{ position: 'absolute', width: face, height: face, borderRadius: face / 2, overflow: 'hidden' }}>
          <Animated.View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: face, backgroundColor: '#6FD3A0',
            opacity: 0.25, transform: [{ translateY: fillY }] }} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  coin: { alignItems: 'center', justifyContent: 'center', shadowColor: '#0E3B2C', shadowOpacity: 0.12, shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 }, elevation: 4 },
  coinEdge: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderWidth: 1, opacity: 0.25 },
  tagRow: { position: 'absolute', left: 20, right: 20, alignItems: 'center' },
  tag: { paddingVertical: 12, paddingHorizontal: 26, borderRadius: radius.pill, borderWidth: 1 },
  tagText: { letterSpacing: 0.3 },
  shade: { position: 'absolute', width: SHADE, height: SHADE, borderRadius: SHADE / 2 },
  noteRow: { position: 'absolute', left: 20, right: 20, alignItems: 'center' },
  note: { maxWidth: 360, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 18,
    borderRadius: radius.lg, borderWidth: 1, shadowOpacity: 0.05, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  check: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  checkMark: { width: 7, height: 12, borderRightWidth: 2.5, borderBottomWidth: 2.5, transform: [{ rotate: '45deg' }], marginTop: -3 },
  overlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', gap: 4, zIndex: 2, paddingHorizontal: 24 },
});
