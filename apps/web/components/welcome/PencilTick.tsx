import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { GRAPHITE, PENCIL_FIELD } from './palette';

/**
 * A hand-drawn pencil tick box (spec 11.15, guardian consent): an empty pencil square that gets a
 * pencil tick when tapped, with its words beside it in plain text so they're easy to read. It starts
 * unticked (decided 4 Dec 2026: no pre-ticked boxes).
 */
export function PencilTick({
  label,
  accessibilityLabel,
  checked,
  onToggle,
  disabled,
}: {
  label: string;
  accessibilityLabel?: string;
  checked: boolean;
  onToggle: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled: !!disabled }}
      aria-checked={checked}
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onToggle}
      disabled={disabled}
      hitSlop={6}
      style={styles.row}
    >
      <View style={styles.box}>
        <View style={styles.paper} />
        <Svg width={30} height={30} viewBox="0 0 30 30" style={StyleSheet.absoluteFill}>
          {/* two slightly uneven pencil passes, like the field frames */}
          <Path
            d="M4.6 5.2 C 11 4.4, 19 4.6, 25.6 4.9 C 25.9 11.5, 25.7 18.6, 25.3 25.4 C 18.4 25.9, 11.2 25.6, 4.4 25.2 C 4.1 18.5, 4.3 11.6, 4.6 5.2 Z"
            fill="none"
            stroke={GRAPHITE.g700}
            strokeWidth={1.6}
            strokeLinejoin="round"
          />
          <Path
            d="M3.9 6.1 C 10.8 5.2, 19.6 5.5, 26.2 4.3 M26.4 5.6 C 26.2 12.6, 26.5 19.4, 25.9 26.1 M24.6 26 C 17.6 26.3, 10.4 25.9, 3.6 26.2 M4.9 25.8 C 4.6 18.6, 5 11.4, 4.2 4.7"
            fill="none"
            stroke={GRAPHITE.g500}
            strokeWidth={0.8}
            strokeOpacity={0.7}
            strokeLinecap="round"
          />
          {checked ? (
            <>
              <Path
                d="M8.2 15.6 C 9.6 17.1, 11.2 19.2, 12.6 21.4 C 15.4 15.8, 19.6 10.2, 25.8 5.4"
                fill="none"
                stroke={GRAPHITE.g900}
                strokeWidth={2.4}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Path
                d="M9.1 16.9 C 10.4 18.2, 11.6 19.8, 12.9 22 C 15.9 16.6, 20.1 11.2, 26.4 6.4"
                fill="none"
                stroke={GRAPHITE.g700}
                strokeWidth={0.9}
                strokeOpacity={0.6}
                strokeLinecap="round"
              />
            </>
          ) : null}
        </Svg>
      </View>
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  box: { width: 30, height: 30 },
  paper: { position: 'absolute', left: 5, top: 5, width: 20, height: 20, borderRadius: 3, backgroundColor: PENCIL_FIELD.paper },
  label: { flex: 1, fontSize: 15, lineHeight: 20, color: GRAPHITE.g900 },
});
