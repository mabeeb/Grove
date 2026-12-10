import { Animated, Easing, Platform } from 'react-native';

/**
 * Small helpers for the welcome screens' motion (build queue item 1, steps 2 and 3).
 * The timings and paths come from the reference design, `apps/web/assets/welcome/index.html`.
 */

/** The web has no native animation driver; asking for it there only prints a warning. */
export const NATIVE = Platform.OS !== 'web';

/** CSS's named easings, so the motion matches the reference. */
export const EASE = {
  in: Easing.bezier(0.42, 0, 1, 1),
  out: Easing.bezier(0, 0, 0.58, 1),
  inOut: Easing.bezier(0.42, 0, 0.58, 1),
  linear: Easing.linear,
};

export const rnd = (a: number, b: number) => a + Math.random() * (b - a);
export const ri = (n: number) => Math.floor(Math.random() * n);

/** Thrown inside a script when its screen goes away, so loops stop cleanly. */
export class Stopped extends Error {}

/**
 * A running set of timed scripts (the birds, the falling leaves). `stop()` ends every pending
 * wait and animation, so nothing keeps running after the screen closes.
 */
export class Director {
  private alive = true;
  private timers = new Set<ReturnType<typeof setTimeout>>();
  private anims = new Set<Animated.CompositeAnimation>();

  get running() {
    return this.alive;
  }

  sleep(ms: number): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.alive) return reject(new Stopped());
      const t = setTimeout(() => {
        this.timers.delete(t);
        if (this.alive) resolve();
        else reject(new Stopped());
      }, ms);
      this.timers.add(t);
    });
  }

  play(anim: Animated.CompositeAnimation): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.alive) return reject(new Stopped());
      this.anims.add(anim);
      anim.start(({ finished }) => {
        this.anims.delete(anim);
        if (finished && this.alive) resolve();
        else reject(new Stopped());
      });
    });
  }

  /** Runs a script and swallows the Stopped error it ends with. */
  run(script: () => Promise<void>) {
    script().catch((e) => {
      if (!(e instanceof Stopped)) throw e;
    });
  }

  stop() {
    this.alive = false;
    this.timers.forEach(clearTimeout);
    this.timers.clear();
    this.anims.forEach((a) => a.stop());
    this.anims.clear();
  }
}

/** Animated.timing with the reference's defaults. */
export function tween(
  value: Animated.Value,
  toValue: number,
  duration: number,
  easing: (t: number) => number = EASE.linear,
  delay = 0,
) {
  return Animated.timing(value, { toValue, duration, easing, delay, useNativeDriver: NATIVE });
}
