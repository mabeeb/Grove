import React, { memo, useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useReduceMotion } from '../../theme';
import { NATIVE, UI2 } from './tokens';

interface ToggleProps {
  value: boolean;
  onValueChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}

/**
 * Teal switch with a 44x44+ tap target and calm-mode support
 * (Coding tasks/11, section 2.5 #12).
 */
export const Toggle = memo(function Toggle({
  value,
  onValueChange,
  label,
  disabled = false,
}: ToggleProps) {
  const calm = useReduceMotion();
  const knobX = useRef(new Animated.Value(value ? 20 : 0)).current;

  useEffect(() => {
    const target = value ? 20 : 0;
    if (calm) {
      knobX.setValue(target);
      return;
    }
    Animated.spring(knobX, {
      toValue: target,
      friction: 6,
      tension: 160,
      useNativeDriver: NATIVE,
    }).start();
  }, [calm, knobX, value]);

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled }}
      aria-checked={value}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      style={styles.hit}
    >
      <View
        style={[
          styles.track,
          { backgroundColor: value ? UI2.accent : 'rgba(17, 24, 39, 0.18)' },
          disabled && { opacity: 0.5 },
        ]}
      >
        <Animated.View
          style={[
            styles.thumb,
            styles.thumbShadow,
            { transform: [{ translateX: knobX }] },
          ]}
        />
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  hit: {
    minWidth: 52,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : null),
  },
  track: {
    width: 50,
    height: 30,
    borderRadius: 15,
    padding: 3,
    justifyContent: 'center',
  },
  thumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: UI2.card,
  },
  thumbShadow:
    Platform.OS === 'web'
      ? ({ boxShadow: '0 2px 6px rgba(17,24,39,0.18)' } as object)
      : {
          shadowColor: '#111827',
          shadowOpacity: 0.18,
          shadowRadius: 4,
          shadowOffset: { width: 0, height: 2 },
          elevation: 2,
        },
});
