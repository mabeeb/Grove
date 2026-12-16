import React, { memo, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useReduceMotion } from '../../theme';
import { NATIVE, UI2 } from './tokens';

export function clampProgress(value: number, max = 1): number {
  if (!Number.isFinite(value) || !Number.isFinite(max) || max <= 0) return 0;
  return Math.max(0, Math.min(1, value / max));
}

interface ProgressBarProps {
  value: number;
  max?: number;
  height?: number;
  label?: string;
}

/**
 * 6-high progress bar in field (#F7FAF9) with a teal (#0D9488) fill
 * (Coding tasks/11, section 2.5 #10). Uses native-driver translateX inside a clipped track.
 */
export const ProgressBar = memo(function ProgressBar({
  value,
  max = 1,
  height = 6,
  label = 'Progress',
}: ProgressBarProps) {
  const calm = useReduceMotion();
  const ratio = clampProgress(value, max);
  const [trackW, setTrackW] = useState(0);
  const anim = useRef(new Animated.Value(ratio)).current;

  useEffect(() => {
    if (calm) {
      anim.setValue(ratio);
      return;
    }
    Animated.timing(anim, {
      toValue: ratio,
      duration: 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: NATIVE,
    }).start();
  }, [anim, calm, ratio]);

  const radius = height / 2;
  const pct = Math.round(ratio * 100);

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: pct }}
      onLayout={(e) => setTrackW(e.nativeEvent.layout.width)}
      style={[styles.track, { height, borderRadius: radius }]}
    >
      {trackW > 0 ? (
        <Animated.View
          style={[
            styles.fill,
            {
              width: trackW,
              borderRadius: radius,
              transform: [
                {
                  translateX: anim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-trackW, 0],
                  }),
                },
              ],
            },
          ]}
        />
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  track: {
    width: '100%',
    backgroundColor: UI2.field,
    borderWidth: 1,
    borderColor: UI2.line,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: UI2.accent,
  },
});
