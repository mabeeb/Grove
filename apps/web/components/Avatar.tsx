// The person's own avatar (owner decision, 23 Nov 2026). It never changes body shape: it earns
// outfits and accessories with streaks and badges instead. Never a photo.
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';
import { useReduceMotion, useTokens } from '../theme';

export const SKIN_TONES = ['#F1C9A5', '#D9A066', '#A8693D', '#7A4A2A', '#4E2F1E'];
export const HAIR_STYLES = [
  { id: 'low', label: 'Low cut' },
  { id: 'braids', label: 'Braids' },
  { id: 'locs', label: 'Locs' },
  { id: 'wrap', label: 'Headwrap' },
] as const;
export type HairStyle = (typeof HAIR_STYLES)[number]['id'];
export interface AvatarLook { tone: number; hair: HairStyle }
export const DEFAULT_LOOK: AvatarLook = { tone: 2, hair: 'low' };

const HAIR_COLOUR = '#221B17';

export function Avatar({ look = DEFAULT_LOOK, size = 120, celebrate = 0, ring }: {
  look?: AvatarLook | null; size?: number; celebrate?: number; ring?: string;
}) {
  const t = useTokens();
  const reduce = useReduceMotion();
  const hop = useRef(new Animated.Value(0)).current;
  const l = look || DEFAULT_LOOK;
  const skin = SKIN_TONES[l.tone] ?? SKIN_TONES[2];
  const u = (n: number) => (n * size) / 100;

  // A small jump each time `celebrate` goes up (a finished workout, a commitment).
  useEffect(() => {
    if (!celebrate || reduce) return;
    const native = Platform.OS !== 'web';
    const step = (v: number) => Animated.timing(hop, { toValue: v, duration: 170, easing: Easing.out(Easing.quad), useNativeDriver: native });
    const a = Animated.sequence([step(-8), step(0), step(-8), step(0)]);
    a.start();
    return () => a.stop();
  }, [celebrate, reduce]);

  const strand = (left: number, width: number, height: number) => (
    <View key={left} style={{ position: 'absolute', left: u(left), top: u(34), width: u(width), height: u(height),
      borderRadius: u(width / 2), backgroundColor: HAIR_COLOUR }} />
  );

  return (
    <Animated.View
      accessible
      accessibilityLabel="Your avatar"
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: ring ?? t.primarySoft, overflow: 'hidden',
        transform: [{ translateY: hop }] }}>
      <View style={{ position: 'absolute', left: u(20), top: u(68), width: u(60), height: u(50), borderRadius: u(30), backgroundColor: t.primary }} />
      <View style={{ position: 'absolute', left: u(44), top: u(56), width: u(12), height: u(14), borderRadius: u(4), backgroundColor: skin }} />
      <View style={{ position: 'absolute', left: u(31), top: u(24), width: u(38), height: u(38), borderRadius: u(19), backgroundColor: skin }} />
      {/* braids and locs hang beside the face, drawn over its edges */}
      {l.hair === 'braids' && [strand(28, 3, 26), strand(32, 3, 22), strand(65, 3, 22), strand(69, 3, 26)]}
      {l.hair === 'locs' && [strand(26, 5, 28), strand(31, 5, 24), strand(64, 5, 24), strand(69, 5, 28)]}
      {l.hair === 'wrap' ? (
        <>
          <View style={{ position: 'absolute', left: u(28), top: u(13), width: u(44), height: u(24), borderTopLeftRadius: u(22),
            borderTopRightRadius: u(22), borderBottomLeftRadius: u(6), borderBottomRightRadius: u(6), backgroundColor: t.accent }} />
          <View style={{ position: 'absolute', left: u(57), top: u(8), width: u(15), height: u(15), borderRadius: u(8), backgroundColor: t.accent }} />
        </>
      ) : (
        <View style={{ position: 'absolute', left: u(30), top: u(21), width: u(40), height: u(l.hair === 'low' ? 13 : 16),
          borderTopLeftRadius: u(20), borderTopRightRadius: u(20), borderBottomLeftRadius: u(4), borderBottomRightRadius: u(4),
          backgroundColor: HAIR_COLOUR }} />
      )}
      {/* White eyes with dark pupils read on every skin tone; the smile is lighter on deep tones. */}
      {[40.5, 52.5].map((x) => (
        <View key={x} style={{ position: 'absolute', left: u(x), top: u(39.5), width: u(7), height: u(7), borderRadius: u(3.5),
          backgroundColor: t.eye, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: u(3.6), height: u(3.6), borderRadius: u(1.8), backgroundColor: t.pupil }} />
        </View>
      ))}
      <View style={{ position: 'absolute', left: u(44), top: u(48), width: u(12), height: u(6), borderBottomWidth: Math.max(1.5, u(2)),
        borderColor: l.tone >= 3 ? t.smileLight : t.smile, borderBottomLeftRadius: u(6), borderBottomRightRadius: u(6) }} />
    </Animated.View>
  );
}
