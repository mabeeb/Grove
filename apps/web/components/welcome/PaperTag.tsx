import React, { memo, useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet } from 'react-native';
import Svg, { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { CINZEL_FAMILY } from './CarvedText';
import { CINZEL_ASCENT, CINZEL_LINE_HEIGHT, measureCinzel } from './cinzelMetrics';
import { PAPER_TAG } from './palette';
import { EASE, NATIVE } from './motion';

const PETAL = require('../../assets/welcome/petal-1.png');
const LEAF = require('../../assets/welcome/leaf-sheet-6.png');

/**
 * The two deckled paper tags from the welcome reference design, drawn in code from the shapes in
 * `assets/welcome/tag-welcome-button.svg` (250 × 58) and `tag-form-button.svg` (322 × 48).
 */
const SHAPES = {
  welcome: {
    w: 250,
    h: 58,
    outline: 'M8 6 L242 4 L246 14 L244 46 L247 53 L10 55 L4 45 L6 14 Z',
    stitch: 'M12 10 L238 8 L241 49 L11 50 Z',
    fontSize: 19,
    // Reference `.pt` and `.lf2`: petal top-left, leaf bottom-right.
    petal: { left: -16, top: -15, width: 40, rotate: '-28deg' },
    leaf: { right: -12, bottom: -13, width: 34, rotate: '24deg' },
  },
  form: {
    w: 322,
    h: 48,
    outline: 'M8 5 L314 4 L318 12 L316 38 L319 44 L9 45 L4 36 L6 12 Z',
    stitch: 'M12 9 L310 8 L313 40 L11 41 Z',
    fontSize: 17,
    petal: { left: -12, top: -12, width: 32, rotate: '-28deg' },
    leaf: { right: -10, bottom: -10, width: 28, rotate: '24deg' },
  },
} as const;

// Pixel sizes of the two decoration images, for their heights at a given width.
const PETAL_RATIO = 240 / 391;
const LEAF_RATIO = 298 / 402;

interface PaperTagProps {
  label: string;
  variant: 'welcome' | 'form';
  /** Defaults to the reference size of the variant. */
  width?: number;
  fontLoaded: boolean;
  onPress?: () => void;
  disabled?: boolean;
  /**
   * The heartbeat (reference `@keyframes hb`): 0 at rest, 1 at the strongest beat. The tag swells
   * up to 5 %, its green glow brightens, and the petal and leaf lift a little with each beat.
   */
  beat?: Animated.Value;
  /** While working (signing in): the words become three pencil dots that pulse, and it can't be pressed (spec 11.7). */
  busy?: boolean;
}

/**
 * A "Sign in" style button: a deckled paper tag with a stitched inner line, a faint green glow,
 * a soft shadow, the label in carved capitals between two short rules, and a fallen petal and
 * leaf on its corners.
 */
// memo: the button is never rendered again while its heartbeat runs, so the beat never skips a frame.
export const PaperTag = memo(function PaperTag({ label, variant, width, fontLoaded, onPress, disabled, beat, busy = false }: PaperTagProps) {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!busy) return undefined;
    const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 900, easing: EASE.linear, useNativeDriver: NATIVE }));
    loop.start();
    return () => {
      loop.stop();
      pulse.setValue(0);
    };
  }, [busy, pulse]);
  const shape = SHAPES[variant];
  const w = width ?? shape.w;
  const h = shape.h;
  const sx = w / shape.w;

  // Label: `.tx`, Cinzel 700, letter-spacing 0.16 em, with 14-point rules 11 points either side.
  const fs = shape.fontSize;
  const ls = fs * 0.16;
  const textW = measureCinzel(label, fs, ls);
  const ruleW = 14;
  const gap = 11;
  const groupW = ruleW + gap + textW + gap + ruleW;
  const lineBox = fs * CINZEL_LINE_HEIGHT;
  const textTop = (h - lineBox) / 2;
  const baseline = textTop + fs * CINZEL_ASCENT;
  const x0 = (w - groupW) / 2;
  // The rules sit on the middle of the small capitals, raised 1.5 points (reference: margin-bottom 3px).
  const ruleY = baseline - (fs * 0.5) / 2 - 1.5;

  const glow = 10;
  const fontFamily = fontLoaded ? CINZEL_FAMILY.bold : Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' });

  const lift = (base: string, extra: number) =>
    beat
      ? beat.interpolate({ inputRange: [0, 1], outputRange: [base, `${parseFloat(base) + extra}deg`] })
      : base;
  const scale = beat ? beat.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) : 1;
  const pulseGlow = 18;

  return (
    <Animated.View style={{ width: w, height: h, transform: [{ scale }] }}>
    {beat ? (
      // The brighter glow of each beat (reference: up to 22-point green glow at 78 %).
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: -pulseGlow, top: -pulseGlow, opacity: beat }}>
        <Svg width={w + 2 * pulseGlow} height={h + 2 * pulseGlow}>
          <G transform={`translate(${pulseGlow}, ${pulseGlow}) scale(${sx}, 1)`}>
            {[34, 24, 14, 6].map((sw) => (
              <Path key={sw} d={shape.outline} fill="none" stroke="#B0E296" strokeOpacity={0.16} strokeWidth={sw} strokeLinejoin="round" />
            ))}
          </G>
        </Svg>
      </Animated.View>
    ) : null}
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled || busy, busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [{ width: w, height: h }, pressed && { transform: [{ translateY: 1 }] }]}
    >
      <Svg
        width={w + 2 * glow}
        height={h + 2 * glow}
        style={{ position: 'absolute', left: -glow, top: -glow }}
        pointerEvents="none"
      >
        <G transform={`translate(${glow}, ${glow}) scale(${sx}, 1)`}>
          {/* faint green glow: the outline stroked wide and light, three times */}
          {[14, 9, 5].map((sw) => (
            <Path key={sw} d={shape.outline} fill="none" stroke="#B0E296" strokeOpacity={0.07} strokeWidth={sw} strokeLinejoin="round" />
          ))}
          {/* soft shadow below */}
          <Path d={shape.outline} fill="#000000" fillOpacity={0.14} transform="translate(0, 2.5)" />
          <Path d={shape.outline} fill="#000000" fillOpacity={0.1} transform="translate(0, 1.2)" />
          <Path d={shape.outline} fill={PAPER_TAG.paper} stroke={PAPER_TAG.edge} strokeWidth={1.5} />
          <Path d={shape.stitch} fill="none" stroke={PAPER_TAG.stitch} strokeWidth={0.8} strokeDasharray={[4, 2]} />
        </G>
        <G transform={`translate(${glow}, ${glow})`} opacity={busy ? 0 : 1}>
          <Rect x={x0} y={ruleY} width={ruleW} height={1} fill={PAPER_TAG.dash} />
          <Rect x={x0 + ruleW + gap + textW + gap} y={ruleY} width={ruleW} height={1} fill={PAPER_TAG.dash} />
          {/* light edge under the letters, then the letters */}
          <SvgText
            x={x0 + ruleW + gap}
            y={baseline + 1}
            fontFamily={fontFamily}
            fontWeight={fontLoaded ? 'normal' : 'bold'}
            fontSize={fs}
            letterSpacing={ls}
            fill="#FFFBF0"
            fillOpacity={0.8}
          >
            {label}
          </SvgText>
          <SvgText
            x={x0 + ruleW + gap}
            y={baseline}
            fontFamily={fontFamily}
            fontWeight={fontLoaded ? 'normal' : 'bold'}
            fontSize={fs}
            letterSpacing={ls}
            fill={PAPER_TAG.ink}
          >
            {label}
          </SvgText>
        </G>
      </Svg>
      {busy ? (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.dots]}>
          {[0, 1, 2].map((k) => (
            <Animated.View
              key={k}
              style={{
                opacity: pulse.interpolate({
                  inputRange: [0, (k + 0.5) / 3.5, (k + 1.5) / 3.5, 1],
                  outputRange: [0.25, 1, 0.25, 0.25],
                  extrapolate: 'clamp',
                }),
              }}
            >
              <Svg width={9} height={9}>
                <Circle cx={4.5} cy={4.5} r={3.4} fill={PAPER_TAG.ink} />
              </Svg>
            </Animated.View>
          ))}
        </Animated.View>
      ) : null}
      <Animated.Image
        source={PETAL}
        accessible={false}
        style={[
          styles.decor,
          {
            left: shape.petal.left,
            top: shape.petal.top,
            width: shape.petal.width,
            height: shape.petal.width * PETAL_RATIO,
            transform: [{ rotate: lift(shape.petal.rotate, 4) }],
          },
        ]}
      />
      <Animated.Image
        source={LEAF}
        accessible={false}
        style={[
          styles.decor,
          {
            right: shape.leaf.right,
            bottom: shape.leaf.bottom,
            width: shape.leaf.width,
            height: shape.leaf.width * LEAF_RATIO,
            transform: [{ rotate: lift(shape.leaf.rotate, 4) }],
          },
        ]}
      />
    </Pressable>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  decor: { position: 'absolute' },
  dots: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
});
