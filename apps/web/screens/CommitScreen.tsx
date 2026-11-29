// After the plan is made (owner's design, 29 Nov 2026): a short note says the plan has been created and
// fades away; then a coin comes out with Ayo engraved on it in light green, with a faint glow that beats now
// and then like a heart, while orchid blossoms drift down a light green board from a branch in the corner.
// Near the bottom, a light note says "Hold to commit". Pressing and holding fills the coin; letting go early
// drains it (owner decision 23 Nov 2026, confirmed 29 Nov 2026: hold, not tap). A full hold commits: the coin
// pops, a soft green spreads out and covers the screen while the coin spins, then Home. The streak goal is the
// default 4 weeks; people change it on the Progress tab. If the plan is on hold (for example "see a doctor
// first"), the top note says so and stays.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUser } from '../utils/UserContext';
import { setStreakGoal, startTracking } from '../utils/streaks';
import { Ayo } from '../components/Guide';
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
const COIN = 196;
const SHADE = 900;
const GLOW = [120, 92, 66, 42, 20]; // faint rings, each a little wider than the coin

// The coin's own light greens (owner's design: "engraved in light green, dark enough to show on the coin").
const COIN_RIM = '#DCEBE2';
const COIN_FACE = '#F6FAF7';
const ENGRAVE = { line: '#5B9C7B', face: COIN_FACE, tint: '#E5F0E9' };
// The orchids: white petals with a fine green edge and a pale green lip.
const PETAL = '#FFFFFF';
const PETAL_EDGE = 'rgba(91, 156, 123, 0.35)';
const LIP = 'rgba(91, 156, 123, 0.22)';
const BRANCH = '#CFE1D6';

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
    fill.stopAnimation((now) => {
      Animated.timing(fill, { toValue: 1, duration: Math.max(1, FILL_MS * (1 - now)), easing: Easing.linear, useNativeDriver: NATIVE })
        .start(({ finished }) => { if (finished) commit(); });
    });
  };

  const stopHold = () => {
    if (doneRef.current) return;
    setHolding(false);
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
      {/* The board: white washed with pale green, two soft mint clouds, and orchids falling from a branch. */}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: t.primarySoft, opacity: 0.55 }]} />
      <Cloud color={t.mint} style={{ top: -260, right: -280 }} />
      <Cloud color={t.mint} style={{ bottom: -300, left: -300 }} />
      <OrchidBranch />
      <FallingOrchids still={reduce} />

      {/* A soft green spreading out from the coin while holding, then covering the screen. */}
      <Animated.View
        pointerEvents="none"
        style={[styles.shade, shadeAt, { backgroundColor: covering ? t.primarySoft : t.mint,
          opacity: covering ? coverOpacity : shadeOpacity, transform: [{ scale: covering ? coverScale : shadeScale }] }]}
      />

      <View style={styles.center} pointerEvents="box-none">
        {phase === 'coin' && (
          <Animated.View style={{ opacity: appear, transform: [{ scale: coinScale }] }}>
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
                <Animated.View style={{ transform: [{ scale: coinPop }] }}>
                  <Coin size={COIN} fill={fill} holding={holding} />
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
            <Coin size={150} />
          </Animated.View>
          <Text selectable={false} style={[type.title, { color: t.text, textAlign: 'center', marginTop: 16 }]}>Committed!</Text>
          <Text selectable={false} style={[type.body, { color: t.text2, textAlign: 'center' }]}>I'll be cheering for you!</Text>
          <Text selectable={false} style={[type.note, { color: t.text3, textAlign: 'center', marginTop: 8 }]}>Taking you home...</Text>
        </Animated.View>
      )}
    </View>
  );
}

// The coin: a raised rim, a beaded edge, a soft sheen, and Ayo engraved in light green. `fill` (when held)
// rises inside the face in faint mint.
function Coin({ size, fill, holding }: { size: number; fill?: Animated.Value; holding?: boolean }) {
  const face = size - 18;
  const beadR = face / 2 - 8;
  const beads = useMemo(() => Array.from({ length: 56 }, (_, i) => {
    const a = (i / 56) * Math.PI * 2;
    return { key: i, left: face / 2 + Math.sin(a) * beadR - 1.5, top: face / 2 - Math.cos(a) * beadR - 1.5 };
  }), [face, beadR]);
  const fillY = fill ? fill.interpolate({ inputRange: [0, 1], outputRange: [face, 0] }) : null;
  return (
    <View style={[styles.coin, { width: size, height: size, borderRadius: size / 2, backgroundColor: COIN_RIM }]}>
      <View pointerEvents="none" style={[styles.coinEdge, { borderRadius: size / 2, borderColor: ENGRAVE.line }]} />
      <View style={{ width: face, height: face, borderRadius: face / 2, backgroundColor: COIN_FACE, overflow: 'hidden',
        alignItems: 'center', justifyContent: 'center' }}>
        {/* the sheen: light from the top left, a touch of shade to the bottom right */}
        <View pointerEvents="none" style={{ position: 'absolute', left: -face * 0.25, top: -face * 0.35, width: face, height: face,
          borderRadius: face / 2, backgroundColor: '#FFFFFF', opacity: 0.7 }} />
        <View pointerEvents="none" style={{ position: 'absolute', left: face * 0.3, top: face * 0.35, width: face, height: face,
          borderRadius: face / 2, backgroundColor: ENGRAVE.line, opacity: 0.04 }} />
        {fillY ? (
          <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: face,
            backgroundColor: '#6FD3A0', opacity: 0.22, transform: [{ translateY: fillY }] }} />
        ) : null}
        {beads.map((b) => (
          <View key={b.key} pointerEvents="none" style={{ position: 'absolute', left: b.left, top: b.top, width: 3, height: 3,
            borderRadius: 1.5, backgroundColor: ENGRAVE.line, opacity: 0.35 }} />
        ))}
        <View pointerEvents="none" style={{ position: 'absolute', top: 16, left: 16, right: 16, bottom: 16, borderRadius: (face - 32) / 2,
          borderWidth: 1, borderColor: ENGRAVE.line, opacity: 0.3 }} />
        {/* Ayo's drawing leans right (the beak), so nudge it back to the middle. */}
        <View pointerEvents="none" style={{ transform: [{ translateX: -size * 0.04 }] }}>
          <Ayo mood={holding ? 'hop' : 'idle'} size={size * 0.58} engrave={ENGRAVE} />
        </View>
      </View>
    </View>
  );
}

// A soft cloud of colour: circles inside circles, each faint, so the edge fades instead of ending in a line.
function Cloud({ color, style }: { color: string; style: object }) {
  return (
    <View pointerEvents="none" style={[styles.cloud, style]}>
      {[600, 500, 400, 300, 200].map((d) => (
        <View key={d} style={{ position: 'absolute', left: (600 - d) / 2, top: (600 - d) / 2, width: d, height: d, borderRadius: d / 2,
          backgroundColor: color, opacity: 0.035 }} />
      ))}
    </View>
  );
}

// One orchid blossom, `s` px across: an upper sepal, two lower sepals, two broad petals and a small lip.
function Orchid({ s }: { s: number }) {
  const part = (angle: number, r: number, w: number, h: number, color: string, edge: boolean) => {
    const a = (angle * Math.PI) / 180;
    return (
      <View key={`${angle}-${w}`} style={{ position: 'absolute', left: s / 2 + Math.sin(a) * r * s - (w * s) / 2,
        top: s / 2 - Math.cos(a) * r * s - (h * s) / 2, width: w * s, height: h * s, borderRadius: (w * s) / 2,
        backgroundColor: color, borderWidth: edge ? 1 : 0, borderColor: PETAL_EDGE, transform: [{ rotate: `${angle}deg` }] }} />
    );
  };
  return (
    <View style={{ width: s, height: s }}>
      {part(125, 0.24, 0.22, 0.42, PETAL, true)}
      {part(235, 0.24, 0.22, 0.42, PETAL, true)}
      {part(0, 0.25, 0.24, 0.44, PETAL, true)}
      {part(68, 0.2, 0.34, 0.4, PETAL, true)}
      {part(292, 0.2, 0.34, 0.4, PETAL, true)}
      {part(180, 0.14, 0.24, 0.22, LIP, false)}
      <View style={{ position: 'absolute', left: s * 0.46, top: s * 0.44, width: s * 0.08, height: s * 0.1, borderRadius: s * 0.04,
        backgroundColor: PETAL_EDGE }} />
    </View>
  );
}

// A single loose petal, drifting on its own.
function Petal({ s }: { s: number }) {
  return <View style={{ width: s * 0.55, height: s, borderRadius: s * 0.3, backgroundColor: PETAL, borderWidth: 1, borderColor: PETAL_EDGE }} />;
}

// The branch the orchids fall from: a pale curved stem across the top right corner, with blossoms on it.
const OrchidBranch = React.memo(function OrchidBranch() {
  const { width } = useWindowDimensions();
  const right = width;
  const segs = [
    { left: right - 150, top: 26, w: 170, turn: -14 },
    { left: right - 250, top: 58, w: 112, turn: -28 },
    { left: right - 312, top: 100, w: 74, turn: -48 },
  ];
  const blooms = [
    { left: right - 120, top: 6, s: 40, turn: 10 },
    { left: right - 196, top: 34, s: 36, turn: -16 },
    { left: right - 268, top: 70, s: 32, turn: 22 },
    { left: right - 60, top: 34, s: 30, turn: -8 },
  ];
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {segs.map((g, i) => (
        <View key={i} style={{ position: 'absolute', left: g.left, top: g.top, width: g.w, height: 4, borderRadius: 2,
          backgroundColor: BRANCH, transform: [{ rotate: `${g.turn}deg` }] }} />
      ))}
      {blooms.map((b, i) => (
        <View key={i} style={{ position: 'absolute', left: b.left, top: b.top, transform: [{ rotate: `${b.turn}deg` }] }}>
          <Orchid s={b.s} />
        </View>
      ))}
    </View>
  );
});

// Orchids and loose petals drifting down the board, each at its own pace, swaying a little and turning.
// A fixed set (no randomness), so the scene is the same each time. Still when reduce motion is on.
const FALLERS = [
  { x: 0.08, s: 34, ms: 16000, phase: 0.1, sway: 16, spin: 120, petal: false },
  { x: 0.3, s: 26, ms: 19000, phase: 0.55, sway: 12, spin: -90, petal: false },
  { x: 0.52, s: 38, ms: 17500, phase: 0.8, sway: 18, spin: 140, petal: false },
  { x: 0.74, s: 30, ms: 15000, phase: 0.35, sway: 14, spin: -110, petal: false },
  { x: 0.9, s: 24, ms: 20000, phase: 0.65, sway: 10, spin: 80, petal: false },
  { x: 0.18, s: 18, ms: 13000, phase: 0.45, sway: 20, spin: 200, petal: true },
  { x: 0.42, s: 16, ms: 14500, phase: 0.05, sway: 22, spin: -220, petal: true },
  { x: 0.64, s: 20, ms: 12500, phase: 0.7, sway: 18, spin: 180, petal: true },
  { x: 0.84, s: 16, ms: 13800, phase: 0.25, sway: 20, spin: -160, petal: true },
  { x: 0.6, s: 22, ms: 18500, phase: 0.95, sway: 12, spin: 100, petal: false },
];

const FallingOrchids = React.memo(function FallingOrchids({ still }: { still: boolean }) {
  const { width, height } = useWindowDimensions();
  const values = useRef(FALLERS.map((f) => new Animated.Value(f.phase))).current;
  useEffect(() => {
    if (still) return;
    let stopped = false;
    const run = (v: Animated.Value, ms: number, from: number) => {
      v.setValue(from);
      Animated.timing(v, { toValue: 1, duration: ms * (1 - from), easing: Easing.linear, useNativeDriver: NATIVE }).start(({ finished }) => {
        if (finished && !stopped) run(v, ms, 0);
      });
    };
    values.forEach((v, i) => run(v, FALLERS[i].ms, FALLERS[i].phase));
    return () => {
      stopped = true;
      values.forEach((v) => v.stopAnimation());
    };
  }, [still]);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {FALLERS.map((f, i) => {
        const v = values[i];
        const y = v.interpolate({ inputRange: [0, 1], outputRange: [-60, height + 60] });
        const x = v.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, f.sway, 0, -f.sway, 0] });
        const turn = v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${f.spin}deg`] });
        return (
          <Animated.View key={i} style={{ position: 'absolute', left: f.x * width, top: 0, opacity: 0.9,
            transform: [{ translateY: y }, { translateX: x }, { rotate: turn }] }}>
            {f.petal ? <Petal s={f.s} /> : <Orchid s={f.s} />}
          </Animated.View>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  cloud: { position: 'absolute', width: 600, height: 600 },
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
