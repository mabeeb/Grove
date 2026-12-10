import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Image, View, type ImageSourcePropType } from 'react-native';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import { Director, EASE, NATIVE, ri, rnd, tween } from './motion';

/**
 * The little birds (spec 11.6 and 11.13), as the owner asked on 9 Dec 2026: birds that live on the
 * tree "like home". Each one has its own home spot. It sits there a good while, looking about,
 * turning round, breathing; some are eating (pecking at the ground or the bark, hopping a step on the
 * ground). After a while it turns, crouches and takes off, flapping in bursts with little glides
 * between, climbing away on a curve until it's gone. Some time later it comes back the same way in
 * reverse, slows with its wings up, and lands on its spot.
 *
 * Screen A: a pair "just chilling" side by side on the top branch (they leave together and come back
 * together), one on a branch on the right, one pecking at the bark of a lower branch, and one eating
 * on the stone path. Screen B: four birds, one of
 * them on the top of the garden gate's frame. Every bird is there when the screen opens.
 * How long they stay and stay away was left to Claude: see HOMES and the timings below.
 */

export type BirdView = 'A' | 'B';
export type Pose = 'b1' | 'b2' | 'b3' | 'b4' | 'b5' | 'b6' | 'b7';

const STAGE_W = 375;
const STAGE_H = 812;

// Sprite widths in points (manifest.json, birdSprites_pt); heights from each PNG's pixel size.
// Every drawing faces right.
export const SPRITES: Record<Pose, { src: ImageSourcePropType; w: number; ratio: number }> = {
  b1: { src: require('../../assets/welcome/bird-b1-toned.png'), w: 40, ratio: 362 / 401 }, // perched, head up
  b2: { src: require('../../assets/welcome/bird-b2-toned.png'), w: 45.5, ratio: 268 / 476 }, // pecking
  b3: { src: require('../../assets/welcome/bird-b3-toned.png'), w: 34.5, ratio: 341 / 364 }, // looking back
  b4: { src: require('../../assets/welcome/bird-b4-toned.png'), w: 29.5, ratio: 371 / 296 }, // facing us
  b5: { src: require('../../assets/welcome/bird-b5-toned.png'), w: 45.5, ratio: 312 / 456 }, // crouched
  b6: { src: require('../../assets/welcome/bird-b6-toned.png'), w: 43, ratio: 527 / 432 }, // wings up
  b7: { src: require('../../assets/welcome/bird-b7-toned.png'), w: 62, ratio: 327 / 620 }, // wings down
};

type Activity = 'look' | 'eat';
export interface Home {
  x: number; // points, where its feet are
  y: number;
  s: number; // sprite scale
  act: Activity;
  faceLeft: boolean;
  ground?: boolean; // eating on the ground: it hops a step or two now and then
  pair?: boolean;
  /** Seconds it stays when the screen opens, before it first flies off. */
  firstStay: [number, number];
}

// Each spot was checked by drawing a bird on the scene picture (9 Dec 2026).
export const HOMES: Record<BirdView, Home[]> = {
  A: [
    // the pair on the top branch, facing each other
    { x: 224, y: 81.5, s: 0.85, act: 'look', faceLeft: false, pair: true, firstStay: [18, 26] },
    { x: 276, y: 75, s: 0.85, act: 'look', faceLeft: true, pair: true, firstStay: [18, 26] },
    // on the long branch on the right
    { x: 318, y: 140, s: 0.8, act: 'look', faceLeft: true, firstStay: [11, 16] },
    // eating: pecking at the bark on the lower branch (moved from the flower bed, owner 9 Dec 2026:
    // "there shouldn't be a bird there"), and on the stone path
    { x: 285, y: 313, s: 0.75, act: 'eat', faceLeft: false, firstStay: [28, 36] },
    { x: 262, y: 612, s: 0.85, act: 'eat', faceLeft: true, ground: true, firstStay: [40, 50] },
  ],
  B: [
    // on top of the garden gate's frame (the "entrance door frame")
    { x: 242, y: 421, s: 0.75, act: 'look', faceLeft: true, firstStay: [22, 30] },
    // the upper branch
    { x: 180, y: 58, s: 0.85, act: 'look', faceLeft: false, firstStay: [12, 18] },
    // further along it, pecking at the bark
    { x: 252, y: 76, s: 0.8, act: 'eat', faceLeft: true, firstStay: [32, 40] },
    // the middle branch
    { x: 175, y: 206, s: 0.8, act: 'look', faceLeft: false, firstStay: [17, 24] },
  ],
};

// After the first visit: how long a bird stays, and how long it's away, in seconds.
const STAY: [number, number] = [26, 45];
const AWAY: [number, number] = [10, 24];

interface Path {
  input: number[];
  x: number[];
  y: number[];
  rot: string[];
  opacity: number[];
}

const POSES: Pose[] = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7'];
const FLAPPING = 7; // pose value meaning "wings beating" (b6 and b7 in turn)

/**
 * A bird on screen. Its drawing (pose), the way it faces and its wing beat are Animated values set
 * on the native side, never React state: changing them doesn't re-render anything, so nothing
 * flickers on the iPhone (owner, 9 Dec 2026: "the birds are glitching"). React re-renders a bird
 * only when it starts or ends a flight, when its position values are at rest.
 */
interface Bird {
  id: number;
  home: Home;
  path: Path | null; // set while flying
  fly: Animated.Value; // 0 → 1 along the path
  hopX: Animated.Value;
  hopY: Animated.Value;
  pose: Animated.Value; // index into POSES, or FLAPPING
  face: Animated.Value; // 1 facing right, -1 facing left
}

/** Sets an Animated value at once, on the native side where there is one. */
function snap(v: Animated.Value, to: number) {
  Animated.timing(v, { toValue: to, duration: 0, useNativeDriver: NATIVE }).start();
}
const POSE_INDEX: Record<Pose | 'flap', number> = { b1: 0, b2: 1, b3: 2, b4: 3, b5: 4, b6: 5, b7: 6, flap: FLAPPING };
const setPose = (b: Bird, p: Pose | 'flap') => snap(b.pose, POSE_INDEX[p]);
const setFace = (b: Bird, left: boolean) => snap(b.face, left ? -1 : 1);

/** A point on a cubic Bézier curve. */
function bez(p0: number, p1: number, p2: number, p3: number, u: number) {
  const v = 1 - u;
  return v * v * v * p0 + 3 * v * v * u * p1 + 3 * v * u * u * p2 + u * u * u * p3;
}

/**
 * A flight path from (sx, sy) to (ex, ey), relative to the home spot, through two control points.
 * Small birds rise and dip as they flap and glide, so a gentle wave is added; the body leans with
 * the direction of travel (nose up when climbing).
 */
function makePath(
  pts: [number, number][],
  wave: number,
  waves: number,
  waveFade: (u: number) => number,
  fadeOutEnd: boolean,
): Path {
  const N = 30;
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    xs.push(bez(pts[0][0], pts[1][0], pts[2][0], pts[3][0], u));
    ys.push(bez(pts[0][1], pts[1][1], pts[2][1], pts[3][1], u) + wave * Math.sin(2 * Math.PI * waves * u) * waveFade(u));
  }
  const rot: string[] = [];
  for (let i = 0; i <= N; i++) {
    const a = Math.max(0, i - 1);
    const b = Math.min(N, i + 1);
    const vx = xs[b] - xs[a];
    const vy = ys[b] - ys[a];
    // Nose up when climbing, down when descending; the drawing faces right, so a bird flying
    // left (mirrored) leans the other way.
    let deg = vx >= 0 ? (Math.atan2(vy, vx) * 180) / Math.PI : (-Math.atan2(vy, -vx) * 180) / Math.PI;
    deg = Math.max(-30, Math.min(30, deg * 0.6));
    rot.push(`${deg}deg`);
  }
  return {
    input: xs.map((_, i) => i / N),
    x: xs,
    y: ys,
    rot,
    opacity: xs.map((_, i) => (fadeOutEnd ? (i >= N - 2 ? (N - i) / 2 : 1) : i === 0 ? 0 : 1)),
  };
}

/** Flying away from home, towards the side `dir` (1 right, -1 left), off the screen. */
function awayPath(h: Home, dir: 1 | -1): Path {
  const ex = dir > 0 ? STAGE_W - h.x + 70 : -(h.x + 70);
  const ey = -Math.max(90, rnd(0.5, 0.9) * (h.y + 60));
  return makePath(
    [
      [0, 0],
      [dir * rnd(18, 34), -rnd(28, 46)], // a steep little climb off the branch first
      [ex * rnd(0.45, 0.6), ey * rnd(0.55, 0.75)],
      [ex, ey],
    ],
    rnd(3, 5),
    rnd(3, 4.5),
    (u) => Math.min(1, u * 5),
    true,
  );
}

/** Coming home from off the screen, from the side `from` (1 right, -1 left). */
function homePath(h: Home, from: 1 | -1): Path {
  const sx = from > 0 ? STAGE_W - h.x + 60 : -(h.x + 60);
  const sy = -Math.min(h.y + 40, rnd(110, 230));
  return makePath(
    [
      [sx, sy],
      [sx * 0.55, sy * 0.35 + rnd(-10, 20)],
      [sx * rnd(0.12, 0.2), -rnd(10, 18)], // comes in just above the spot
      [0, 0],
    ],
    rnd(3, 5),
    rnd(2.5, 3.5),
    (u) => 1 - u, // the waves die away as it slows to land
    false,
  );
}

export function LivingBirds({ view, start = true }: { view: BirdView; start?: boolean }) {
  const [birds, setBirds] = useState<Bird[]>([]);
  // One wing beat shared by every flying bird: wings up, then down, 8 times a second.
  const flap = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const beat = Animated.loop(tween(flap, 1, 124, EASE.linear));
    beat.start();
    return () => beat.stop();
  }, [flap]);

  useEffect(() => {
    if (!start) return undefined;
    const d = new Director();
    let nextId = 1;

    const patch = (id: number, p: Partial<Bird>) =>
      setBirds((list) => list.map((b) => (b.id === id ? { ...b, ...p } : b)));
    const remove = (id: number) => setBirds((list) => list.filter((b) => b.id !== id));
    const make = (home: Home, arriving: boolean): Bird => {
      const bird: Bird = {
        id: nextId++,
        home,
        path: arriving ? { input: [0, 1], x: [0, 0], y: [0, 0], rot: ['0deg', '0deg'], opacity: [0, 0] } : null,
        fly: new Animated.Value(0),
        hopX: new Animated.Value(0),
        hopY: new Animated.Value(0),
        pose: new Animated.Value(arriving ? FLAPPING : POSE_INDEX[home.act === 'eat' ? 'b2' : 'b1']),
        face: new Animated.Value(home.faceLeft ? -1 : 1),
      };
      setBirds((list) => [...list, bird]);
      return bird;
    };

    // Flap in bursts with short glides between, while `flying()` says so.
    const bursts = async (b: Bird, flying: () => boolean) => {
      while (flying()) {
        setPose(b, 'flap');
        await d.sleep(rnd(300, 460));
        if (!flying()) break;
        setPose(b, 'b7'); // a short glide, wings held
        await d.sleep(rnd(110, 190));
      }
    };

    const takeOff = async (b: Bird) => {
      const h = b.home;
      // Off towards the nearer open side, mostly the right, where the garden opens out.
      const dir: 1 | -1 = h.x > 120 || Math.random() < 0.3 ? 1 : -1;
      setPose(b, 'b1');
      setFace(b, dir < 0);
      await d.sleep(rnd(250, 500));
      setPose(b, 'b5'); // crouch
      await d.sleep(170);
      b.fly.setValue(0);
      setPose(b, 'flap');
      patch(b.id, { path: awayPath(h, dir) });
      let flying = true;
      const flight = d.play(tween(b.fly, 1, rnd(2600, 3400), EASE.in));
      flight.catch(() => {}); // if the screen closes mid-flight, the stop isn't an error
      d.run(() => bursts(b, () => flying));
      await flight;
      flying = false;
      remove(b.id);
    };

    const comeHome = async (b: Bird) => {
      const h = b.home;
      const from: 1 | -1 = h.x > 120 || Math.random() < 0.3 ? 1 : -1;
      const ms = rnd(2600, 3300);
      b.fly.setValue(0);
      setPose(b, 'flap');
      setFace(b, from > 0);
      patch(b.id, { path: homePath(h, from) });
      let flying = true;
      const flight = d.play(tween(b.fly, 1, ms, EASE.out));
      flight.catch(() => {}); // if the screen closes mid-flight, the stop isn't an error
      d.run(() => bursts(b, () => flying));
      // The last part: wings up and spread to slow down.
      await d.sleep(ms * 0.78);
      flying = false;
      await d.sleep(60);
      setPose(b, 'b6'); // wings up and spread
      await flight;
      setPose(b, 'b5');
      setFace(b, h.faceLeft);
      patch(b.id, { path: null });
      await d.sleep(160);
      setPose(b, 'b1');
      await d.play(Animated.sequence([tween(b.hopY, -2, 110, EASE.out), tween(b.hopY, 0, 130, EASE.in)]));
    };

    const hop = async (b: Bird, toX: number, ms = 230) => {
      await d.play(
        Animated.parallel([
          tween(b.hopX, toX, ms, EASE.out),
          Animated.sequence([tween(b.hopY, -4, ms / 2, EASE.out), tween(b.hopY, 0, ms / 2, EASE.in)]),
        ]),
      );
    };

    /** What a bird does while it's home, until `until` (a time). */
    const behave = async (b: Bird, until: number) => {
      const h = b.home;
      let facingLeft = h.faceLeft;
      let offset = 0;
      while (Date.now() < until) {
        if (h.act === 'eat') {
          // A few pecks, a look round, sometimes a hop to a new spot on the ground.
          for (let n = 2 + ri(3); n > 0; n--) {
            setPose(b, 'b2');
            await d.sleep(rnd(120, 160));
            setPose(b, 'b1');
            await d.sleep(rnd(120, 170));
          }
          setPose(b, Math.random() < 0.7 ? 'b1' : 'b3');
          await d.sleep(rnd(600, 1800));
          if (h.ground && Math.random() < 0.35) {
            let step = rnd(3, 7) * (facingLeft ? -1 : 1);
            if (Math.abs(offset + step) > 12) {
              facingLeft = !facingLeft;
              setFace(b, facingLeft);
              step = -step;
            }
            offset += step;
            await hop(b, offset);
          }
        } else {
          // Looking about in little jerks of the head; now and then it turns round with a tiny hop.
          const r = Math.random();
          setPose(b, r < 0.6 ? 'b1' : r < 0.8 ? 'b3' : 'b4');
          await d.sleep(rnd(500, 2200));
          if (Math.random() < 0.12) {
            facingLeft = !facingLeft;
            setPose(b, 'b1');
            setFace(b, facingLeft);
            await d.play(Animated.sequence([tween(b.hopY, -3, 80, EASE.out), tween(b.hopY, 0, 80, EASE.in)]));
          }
        }
      }
      if (offset !== 0) await hop(b, 0); // back to its spot before it leaves
    };

    const homesFor = HOMES[view];

    // A bird on its own: stays, leaves, comes back later, for ever.
    const single = async (h: Home) => {
      let b = make(h, false);
      let stay = rnd(h.firstStay[0], h.firstStay[1]);
      for (;;) {
        await behave(b, Date.now() + stay * 1000);
        await takeOff(b);
        await d.sleep(rnd(AWAY[0], AWAY[1]) * 1000);
        b = make(h, true);
        await comeHome(b);
        stay = rnd(STAY[0], STAY[1]);
      }
    };

    // The pair: chilling side by side; they leave one after the other and come back together.
    const pair = async (left: Home, right: Home) => {
      let a = make(left, false);
      let b = make(right, false);
      let stay = rnd(left.firstStay[0], left.firstStay[1]);
      for (;;) {
        const until = Date.now() + stay * 1000;
        await Promise.all([behave(a, until), behave(b, until + rnd(0, 800))]);
        await Promise.all([takeOff(b), (async () => {
          await d.sleep(rnd(400, 900));
          await takeOff(a);
        })()]);
        await d.sleep(rnd(AWAY[0] + 4, AWAY[1] + 6) * 1000);
        a = make(left, true);
        b = make(right, true);
        await Promise.all([comeHome(a), (async () => {
          await d.sleep(rnd(600, 1200));
          await comeHome(b);
        })()]);
        stay = rnd(STAY[0] + 4, STAY[1]);
      }
    };

    const pairHomes = homesFor.filter((h) => h.pair);
    if (pairHomes.length === 2) d.run(() => pair(pairHomes[0], pairHomes[1]));
    homesFor.filter((h) => !h.pair).forEach((h) => d.run(() => single(h)));

    return () => {
      d.stop();
      setBirds([]);
    };
  }, [view, start]);

  return (
    <View style={{ position: 'absolute', left: 0, top: 0, width: STAGE_W, height: STAGE_H }} pointerEvents="none">
      {birds.map((b) => (
        <BirdSprite key={b.id} bird={b} flap={flap} idPrefix={`bird${view}`} />
      ))}
    </View>
  );
}

/** Calm mode (reduce motion): every bird sits still at home. */
export function StillBirds({ view }: { view: BirdView }) {
  return (
    <View style={{ position: 'absolute', left: 0, top: 0, width: STAGE_W, height: STAGE_H }} pointerEvents="none">
      {HOMES[view].map((h, i) => {
        const sp = SPRITES[h.act === 'eat' ? 'b2' : 'b1'];
        const w = sp.w * h.s;
        const ht = w * sp.ratio;
        return (
          <View key={i} style={{ position: 'absolute', left: h.x, top: h.y, width: 0, height: 0 }}>
            <Shadow s={h.s} id={`still${view}${i}`} />
            <Image
              source={sp.src}
              style={{ position: 'absolute', left: -w / 2, top: -ht, width: w, height: ht, transform: h.faceLeft ? [{ scaleX: -1 }] : [] }}
            />
          </View>
        );
      })}
    </View>
  );
}

function Shadow({ s, id }: { s: number; id: string }) {
  const w = 32 * s;
  return (
    <Svg width={w} height={7} style={{ position: 'absolute', left: -w / 2, top: -3 }}>
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" rx="50%" ry="50%">
          <Stop offset="0" stopColor="#140E08" stopOpacity={0.3} />
          <Stop offset="0.7" stopColor="#140E08" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx={w / 2} cy={3.5} rx={w / 2} ry={3.5} fill={`url(#${id})`} />
    </Svg>
  );
}

/**
 * One bird. All seven drawings stay mounted, one on top of another, and only their opacity changes
 * (from the bird's pose value), so a drawing never has to load again mid-movement. memo: it renders
 * again only when its own data changes (the start or end of a flight).
 */
const BirdSprite = memo(function BirdSprite({ bird, flap, idPrefix }: { bird: Bird; flap: Animated.Value; idPrefix: string }) {
  const h = bird.home;
  const p = bird.path;
  // Breathing: while it sits, its body swells and settles very slightly.
  const breathe = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const ms = rnd(1300, 1800);
    const loop = Animated.loop(
      Animated.sequence([tween(breathe, 1, ms / 2, EASE.inOut), tween(breathe, 0, ms / 2, EASE.inOut)]),
    );
    loop.start();
    return () => loop.stop();
  }, [breathe]);

  // Which drawing shows: each is fully visible only at its own pose value. While "flapping", the
  // wings-up and wings-down drawings take turns with the shared wing beat.
  const layers = useMemo(() => {
    const only = (k: number) =>
      bird.pose.interpolate({ inputRange: [k - 0.5, k - 0.49, k + 0.49, k + 0.5], outputRange: [0, 1, 1, 0], extrapolate: 'clamp' });
    const flapping = bird.pose.interpolate({ inputRange: [FLAPPING - 0.5, FLAPPING - 0.49], outputRange: [0, 1], extrapolate: 'clamp' });
    const up = flap.interpolate({ inputRange: [0, 0.5, 0.5001, 1], outputRange: [1, 1, 0, 0] });
    const down = flap.interpolate({ inputRange: [0, 0.5, 0.5001, 1], outputRange: [0, 0, 1, 1] });
    return POSES.map((pose, k) => {
      let opacity: Animated.AnimatedInterpolation<number> | Animated.AnimatedAddition = only(k);
      if (pose === 'b6') opacity = Animated.add(only(k), Animated.multiply(flapping, up));
      if (pose === 'b7') opacity = Animated.add(only(k), Animated.multiply(flapping, down));
      const sp = SPRITES[pose];
      const w = sp.w * h.s;
      return { pose, src: sp.src, w, h: w * sp.ratio, opacity };
    });
  }, [bird.pose, flap, h.s]);

  const move = useMemo(() => {
    if (!p) return { tx: bird.hopX, ty: bird.hopY, rot: '0deg' as const, opacity: 1 };
    return {
      tx: Animated.add(bird.fly.interpolate({ inputRange: p.input, outputRange: p.x }), bird.hopX),
      ty: Animated.add(bird.fly.interpolate({ inputRange: p.input, outputRange: p.y }), bird.hopY),
      rot: bird.fly.interpolate({ inputRange: p.input, outputRange: p.rot }),
      opacity: bird.fly.interpolate({ inputRange: p.input, outputRange: p.opacity }),
    };
  }, [p, bird.fly, bird.hopX, bird.hopY]);

  const breatheScale = useMemo(() => breathe.interpolate({ inputRange: [0, 1], outputRange: [1, 1.018] }), [breathe]);

  return (
    <View style={{ position: 'absolute', left: h.x, top: h.y, width: 0, height: 0 }}>
      {p === null ? <Shadow s={h.s} id={`${idPrefix}s${bird.id}`} /> : null}
      <Animated.View
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 0,
          height: 0,
          opacity: move.opacity,
          transform: [{ translateX: move.tx }, { translateY: move.ty }, { rotate: move.rot }],
        }}
      >
        <Animated.View style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, transform: [{ scaleY: breatheScale }] }}>
          {layers.map((l) => (
            <Animated.Image
              key={l.pose}
              source={l.src}
              style={{
                position: 'absolute',
                left: -l.w / 2,
                top: -l.h,
                width: l.w,
                height: l.h,
                opacity: l.opacity,
                transform: [{ scaleX: bird.face }],
              }}
            />
          ))}
        </Animated.View>
      </Animated.View>
    </View>
  );
});
