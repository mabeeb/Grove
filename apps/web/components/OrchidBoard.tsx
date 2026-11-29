// The orchid board (owner's design, 29 Nov 2026, first made for the commit screen): white washed with pale
// green, two soft mint clouds, an orchid branch in the top corner and white orchid blossoms and petals
// drifting down. Drawn with plain views, so it looks the same on phones and the web, with no picture files
// or extra packages. Put it first inside a screen's root view; it fills the screen and takes no touches.
// The falling stops when the phone asks for reduced motion.
import React, { useContext, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { NavigationContext } from '@react-navigation/native';
import { useReduceMotion, useTokens } from '../theme';

const NATIVE = Platform.OS !== 'web';
// The orchids: white petals with a fine green edge and a pale green lip.
const PETAL = '#FFFFFF';
const PETAL_EDGE = 'rgba(91, 156, 123, 0.35)';
const LIP = 'rgba(91, 156, 123, 0.22)';
const BRANCH = '#CFE1D6';

// True while this board's screen is the one on show. Screens left underneath in a stack, and tabs not
// chosen, stay mounted, so their flowers pause instead of all falling at once. Outside a navigator: true.
function useScreenFocused() {
  const navigation = useContext(NavigationContext);
  const [focused, setFocused] = useState(() => navigation?.isFocused?.() ?? true);
  useEffect(() => {
    if (!navigation) return;
    setFocused(navigation.isFocused());
    const offFocus = navigation.addListener('focus', () => setFocused(true));
    const offBlur = navigation.addListener('blur', () => setFocused(false));
    return () => { offFocus(); offBlur(); };
  }, [navigation]);
  return focused;
}

export function OrchidBoard() {
  const t = useTokens();
  const reduce = useReduceMotion();
  const focused = useScreenFocused();
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: t.surface }]} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: t.primarySoft, opacity: 0.55 }]} />
      <Cloud color={t.mint} style={{ top: -260, right: -280 }} />
      <Cloud color={t.mint} style={{ bottom: -300, left: -300 }} />
      <OrchidBranch />
      <FallingOrchids still={reduce || !focused} />
    </View>
  );
}

// A soft cloud of colour: circles inside circles, each faint, so the edge fades instead of ending in a line.
function Cloud({ color, style }: { color: string; style: object }) {
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', width: 600, height: 600 }, style]}>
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
    // Carry on from where each flower stopped (a page coming back into view doesn't restart the fall).
    values.forEach((v, i) => v.stopAnimation((now) => { if (!stopped) run(v, FALLERS[i].ms, now >= 1 ? 0 : now); }));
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
