import React, { memo } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { AUTH_FONT, UI2 } from './tokens';

interface ListRowProps {
  title: string;
  line?: string;
  icon?: React.ReactNode;
  iconBg?: string;
  right?: React.ReactNode;
  chevron?: boolean;
  divider?: boolean;
  danger?: boolean;
  onPress?: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

const ChevronRight = (
  <Svg
    width={18}
    height={18}
    viewBox="0 0 24 24"
    fill="none"
    stroke={UI2.ink3}
    strokeWidth={2.2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <Path d="M9 6l6 6-6 6" />
  </Svg>
);

/**
 * List row with a 38 icon tile in infoBg, a 15/700 title, a 13 line,
 * a chevron, and optional divider (Coding tasks/11, section 2.5 #8).
 */
export const ListRow = memo(function ListRow({
  title,
  line,
  icon,
  iconBg,
  right,
  chevron = true,
  divider = false,
  danger = false,
  onPress,
  disabled = false,
  accessibilityLabel,
  style,
}: ListRowProps) {
  const a11y = accessibilityLabel ?? (line ? `${title}. ${line}` : title);
  const bg = iconBg ?? (danger ? UI2.dangerBg : UI2.infoBg);

  const content = (
    <View style={[styles.row, disabled && { opacity: 0.5 }, style]}>
      {icon ? <View style={[styles.iconTile, { backgroundColor: bg }]}>{icon}</View> : null}
      <View style={styles.textCol}>
        <Text style={[styles.title, danger && { color: UI2.danger }]}>{title}</Text>
        {line ? <Text style={styles.line}>{line}</Text> : null}
      </View>
      {right}
      {chevron ? ChevronRight : null}
    </View>
  );

  return (
    <View>
      {onPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={a11y}
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={onPress}
          style={({ pressed }) => [
            styles.hit,
            pressed && { opacity: 0.78 },
          ]}
        >
          {content}
        </Pressable>
      ) : (
        <View accessible accessibilityLabel={a11y} style={styles.hit}>
          {content}
        </View>
      )}
      {divider ? <View style={[styles.divider, icon ? { marginLeft: 50 } : null]} /> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  hit: {
    minHeight: 56,
    minWidth: 44,
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : null),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  iconTile: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: AUTH_FONT.sans,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    color: UI2.ink,
  },
  line: {
    fontFamily: AUTH_FONT.sans,
    fontSize: 13,
    lineHeight: 18,
    color: UI2.ink2,
  },
  divider: {
    height: 1,
    backgroundColor: UI2.line,
  },
});
