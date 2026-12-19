// The person's own avatar as a round picture: head and shoulders of the same figure they made in
// "Change my avatar". Until they make one, it is the mannequin. Never a photo of them.
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, Platform } from 'react-native';
import { useReduceMotion, useTokens } from '../theme';
import { DEFAULT_LOOK, isAvatarPicture, type AvatarLook } from '../utils/avatarLook';

export { DEFAULT_LOOK, type AvatarLook };
const MANNEQUIN = require('../assets/avatar/mannequin.jpg');

export function Avatar({ look, size = 120, celebrate = 0, ring }: {
  look?: AvatarLook | null; size?: number; celebrate?: number; ring?: string;
}) {
  const t = useTokens();
  const reduce = useReduceMotion();
  const hop = useRef(new Animated.Value(0)).current;

  // A small jump each time `celebrate` goes up (a finished workout, a commitment).
  useEffect(() => {
    if (!celebrate || reduce) return;
    const native = Platform.OS !== 'web';
    const step = (v: number) => Animated.timing(hop, { toValue: v, duration: 170, easing: Easing.out(Easing.quad), useNativeDriver: native });
    const a = Animated.sequence([step(-8), step(0), step(-8), step(0)]);
    a.start();
    return () => a.stop();
  }, [celebrate, reduce]);

  return (
    <Animated.View
      accessible
      accessibilityLabel="Your avatar"
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: ring ?? t.primarySoft, overflow: 'hidden',
        transform: [{ translateY: hop }] }}>
      <Image source={isAvatarPicture(look?.pic) ? { uri: look!.pic } : MANNEQUIN} style={{ width: size, height: size }} />
    </Animated.View>
  );
}
