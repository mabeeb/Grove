import React, { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Animated, AppState, Image, type ImageSourcePropType } from 'react-native';
import { Director, EASE, NATIVE, rnd, ri } from './motion';

/**
 * The leaves on the tree, and how they fall (spec 11.5 and 11.13).
 *
 * Owner, 9 Dec 2026, in turn: leaves fall "at random position", in runs like "3 ... in one second ...
 * the next one ... just one and the next ... two", "naturally like a leaf falling off a tree"; then
 * "make it to be only leaves on the tree that falls, not that they just appear from thin air".
 *
 * So every falling leaf is a leaf you can already see on the tree. Each tree carries a fixed set of
 * leaves: the ones cut out of the scene picture, put back where they were, plus extra leaves placed in
 * leafy spots of the crown (chosen once, with a fixed seed, and checked on the scene picture on
 * 9 Dec 2026). A random one of them lets go: it trembles, then drifts down like a real leaf, settles
 * in the grass, rests and fades. Its place on the tree stays empty for a while (15 to 28 s), then a
 * new leaf grows there slowly (10 s), small at first, so the tree never runs out.
 *
 * Nothing here renders again while a leaf moves (that made leaves flicker on the iPhone); each leaf
 * is one native animation from letting go to fading.
 */

const STAGE_H = 812;

export type LeafView = 'A' | 'B';

// The leaves cut out of each scene: x, y (top left) and w in points (manifest.json, leafCutouts_pt);
// ratio = height / width of each PNG.
const CUTOUTS: Record<LeafView, { src: ImageSourcePropType; x: number; y: number; w: number; ratio: number }[]> = {
  A: [
    { src: require('../../assets/welcome/leaf-cutout-A-1-toned.png'), x: 221, y: 286.5, w: 29, ratio: 0.9293 },
    { src: require('../../assets/welcome/leaf-cutout-A-2-toned.png'), x: 255.5, y: 275, w: 15.5, ratio: 1.0058 },
    { src: require('../../assets/welcome/leaf-cutout-A-3-toned.png'), x: 134.5, y: 144, w: 45.5, ratio: 1.0783 },
    { src: require('../../assets/welcome/leaf-cutout-A-4-toned.png'), x: 154.5, y: 116.5, w: 40.5, ratio: 1.2165 },
  ],
  B: [
    { src: require('../../assets/welcome/leaf-cutout-B-1-toned.png'), x: 246, y: 148, w: 28.5, ratio: 0.9293 },
    { src: require('../../assets/welcome/leaf-cutout-B-2-toned.png'), x: 283.5, y: 227.5, w: 30.5, ratio: 1.0058 },
    { src: require('../../assets/welcome/leaf-cutout-B-3-toned.png'), x: 245.5, y: 239.5, w: 34, ratio: 1.0783 },
    { src: require('../../assets/welcome/leaf-cutout-B-4-toned.png'), x: 69.5, y: 97.5, w: 29, ratio: 1.2165 },
    { src: require('../../assets/welcome/leaf-cutout-B-5-toned.png'), x: 106, y: 123, w: 34, ratio: 0.9813 },
    { src: require('../../assets/welcome/leaf-cutout-B-6-toned.png'), x: 182.5, y: 303.5, w: 25, ratio: 0.984 },
  ],
};

// The extra leaves: [centre x, centre y, width, tilt in degrees, mirrored (1/0), which cut-out
// drawing of the same scene]. Picked from the leafy, dark parts of each crown, at least 26 points
// apart (screen B's kept off the trunk).
const EXTRA: Record<LeafView, [number, number, number, number, number, number][]> = {
  A: [[212.5, 280.5, 20.1, 24, 0, 3], [119.7, 120.3, 23.8, -20, 1, 3], [51.7, 103.7, 23.9, -33, 0, 3], [237.1, 183.3, 22.8, 1, 0, 2], [176, 244.9, 18.3, 17, 1, 1], [327.4, 246, 19.1, 13, 0, 3], [25.5, 49.2, 22.9, -12, 1, 0], [285.2, 208.8, 19, 2, 1, 2], [226.5, 116.8, 20.5, 18, 1, 2], [313.3, 147.2, 17.7, -35, 0, 2], [252.1, 253.5, 17.8, -20, 0, 1], [195.4, 316.3, 24.4, -31, 1, 2], [124.1, 163.3, 23.2, 25, 0, 3], [140.9, 65.4, 19, -29, 0, 2], [271, 316.7, 17.3, 19, 1, 1], [108.9, 65.5, 16, 16, 1, 3], [77.8, 33.6, 21.7, -26, 0, 3], [127.6, 195.3, 20.9, -6, 1, 3]],
  B: [[166.4, 61.4, 22.3, -2, 0, 0], [256.5, 83.9, 22.1, -16, 0, 0], [200.3, 65.3, 21.6, 4, 1, 2], [140.5, 187.7, 17, 33, 1, 4], [161, 157.1, 18.5, 9, 1, 1], [163.5, 220.9, 21.3, -3, 0, 4], [143.2, 297.1, 22.4, -31, 1, 2], [131.3, 69.8, 22.4, -10, 0, 2], [219.7, 261.4, 24.5, -7, 0, 4], [208.8, 109.7, 20.7, -19, 1, 0]],
};

interface Spot {
  src: ImageSourcePropType;
  cx: number;
  cy: number;
  w: number;
  h: number;
  rot: number;
  flip: boolean;
}

const SPOTS: Record<LeafView, Spot[]> = {
  A: spotsFor('A'),
  B: spotsFor('B'),
};

function spotsFor(view: LeafView): Spot[] {
  const cut = CUTOUTS[view].map((c) => ({
    src: c.src,
    cx: c.x + c.w / 2,
    cy: c.y + (c.w * c.ratio) / 2,
    w: c.w,
    h: c.w * c.ratio,
    rot: 0,
    flip: false,
  }));
  const extra = EXTRA[view].map(([cx, cy, w, rot, flip, k]) => {
    const c = CUTOUTS[view][k];
    return { src: c.src, cx, cy, w, h: w * c.ratio, rot, flip: flip === 1 };
  });
  return [...cut, ...extra];
}

const box = (s: Spot) => ({ position: 'absolute' as const, left: s.cx - s.w / 2, top: s.cy - s.h / 2, width: s.w, height: s.h });

/** All the leaves on the tree, still (calm mode, or while the screen is hidden). */
export function StillTreeLeaves({ view }: { view: LeafView }) {
  return (
    <>
      {SPOTS[view].map((s, i) => (
        <Image
          key={i}
          source={s.src}
          style={[box(s), { transform: [{ rotate: `${s.rot}deg` }, { scaleX: s.flip ? -1 : 1 }] }]}
        />
      ))}
    </>
  );
}

interface LeafHandle {
  fall: (gust: number) => void;
}

/** The leaves on the tree, some letting go, in runs of 3, 1 and 2. */
export function LivingTreeLeaves({ view }: { view: LeafView }) {
  const spots = SPOTS[view];
  const leaves = useRef<(LeafHandle | null)[]>([]);
  const ready = useRef<boolean[]>(spots.map(() => true));
  const onReady = useCallback((i: number) => {
    ready.current[i] = true;
  }, []);

  useEffect(() => {
    const d = new Director();
    let appActive = AppState.currentState === 'active';
    const sub = AppState.addEventListener('change', (s) => {
      appActive = s === 'active';
    });
    const drop = (gust: number) => {
      const free = ready.current.map((r, i) => (r ? i : -1)).filter((i) => i >= 0);
      if (!free.length) return;
      const i = free[ri(free.length)];
      ready.current[i] = false;
      leaves.current[i]?.fall(gust);
    };
    const runs = [3, 1, 2];
    let run = 0;
    d.run(async () => {
      await d.sleep(rnd(900, 1600));
      for (;;) {
        if (appActive) {
          const n = runs[run % runs.length];
          const gust = run > 0 && run % 5 === 4 ? rnd(40, 70) : 0;
          run++;
          for (let k = 0; k < n; k++) {
            drop(gust);
            if (k < n - 1) await d.sleep(rnd(260, 380));
          }
        }
        // A run every few seconds; screen B's tree has fewer leaves, so it drops them more slowly.
        await d.sleep(view === 'A' ? rnd(3000, 6000) : rnd(4500, 8000));
      }
    });
    return () => {
      d.stop();
      sub.remove();
    };
  }, [view]);

  return (
    <>
      {spots.map((s, i) => (
        <TreeLeaf
          key={i}
          index={i}
          spot={s}
          onReady={onReady}
          ref={(h) => {
            leaves.current[i] = h;
          }}
        />
      ))}
    </>
  );
}

interface Timeline {
  falling: boolean;
  input: number[];
  x: number[];
  y: number[];
  rot: string[];
  sx: number[];
  sy: number[];
  opacity: number[];
  totalMs: number;
}

/** A leaf at rest on its twig: every value stays where it is. */
function restTimeline(s: Spot): Timeline {
  const f = s.flip ? -1 : 1;
  return {
    falling: false,
    input: [0, 1],
    x: [0, 0],
    y: [0, 0],
    rot: [`${s.rot}deg`, `${s.rot}deg`],
    sx: [f, f],
    sy: [1, 1],
    opacity: [1, 1],
    totalMs: 0,
  };
}

/**
 * The fall of one leaf, worked out when it lets go: it trembles on its twig, then falls swinging side
 * to side like a pendulum (slow at the ends of each swing, faster through the middle), leaning into
 * each swing and turning over now and then (shown by narrowing and widening: flat movement only,
 * which phones draw smoothly), settles flat in the grass, rests and fades. It starts exactly as the
 * leaf sits on the tree, so nothing jumps when it lets go.
 */
function fallTimeline(s: Spot, gust: number): Timeline {
  const groundY = rnd(0.8, 0.93) * STAGE_H;
  const dy = groundY - (s.cy + s.h / 2);
  const dx = rnd(-15, 35) + gust;
  const swings = rnd(1.6, 2.6);
  const amp = rnd(14, 26);
  const tilt = rnd(25, 40) * (Math.random() < 0.5 ? 1 : -1);
  const spin = rnd(-60, 60);
  const flutter = rnd(0.8, 2.2);
  const r0 = s.rot;
  const rEnd = rnd(-25, 25);
  const flip = s.flip ? -1 : 1;

  const trembleS = rnd(0.55, 0.8);
  const fallS = rnd(6.5, 9.5);
  const restS = rnd(1.2, 2.2);
  const fadeS = 1;
  const total = trembleS + fallS + restS + fadeS;

  const tl: Timeline = { falling: true, input: [], x: [], y: [], rot: [], sx: [], sy: [], opacity: [], totalMs: total * 1000 };
  const add = (sec: number, X: number, Y: number, R: number, SX: number, SY: number, O: number) => {
    tl.input.push(sec / total);
    tl.x.push(X);
    tl.y.push(Y);
    tl.rot.push(`${R}deg`);
    tl.sx.push(SX * flip);
    tl.sy.push(SY);
    tl.opacity.push(O);
  };

  // Letting go: it rocks on its twig.
  const wiggle = [0, 6, -5, 3, -1.5, 0];
  wiggle.forEach((w, k) => add((k / (wiggle.length - 1)) * trembleS, 0, 0, r0 + w, 1, 1, 1));

  // The fall: 120 points, so the motion is smooth.
  const N = 120;
  for (let i = 1; i <= N; i++) {
    const u = i / N;
    const start = Math.min(1, u * 6); // the swing builds up as it lets go
    const settle = u > 0.94 ? (u - 0.94) / 0.06 : 0; // the last moment: it settles flat
    const phase = 2 * Math.PI * swings * u;
    const X = dx * u + amp * start * Math.sin(phase);
    const Y = dy * u + ((0.5 * dy) / (4 * Math.PI * swings)) * Math.sin(2 * phase) * (1 - u) * start;
    const lean = r0 + spin * u + tilt * start * Math.cos(phase);
    const turn = 0.35 + 0.65 * Math.abs(Math.cos(Math.PI * flutter * u));
    add(trembleS + u * fallS, X, Y, lean * (1 - settle) + rEnd * settle, turn * (1 - settle) + settle, 1 - 0.5 * settle, 1);
  }
  // Lying in the grass, then fading.
  const last = tl.input.length - 1;
  for (const [sec, O] of [
    [trembleS + fallS + restS, 1],
    [total, 0],
  ]) {
    tl.input.push(sec / total);
    tl.x.push(tl.x[last]);
    tl.y.push(tl.y[last]);
    tl.rot.push(tl.rot[last]);
    tl.sx.push(tl.sx[last]);
    tl.sy.push(tl.sy[last]);
    tl.opacity.push(O);
  }
  return tl;
}

/** Sets an Animated value at once, on the native side where there is one. */
function snap(v: Animated.Value, to: number) {
  Animated.timing(v, { toValue: to, duration: 0, useNativeDriver: NATIVE }).start();
}

/**
 * One leaf on the tree. It renders again only when it is about to let go (while it sits still, so
 * nothing moves on screen); the fall itself is a single native animation.
 */
const TreeLeaf = memo(
  forwardRef<LeafHandle, { index: number; spot: Spot; onReady: (i: number) => void }>(function TreeLeaf(
    { index, spot, onReady },
    ref,
  ) {
    const t = useRef(new Animated.Value(0)).current; // the fall, 0 → 1
    const grow = useRef(new Animated.Value(1)).current; // 1 on the tree; 0 gone; 0 → 1 growing back
    const [tl, setTl] = useState<Timeline>(() => restTimeline(spot));
    const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

    useImperativeHandle(ref, () => ({ fall: (gust: number) => setTl(fallTimeline(spot, gust)) }), [spot]);

    useEffect(() => {
      if (!tl.falling) return undefined;
      let alive = true;
      let anim: Animated.CompositeAnimation = Animated.timing(t, {
        toValue: 1,
        duration: tl.totalMs,
        easing: EASE.linear,
        useNativeDriver: NATIVE,
      });
      anim.start(({ finished }) => {
        if (!finished || !alive) return;
        // Gone from the tree; back to its twig, unseen, then a new leaf grows there later.
        snap(grow, 0);
        snap(t, 0);
        timers.current.push(
          setTimeout(() => {
            if (!alive) return;
            anim = Animated.timing(grow, { toValue: 1, duration: 10000, easing: EASE.inOut, useNativeDriver: NATIVE });
            anim.start(({ finished: grown }) => {
              if (grown && alive) onReady(index);
            });
          }, rnd(15000, 28000)),
        );
      });
      return () => {
        alive = false;
        anim.stop();
        timers.current.forEach(clearTimeout);
        timers.current = [];
      };
    }, [tl, t, grow, index, onReady]);

    const style = useMemo(
      () => [
        box(spot),
        {
          opacity: Animated.multiply(grow, t.interpolate({ inputRange: tl.input, outputRange: tl.opacity })),
          transform: [
            { translateX: t.interpolate({ inputRange: tl.input, outputRange: tl.x }) },
            { translateY: t.interpolate({ inputRange: tl.input, outputRange: tl.y }) },
            { rotate: t.interpolate({ inputRange: tl.input, outputRange: tl.rot }) },
            { scaleX: t.interpolate({ inputRange: tl.input, outputRange: tl.sx }) },
            { scaleY: t.interpolate({ inputRange: tl.input, outputRange: tl.sy }) },
            // a growing leaf starts small
            { scale: grow.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) },
          ],
        },
      ],
      [grow, spot, t, tl],
    );

    return <Animated.Image source={spot.src} pointerEvents="none" style={style} />;
  }),
);
