import React, { memo, useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useReduceMotion } from '../../theme';
import { AUTH_FONT, NATIVE, UI2 } from './tokens';

export type WeekDayState = 'done' | 'rest' | 'planned' | 'today';

export interface WeekStripDay {
  key: string;
  letter: string;
  name?: string;
  state: WeekDayState;
}

export function describeWeekDay(day: WeekStripDay): string {
  const title = day.name ?? day.letter;
  if (day.state === 'done') return `${title}: Done`;
  if (day.state === 'rest') return `${title}: Rest day`;
  if (day.state === 'today') return `${title}: Today`;
  return `${title}: Planned`;
}

const WhiteTick = (
  <Svg
    width={16}
    height={16}
    viewBox="0 0 24 24"
    fill="none"
    stroke="#FFFFFF"
    strokeWidth={3}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <Path d="M5 12l5 5L20 7" />
  </Svg>
);

const DayCell = memo(function DayCell({
  day,
  onPress,
}: {
  day: WeekStripDay;
  onPress?: (day: WeekStripDay) => void;
}) {
  const calm = useReduceMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const prevState = useRef<WeekDayState>(day.state);

  useEffect(() => {
    const wasDone = prevState.current === 'done';
    prevState.current = day.state;

    if (calm) {
      scale.stopAnimation();
      scale.setValue(1);
      return;
    }

    if (day.state === 'done' && !wasDone) {
      scale.stopAnimation();
      Animated.sequence([
        Animated.timing(scale, {
          toValue: 1.15,
          duration: 140,
          easing: Easing.out(Easing.quad),
          useNativeDriver: NATIVE,
        }),
        Animated.spring(scale, {
          toValue: 1,
          friction: 4,
          tension: 180,
          useNativeDriver: NATIVE,
        }),
      ]).start();
      return;
    }

    if (day.state === 'today') {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(scale, {
            toValue: 1.07,
            duration: 950,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: NATIVE,
          }),
          Animated.timing(scale, {
            toValue: 1,
            duration: 950,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: NATIVE,
          }),
        ]),
      );
      loop.start();
      return () => loop.stop();
    }

    scale.stopAnimation();
    scale.setValue(1);
  }, [calm, day.state, scale]);

  const done = day.state === 'done';
  const rest = day.state === 'rest';
  const today = day.state === 'today';

  const circle = (
    <Animated.View
      style={[
        styles.circle,
        done && styles.circleDone,
        rest && styles.circleRest,
        !done && !rest && !today && styles.circlePlanned,
        today && styles.circleToday,
        { transform: [{ scale }] },
      ]}
    >
      {done ? WhiteTick : rest ? <View style={styles.dash} /> : null}
    </Animated.View>
  );

  const labelStyle = [
    styles.letter,
    (done || today) && { color: UI2.accent },
  ];

  const a11y = describeWeekDay(day);

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={a11y}
        onPress={() => onPress(day)}
        style={styles.cellInteractive}
      >
        {circle}
        <Text style={labelStyle}>{day.letter}</Text>
      </Pressable>
    );
  }

  return (
    <View style={styles.cell} accessible accessibilityLabel={a11y}>
      {circle}
      <Text style={labelStyle}>{day.letter}</Text>
    </View>
  );
});

interface WeekStripProps {
  days: WeekStripDay[];
  onDayPress?: (day: WeekStripDay) => void;
}

/**
 * Seven 36-point day circles with letters underneath (Coding tasks/11, sections 2.5 #5 & 2.6):
 * Done (teal fill + white tick, pops 1.15 -> 1), Rest (field circle + dash),
 * Planned (outline), Today (accent ring with gentle pulse; still in calm mode).
 */
export const WeekStrip = memo(function WeekStrip({ days, onDayPress }: WeekStripProps) {
  return (
    <View style={styles.row}>
      {days.map((day) => (
        <DayCell key={day.key} day={day} onPress={onDayPress} />
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  cell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 56,
  },
  cellInteractive: {
    flex: 1,
    minWidth: 44,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : null),
  },
  circle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleDone: {
    backgroundColor: UI2.accent,
  },
  circleRest: {
    backgroundColor: UI2.field,
  },
  circlePlanned: {
    borderWidth: 1.5,
    borderColor: UI2.line,
    backgroundColor: 'transparent',
  },
  circleToday: {
    borderWidth: 2,
    borderColor: UI2.accent,
    backgroundColor: UI2.card,
  },
  dash: {
    width: 12,
    height: 2,
    borderRadius: 1,
    backgroundColor: UI2.ink3,
  },
  letter: {
    fontFamily: AUTH_FONT.sans,
    fontSize: 12,
    fontWeight: '600',
    color: UI2.ink2,
  },
});
