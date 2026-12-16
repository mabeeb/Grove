import React, { memo, useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useReduceMotion } from '../../theme';
import { AUTH_FONT, NATIVE, UI2 } from './tokens';

export interface SegmentOption<T extends string = string> {
  value: T;
  label: string;
}

export function resolveSegmentIndex<T extends string>(
  options: readonly SegmentOption<T>[],
  value: T,
): number {
  const idx = options.findIndex((o) => o.value === value);
  return idx >= 0 ? idx : 0;
}

interface SegmentedProps<T extends string = string> {
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel?: string;
}

function SegmentedInner<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: SegmentedProps<T>) {
  const calm = useReduceMotion();
  const [trackW, setTrackW] = useState(0);
  const activeIndex = resolveSegmentIndex(options, value);
  const segW = options.length > 0 && trackW > 8 ? (trackW - 8) / options.length : 0;
  const slideX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const target = activeIndex * segW;
    if (calm) {
      slideX.setValue(target);
      return;
    }
    Animated.spring(slideX, {
      toValue: target,
      friction: 7,
      tension: 130,
      useNativeDriver: NATIVE,
    }).start();
  }, [activeIndex, calm, segW, slideX]);

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      onLayout={(e) => setTrackW(e.nativeEvent.layout.width)}
      style={styles.track}
    >
      {segW > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.bubble,
            styles.bubbleShadow,
            { width: segW, transform: [{ translateX: slideX }] },
          ]}
        />
      ) : null}
      {options.map((opt, idx) => {
        const selected = idx === activeIndex;
        return (
          <Pressable
            key={opt.value}
            accessibilityRole="tab"
            accessibilityLabel={opt.label}
            accessibilityState={{ selected }}
            onPress={() => onChange(opt.value)}
            style={styles.segment}
          >
            <Text style={[styles.label, selected && styles.labelSelected]} numberOfLines={1}>
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * In-page tabs as a frosted glass track with a white sliding bubble
 * (Coding tasks/11, sections 2.5 #11 & 2.6).
 */
export const Segmented = memo(SegmentedInner) as typeof SegmentedInner;

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: UI2.glassBorder,
    backgroundColor: 'rgba(255, 255, 255, 0.68)',
    ...(Platform.OS === 'web'
      ? ({ backdropFilter: 'blur(16px) saturate(160%)' } as object)
      : { backgroundColor: 'rgba(255, 255, 255, 0.86)' }),
  },
  bubble: {
    position: 'absolute',
    left: 4,
    top: 4,
    bottom: 4,
    borderRadius: 14,
    backgroundColor: UI2.card,
  },
  bubbleShadow:
    Platform.OS === 'web'
      ? ({ boxShadow: '0 2px 8px rgba(17,24,39,0.08)' } as object)
      : {
          shadowColor: '#111827',
          shadowOpacity: 0.08,
          shadowRadius: 6,
          shadowOffset: { width: 0, height: 2 },
          elevation: 2,
        },
  segment: {
    flex: 1,
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer', userSelect: 'none' } as object) : null),
  },
  label: {
    fontFamily: AUTH_FONT.sans,
    fontSize: 12,
    fontWeight: '600',
    color: UI2.ink2,
  },
  labelSelected: {
    color: UI2.accent,
  },
});
