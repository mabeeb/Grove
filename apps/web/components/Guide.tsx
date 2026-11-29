// Ayo, the guide: an African grey parrot (working name; owner decision, 23 Nov 2026) who asks the
// questions and reacts to the answers. Since 29 Nov 2026 (owner's request: the detailed Ayo everywhere,
// beak and eyes still moving) he is seven picture layers drawn by `Design source/tools/ayo_parts.py`,
// stacked on one frame and moved with React Native's Animated round his joints. Bundled with the app, so
// he works offline, and he stays still when "reduce motion" is on.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, StyleSheet, Text, View } from 'react-native';
import { useReduceMotion, useTokens, type } from '../theme';

export type Mood = 'idle' | 'talk' | 'nod' | 'hop' | 'think' | 'care' | 'cheer' | 'serious';

const NATIVE = Platform.OS !== 'web';

function to(value: Animated.Value, toValue: number, duration: number) {
  return Animated.timing(value, { toValue, duration, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE });
}

// Ayo's picture layers and the joints they turn round (in the parts' 1000 x 1000 frame), from
// `Design source/tools/ayo_parts.py`: run it again after changing his drawing, and copy its printed pivots here.
const AYO = {
  base: require('../assets/ayo/base.png'),
  wing: require('../assets/ayo/wing.png'),
  head: require('../assets/ayo/head.png'),
  jaw: require('../assets/ayo/jaw.png'),
  eye: require('../assets/ayo/eye.png'),
  pupil: require('../assets/ayo/pupil.png'),
  brow: require('../assets/ayo/brow.png'),
};
const PIVOT: Record<'neck' | 'hinge' | 'eye' | 'shoulder', [number, number]> = {
  neck: [494, 271],
  hinge: [615.5, 190],
  eye: [567.5, 148],
  shoulder: [399.5, 301],
};

export function Ayo({ mood = 'idle', size = 84 }: { mood?: Mood; size?: number }) {
  const reduce = useReduceMotion();
  const bob = useRef(new Animated.Value(0)).current;
  const hop = useRef(new Animated.Value(0)).current;
  const head = useRef(new Animated.Value(0)).current;
  const jaw = useRef(new Animated.Value(0)).current;
  const blink = useRef(new Animated.Value(1)).current;
  const wing = useRef(new Animated.Value(0)).current;
  const k = size / 1000; // the parts' frame is 1000 x 1000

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

  const rot = (v: Animated.Value, range: [number, number], deg: [string, string]) =>
    v.interpolate({ inputRange: range, outputRange: deg });
  const showBrow = mood === 'care' || mood === 'serious';
  // Turn (or squash) a layer round one of Ayo's joints instead of round the middle of the frame.
  const around = (p: [number, number], moves: any[]) => {
    const dx = (p[0] - 500) * k;
    const dy = (p[1] - 500) * k;
    return [{ translateX: dx }, { translateY: dy }, ...moves, { translateX: -dx }, { translateY: -dy }];
  };
  const full = { position: 'absolute' as const, left: 0, top: 0, width: size, height: size };
  const lift = Animated.multiply(Animated.add(bob, hop), size / 100);
  const look = mood === 'think' ? { x: 4 * k * 1.5, y: -7 * k * 1.5 } : { x: 0, y: 0 };

  return (
    <View style={{ width: size, height: size }} accessible={false} importantForAccessibility="no-hide-descendants">
      <Animated.View style={{ width: size, height: size, transform: [{ translateY: lift }] }}>
        <Image source={AYO.base} style={full} />
        <Animated.Image source={AYO.wing} style={[full, { transform: around(PIVOT.shoulder, [{ rotate: rot(wing, [0, 1], ['0deg', '28deg']) }]) }]} />
        <Animated.View style={[full, { transform: around(PIVOT.neck, [{ rotate: rot(head, [-30, 30], ['-30deg', '30deg']) }]) }]}>
          <Animated.Image source={AYO.jaw} style={[full, { transform: around(PIVOT.hinge, [{ rotate: rot(jaw, [0, 1], ['0deg', '18deg']) }]) }]} />
          <Image source={AYO.head} style={full} />
          <Animated.View style={[full, { transform: around(PIVOT.eye, [{ scaleY: blink }]) }]}>
            <Image source={AYO.eye} style={full} />
            <Image source={AYO.pupil} style={[full, { transform: [{ translateX: look.x }, { translateY: look.y }] }]} />
          </Animated.View>
          <Image source={AYO.brow} style={[full, { opacity: showBrow ? 1 : 0,
            transform: around(PIVOT.eye, [{ rotate: mood === 'serious' ? '6deg' : '-8deg' }, { translateY: mood === 'serious' ? 3 * k * 1.5 : 0 }]) }]} />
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
