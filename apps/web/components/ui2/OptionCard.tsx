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
import { AUTH_FONT, NATIVE, UI2, UI2_LAYOUT, cardShadow } from './tokens';

interface OptionCardProps {
  title: string;
  note?: string;
  selected: boolean;
  onPress: () => void;
  icon?: React.ReactNode;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

const WhiteCheck = (
  <Svg
    width={14}
    height={14}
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
 * Solid white option card with a 17 title, 13 note, and accent ring + tick when chosen
 * (Coding tasks/11, section 2.5 #7).
 */
export const OptionCard = memo(function OptionCard({
  title,
  note,
  selected,
  onPress,
  icon,
  disabled = false,
  accessibilityLabel,
  style,
}: OptionCardProps) {
  const calm = useReduceMotion();
  const scale = useRef(new Animated.Value(1)).current;

  const pressIn = useCallback(() => {
    if (calm || disabled) return;
    Animated.timing(scale, {
      toValue: 0.985,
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

  const a11y = accessibilityLabel ?? (note ? `${title}. ${note}` : title);

  return (
    <Animated.View style={[{ transform: [{ scale }] }, style]}>
      <Pressable
        accessibilityRole="radio"
        accessibilityLabel={a11y}
        accessibilityState={{ selected, disabled }}
        disabled={disabled}
        onPress={onPress}
        onPressIn={pressIn}
        onPressOut={pressOut}
        style={[
          styles.card,
          cardShadow,
          selected ? styles.cardSelected : styles.cardDefault,
          disabled && { opacity: 0.55 },
        ]}
      >
        {icon ? <View style={styles.iconSlot}>{icon}</View> : null}
        <View style={styles.textCol}>
          <Text style={styles.title}>{title}</Text>
          {note ? <Text style={styles.note}>{note}</Text> : null}
        </View>
        <View style={[styles.radio, selected && styles.radioSelected]}>
          {selected ? WhiteCheck : null}
        </View>
      </Pressable>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  card: {
    minHeight: 56,
    backgroundColor: UI2.card,
    borderRadius: UI2_LAYOUT.radiusTile,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer', userSelect: 'none' } as object) : null),
  },
  cardDefault: {
    borderWidth: 1,
    borderColor: UI2.line,
  },
  cardSelected: {
    borderWidth: 2,
    borderColor: UI2.accent,
    ...(Platform.OS === 'web'
      ? ({ boxShadow: `0 0 0 3px ${UI2.ring}, 0 14px 34px rgba(20,90,70,0.10)` } as object)
      : null),
  },
  iconSlot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontFamily: AUTH_FONT.sans,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
    color: UI2.ink,
  },
  note: {
    fontFamily: AUTH_FONT.sans,
    fontSize: 13,
    lineHeight: 18,
    color: UI2.ink2,
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: UI2.line,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: UI2.field,
  },
  radioSelected: {
    backgroundColor: UI2.accent,
    borderColor: UI2.accent,
  },
});
