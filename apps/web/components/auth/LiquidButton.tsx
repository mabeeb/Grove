import React, { memo, useCallback, useId, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useReduceMotion } from '../../theme';
import { AUTH, AUTH_FONT, NATIVE } from './look';

type Variant = 'primary' | 'glass';

interface Props {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  busy?: boolean;
  disabled?: boolean;
  /** Red words on glass: stop, delete. */
  danger?: boolean;
  /** Drawn before the label (for example the play arrow), or alone with `round`. */
  icon?: React.ReactNode;
  /** A round icon button (back, avatar): the label is only for screen readers. */
  round?: boolean;
  height?: number;
  style?: StyleProp<ViewStyle>;
}

interface Drop {
  id: number;
  x: number;
  y: number;
}

/**
 * The liquid-glass button (owner, 11 Dec 2026: "the button have glass effect that feels like touching
 * water when you tap it"). A glassy teal (or clear) surface with a light top edge; a press squishes it
 * slightly, two rings ripple out from where the finger touched, and it springs back with a small
 * wobble. Calm mode (the phone asks for less motion): no ripple and no squish.
 */
export const LiquidButton = memo(function LiquidButton({
  label,
  onPress,
  variant = 'primary',
  busy = false,
  disabled = false,
  danger = false,
  icon,
  round = false,
  height = 56,
  style,
}: Props) {
  const calm = useReduceMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const [drops, setDrops] = useState<Drop[]>([]);
  const nextId = useRef(0);
  const [size, setSize] = useState({ w: 0, h: height });
  const primary = variant === 'primary';
  const off = disabled || busy;
  // Each button needs its own gradient id: on the web every button's drawing shares one document.
  const sheenId = `sheen${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  const pressIn = useCallback(
    (e: GestureResponderEvent) => {
      if (calm || off) return;
      const { locationX, locationY } = e.nativeEvent;
      const id = nextId.current++;
      setDrops((d) => [...d.slice(-3), { id, x: locationX, y: locationY }]);
      Animated.timing(scale, { toValue: 0.965, duration: 110, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE }).start();
    },
    [calm, off, scale],
  );
  const pressOut = useCallback(() => {
    if (calm) return;
    Animated.spring(scale, { toValue: 1, friction: 3.2, tension: 170, useNativeDriver: NATIVE }).start();
  }, [calm, scale]);
  const dropDone = useCallback((id: number) => setDrops((d) => d.filter((x) => x.id !== id)), []);

  const radius = round ? height / 2 : 20;
  const textColor = primary ? '#FFFFFF' : danger ? AUTH.danger : AUTH.ink;
  const rippleColor = primary ? 'rgba(255,255,255,0.85)' : 'rgba(13,148,136,0.55)';
  const rippleFill = primary ? 'rgba(255,255,255,0.20)' : 'rgba(13,148,136,0.12)';

  return (
    <Animated.View style={[round ? { width: height } : styles.full, { transform: [{ scale }] }, primary ? styles.shadowPrimary : styles.shadowGlass, { borderRadius: radius }, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: off, busy }}
        disabled={off}
        onPress={onPress}
        onPressIn={pressIn}
        onPressOut={pressOut}
        onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
        style={[
          styles.face,
          round ? { height } : { minHeight: height, paddingHorizontal: 16, paddingVertical: 8 },
          { borderRadius: radius },
          primary ? styles.primary : styles.glass,
          disabled && !busy ? { opacity: 0.55 } : null,
        ]}
      >
        {size.w > 0 ? (
          <Svg width={size.w} height={size.h} style={StyleSheet.absoluteFill} pointerEvents="none">
            <Defs>
              <LinearGradient id={sheenId} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity={primary ? 0.26 : 0.6} />
                <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0} />
                <Stop offset="1" stopColor={primary ? '#033F39' : AUTH.accent} stopOpacity={primary ? 0.22 : 0.06} />
              </LinearGradient>
            </Defs>
            <Rect x={0} y={0} width={size.w} height={size.h} fill={`url(#${sheenId})`} />
          </Svg>
        ) : null}
        {drops.map((d) => (
          <Ripple key={d.id} drop={d} color={rippleColor} fill={rippleFill} onDone={dropDone} />
        ))}
        {busy ? (
          <ActivityIndicator color={textColor} />
        ) : (
          <View style={styles.row} pointerEvents="none">
            {icon}
            {round ? null : <Text style={[styles.label, { color: textColor }]}>{label}</Text>}
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
});

/** Two rings spreading out from the touch, like a drop in water. */
const Ripple = memo(function Ripple({
  drop,
  color,
  fill,
  onDone,
}: {
  drop: Drop;
  color: string;
  fill: string;
  onDone: (id: number) => void;
}) {
  const a = useRef(new Animated.Value(0)).current;
  const b = useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    const ease = Easing.bezier(0.1, 0.6, 0.3, 1);
    Animated.parallel([
      Animated.timing(a, { toValue: 1, duration: 900, easing: ease, useNativeDriver: NATIVE }),
      Animated.timing(b, { toValue: 1, duration: 900, delay: 120, easing: ease, useNativeDriver: NATIVE }),
    ]).start(() => onDone(drop.id));
  }, [a, b, drop.id, onDone]);
  const ring = (v: Animated.Value, solid: boolean) => (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.ripple,
        {
          left: drop.x - 12,
          top: drop.y - 12,
          borderColor: color,
          borderWidth: solid ? 2 : 1.5,
          backgroundColor: solid ? fill : 'transparent',
          opacity: v.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
          transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.01, 22] }) }],
        },
      ]}
    />
  );
  return (
    <>
      {ring(a, true)}
      {ring(b, false)}
    </>
  );
});

const styles = StyleSheet.create({
  full: { alignSelf: 'stretch' },
  face: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer', userSelect: 'none' } as object) : null),
  },
  primary: { backgroundColor: AUTH.accent, borderColor: 'rgba(255,255,255,0.55)' },
  glass: {
    backgroundColor: 'rgba(255,255,255,0.72)',
    borderColor: 'rgba(255,255,255,0.95)',
    ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(14px) saturate(160%)' } as object) : null),
  },
  shadowPrimary:
    Platform.OS === 'web'
      ? ({ boxShadow: '0 12px 26px rgba(13,148,136,0.32)', borderRadius: 20 } as object)
      : { shadowColor: AUTH.accent, shadowOpacity: 0.32, shadowRadius: 13, shadowOffset: { width: 0, height: 10 }, elevation: 4 },
  shadowGlass:
    Platform.OS === 'web'
      ? ({ boxShadow: '0 10px 22px rgba(13,90,80,0.12)', borderRadius: 20 } as object)
      : { shadowColor: '#0D5A50', shadowOpacity: 0.12, shadowRadius: 11, shadowOffset: { width: 0, height: 8 }, elevation: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  label: { fontFamily: AUTH_FONT.sans, fontSize: 17, fontWeight: '700', textAlign: 'center', flexShrink: 1 },
  ripple: { position: 'absolute', width: 24, height: 24, borderRadius: 12 },
});
