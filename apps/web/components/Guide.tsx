// Ayo, the guide: an African grey parrot (working name; owner decision, 23 Nov 2026) who asks the
// questions and reacts to the answers. Drawn with plain Views and animated with React Native's
// Animated, so it needs no download, works offline, and stays still when "reduce motion" is on.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import { useReduceMotion, useTokens, type } from '../theme';

export type Mood = 'idle' | 'talk' | 'nod' | 'hop' | 'think' | 'care' | 'cheer' | 'serious';

const NATIVE = Platform.OS !== 'web';

function to(value: Animated.Value, toValue: number, duration: number) {
  return Animated.timing(value, { toValue, duration, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE });
}

// `engrave`: draw Ayo as a one-colour engraving (lines in `line`, shapes filled with the surface's own `face`
// colour and `tint`), as on the commit screen's coin (owner's design, 29 Nov 2026). Without it, Ayo is in colour.
export function Ayo({ mood = 'idle', size = 84, engrave }: {
  mood?: Mood; size?: number; engrave?: { line: string; face: string; tint: string };
}) {
  const t = useTokens();
  const reduce = useReduceMotion();
  const bob = useRef(new Animated.Value(0)).current;
  const hop = useRef(new Animated.Value(0)).current;
  const head = useRef(new Animated.Value(0)).current;
  const jaw = useRef(new Animated.Value(0)).current;
  const blink = useRef(new Animated.Value(1)).current;
  const wing = useRef(new Animated.Value(0)).current;
  const k = size / 100;
  const c = engrave
    ? { tail: engrave.face, feather: engrave.face, featherLight: engrave.tint, featherDark: engrave.tint, beak: engrave.line,
        face: engrave.face, band: engrave.line, eye: engrave.face, pupil: engrave.line }
    : { tail: t.tail, feather: t.feather, featherLight: t.featherLight, featherDark: t.featherDark,
        beak: t.beak, face: t.face, band: t.primary, eye: t.eye, pupil: t.pupil };
  // An engraving's outline, on the shapes that need one; nothing extra when Ayo is in colour.
  const ln = engrave ? { borderWidth: Math.max(1, size / 70), borderColor: engrave.line } : {};

  // Always: a gentle bob and a blink every few seconds (not during a serious answer).
  useEffect(() => {
    if (reduce || mood === 'serious') {
      bob.setValue(0);
      blink.setValue(1);
      return;
    }
    const b = Animated.loop(Animated.sequence([to(bob, -2, 1600), to(bob, 0, 1600)]));
    const e = Animated.loop(Animated.sequence([Animated.delay(3800), to(blink, 0.12, 90), to(blink, 1, 90)]));
    b.start();
    e.start();
    return () => {
      b.stop();
      e.stop();
    };
  }, [reduce, mood]);

  // The mood: talking, nodding, hopping, thinking, caring, cheering or serious.
  useEffect(() => {
    const headTarget = mood === 'think' ? -10 : mood === 'care' ? 8 : 0;
    const wingTarget = mood === 'cheer' ? 1 : 0;
    jaw.setValue(0);
    hop.setValue(0);
    if (reduce) {
      head.setValue(headTarget);
      wing.setValue(wingTarget);
      return;
    }
    const parts: Animated.CompositeAnimation[] = [to(wing, wingTarget, 250)];
    if (mood === 'nod') {
      parts.push(Animated.sequence([to(head, 14, 170), to(head, 0, 170), to(head, 14, 170), to(head, 0, 170)]));
    } else {
      parts.push(to(head, headTarget, 250));
    }
    if (mood === 'talk') {
      parts.push(Animated.loop(Animated.sequence([to(jaw, 1, 110), to(jaw, 0, 110)])));
    }
    if (mood === 'hop' || mood === 'cheer') {
      const jumps = mood === 'cheer' ? 3 : 2;
      const seq: Animated.CompositeAnimation[] = [];
      for (let i = 0; i < jumps; i++) seq.push(to(hop, -10, 170), to(hop, 0, 170));
      parts.push(Animated.sequence(seq));
    }
    const all = Animated.parallel(parts);
    all.start();
    return () => all.stop();
  }, [mood, reduce]);

  const u = (n: number) => n * k;
  const rot = (v: Animated.Value, range: [number, number], deg: [string, string]) =>
    v.interpolate({ inputRange: range, outputRange: deg });
  const showBrow = mood === 'care' || mood === 'serious';

  return (
    <View style={{ width: size, height: size }} accessible={false} importantForAccessibility="no-hide-descendants">
      <Animated.View style={{ width: size, height: size, transform: [{ translateY: Animated.add(bob, hop) }] }}>
        {/* tail */}
        <View style={{ position: 'absolute', left: u(22), top: u(78), width: u(14), height: u(26), borderRadius: u(6),
          backgroundColor: c.tail, ...ln, transform: [{ rotate: '28deg' }] }} />
        {/* body and belly */}
        <View style={{ position: 'absolute', left: u(30), top: u(46), width: u(50), height: u(54), borderRadius: u(26), backgroundColor: c.feather, ...ln }} />
        <View style={{ position: 'absolute', left: u(43), top: u(60), width: u(30), height: u(36), borderRadius: u(15), backgroundColor: c.featherLight, ...ln }} />
        {/* wing */}
        <Animated.View style={{ position: 'absolute', left: u(26), top: u(54), width: u(22), height: u(38), borderRadius: u(12),
          backgroundColor: c.featherDark, ...ln, transform: [{ rotate: rot(wing, [0, 1], ['12deg', '-55deg']) }] }} />
        {/* feet */}
        <View style={{ position: 'absolute', left: u(46), top: u(97), width: u(3), height: u(6), borderRadius: u(2), backgroundColor: c.beak }} />
        <View style={{ position: 'absolute', left: u(60), top: u(97), width: u(3), height: u(6), borderRadius: u(2), backgroundColor: c.beak }} />
        {/* head */}
        <Animated.View style={{ position: 'absolute', left: u(38), top: u(4), width: u(58), height: u(48),
          transform: [{ rotate: rot(head, [-30, 30], ['-30deg', '30deg']) }] }}>
          <View style={{ position: 'absolute', left: 0, top: 0, width: u(46), height: u(46), borderRadius: u(23),
            backgroundColor: c.feather, ...ln, overflow: 'hidden' }}>
            <View style={{ position: 'absolute', left: u(20), top: u(10), width: u(24), height: u(30), borderRadius: u(12), backgroundColor: c.face, ...ln }} />
            <View style={{ position: 'absolute', left: u(-4), top: u(5), width: u(54), height: u(7), backgroundColor: c.band,
              transform: [{ rotate: '-8deg' }] }} />
          </View>
          <View style={{ position: 'absolute', left: u(25), top: u(12), width: u(13), height: u(3), borderRadius: u(2),
            backgroundColor: c.beak, opacity: showBrow ? 1 : 0, transform: [{ rotate: mood === 'serious' ? '0deg' : '-12deg' }] }} />
          <Animated.View style={{ position: 'absolute', left: u(26), top: u(16), width: u(11), height: u(11), borderRadius: u(6),
            backgroundColor: c.eye, ...ln, transform: [{ scaleY: blink }] }}>
            <View style={{ position: 'absolute', left: u(mood === 'think' ? 5 : 4.5), top: u(mood === 'think' ? 1.5 : 3),
              width: u(5), height: u(5), borderRadius: u(3), backgroundColor: c.pupil }} />
          </Animated.View>
          <View style={{ position: 'absolute', left: u(41), top: u(19), width: u(15), height: u(12), backgroundColor: c.beak,
            borderTopRightRadius: u(12), borderBottomRightRadius: u(10), borderTopLeftRadius: u(2), borderBottomLeftRadius: u(6) }} />
          <Animated.View style={{ position: 'absolute', left: u(41), top: u(28), width: u(9), height: u(6), borderRadius: u(3),
            backgroundColor: c.beak, transform: [{ rotate: rot(jaw, [0, 1], ['0deg', '20deg']) }] }} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

// The speech bubble: the question types in while Ayo talks, unless reduce motion is on.
// Screen readers always get the whole text at once.
export function Speech({ text, sub, onTyping, center }: {
  text: string; sub?: string; onTyping?: (typing: boolean) => void; center?: boolean;
}) {
  const t = useTokens();
  const reduce = useReduceMotion();
  const [shown, setShown] = useState(reduce ? text.length : 0);
  useEffect(() => {
    if (reduce) {
      setShown(text.length);
      onTyping?.(false);
      return;
    }
    setShown(0);
    onTyping?.(true);
    let n = 0;
    const timer = setInterval(() => {
      n += 2;
      setShown(n);
      if (n >= text.length) {
        clearInterval(timer);
        onTyping?.(false);
      }
    }, 22);
    return () => clearInterval(timer);
  }, [text, reduce]);
  const done = shown >= text.length;
  return (
    <View
      style={[styles.bubble, { backgroundColor: t.surface, shadowColor: t.forest }, center ? styles.bubbleCenter : styles.bubbleRow]}
      accessible
      accessibilityLiveRegion="polite"
      accessibilityLabel={sub ? `${text} ${sub}` : text}>
      <Text style={[type.body, { color: t.text }, center && { textAlign: 'center' }]}>{text.slice(0, shown)}</Text>
      {sub && done ? <Text style={[type.note, { color: t.text3, marginTop: 4 }, center && { textAlign: 'center' }]}>{sub}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Ayo's bubble: white on paper, the tail corner at the bottom-left, the one soft shadow in the app.
  bubble: { borderRadius: 20, borderBottomLeftRadius: 6, paddingVertical: 14, paddingHorizontal: 16, minHeight: 52,
    shadowOpacity: 0.08, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  bubbleRow: { flex: 1 },
  // Centred under a big Ayo: sized by its text (on the web, flex 0 would collapse it to its min height).
  bubbleCenter: { borderBottomLeftRadius: 20, maxWidth: 320, alignSelf: 'center' },
});
