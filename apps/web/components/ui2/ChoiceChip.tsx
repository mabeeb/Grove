import React, { memo, useCallback, useRef } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useReduceMotion } from '../../theme';
import { AUTH_FONT, NATIVE, UI2, UI2_LAYOUT, glassSurface } from './tokens';

interface ChoiceChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

const SmallCheck = (
  <Svg
    width={12}
    height={12}
    viewBox="0 0 24 24"
    fill="none"
    stroke="#FFFFFF"
    strokeWidth={3.2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <Path d="M5 12l5 5L20 7" />
  </Svg>
);

/**
 * White glass chip, 44 high, with accent ring and tick when chosen
 * (Coding tasks/11, sections 2.4 & 2.5 #6).
 */
export const ChoiceChip = memo(function ChoiceChip({
  label,
  selected,
  onPress,
  disabled = false,
  accessibilityLabel,
  style,
}: ChoiceChipProps) {
  const calm = useReduceMotion();
  const scale = useRef(new Animated.Value(1)).current;

  const pressIn = useCallback(() => {
    if (calm || disabled) return;
    Animated.timing(scale, {
      toValue: 0.97,
      duration: 90,
      easing: Easing.out(Easing.quad),
      useNativeDriver: NATIVE,
    }).start();
  }, [calm, disabled, scale]);

  const pressOut = useCallback(() => {
    if (calm) return;
    Animated.spring(scale, {
      toValue: 1,
      friction: 4,
      tension: 180,
      useNativeDriver: NATIVE,
    }).start();
  }, [calm, scale]);

  return (
    <Animated.View style={[{ transform: [{ scale }] }, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ selected, disabled }}
        {...(Platform.OS === 'web' ? { 'aria-pressed': selected } : null)}
        disabled={disabled}
        onPress={onPress}
        onPressIn={pressIn}
        onPressOut={pressOut}
        style={[
          styles.chip,
          glassSurface(14),
          selected ? styles.selected : styles.unselected,
          disabled && { opacity: 0.5 },
        ]}
      >
        {selected ? <View style={styles.tickDisc}>{SmallCheck}</View> : null}
        <Text style={[styles.label, selected && styles.labelSelected]}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  chip: {
    height: 44,
    minWidth: 44,
    paddingHorizontal: 14,
    borderRadius: UI2_LAYOUT.radiusBox,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer', userSelect: 'none' } as object) : null),
  },
  unselected: {
    borderWidth: 1,
    borderColor: UI2.line,
  },
  selected: {
    borderWidth: 1.5,
    borderColor: UI2.accent,
    ...(Platform.OS === 'web'
      ? ({ boxShadow: `0 0 0 3px ${UI2.ring}` } as object)
      : null),
  },
  tickDisc: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: UI2.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: AUTH_FONT.sans,
    fontSize: 13,
    fontWeight: '600',
    color: UI2.ink2,
  },
  labelSelected: {
    color: UI2.accent,
  },
});
