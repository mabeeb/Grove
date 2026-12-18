// Progress › Points (04 UI map, Batch D). Live: everything here comes from
// the points ledger (utils/points.ts) and the last streak answer. It replaces the old static
// "60 base · 117 max" card: the owner removed the weekly cap and made points harder to get
// (28 Nov 2026, again on 4 Dec 2026). Only actions the app can really record are listed.
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Flame } from './Guided';
import { Card, Eyebrow, IconName, IconWell, Note, Pill, RowLink } from './ui';
import { radius, type, useTokens } from '../theme';
import {
  nextBonusStepWeek,
  POINTS,
  pointsWeekKey,
  PointsKind,
  PointsLedger,
  sessionPoints,
  summariseWeek,
  totalPoints,
  rulesFor,
  weekStreakBonus,
} from '../utils/points';
import { useAppConfig } from '../utils/appConfig';
import type { StreakResult } from '../utils/streaks';

interface Props {
  ledger: PointsLedger | null;
  streak: StreakResult | null;
  planDays: number | undefined;
  onOpenLibrary: () => void;
  /** Adults only; left out for teens, so the leaderboard is hidden and not locked. */
  onOpenLeaderboard?: () => void;
}

interface EarnRow {
  kind: PointsKind;
  icon: IconName;
  title: string;
  rule: string;
  limit?: number;
}

/** The week streak bonus this week can still earn, or has earned, and why. */
function bonusState(streak: StreakResult | null) {
  if (!streak) return { kind: 'unknown' as const, bonus: 5 };
  const week = streak.this_week;
  const complete = week.planned > 0 && week.done >= week.planned;
  if (complete) return { kind: 'earned' as const, bonus: weekStreakBonus(streak.week_streak) };
  const missed = week.planned - week.done > week.left;
  if (missed) return { kind: 'missed' as const, bonus: 5 };
  return { kind: 'open' as const, bonus: weekStreakBonus(streak.week_streak + 1) };
}

export function PointsPanel({ ledger, streak, planDays, onOpenLibrary, onOpenLeaderboard }: Props) {
  const t = useTokens();
  useAppConfig(); // redraw when the points values change
  const rules = rulesFor();
  const days = Math.min(5, Math.max(1, Math.round(planDays || 3)));
  const week = summariseWeek(ledger ?? { events: [], carried: 0 }, pointsWeekKey());
  const allTime = ledger ? totalPoints(ledger) : 0;
  const weekStreak = streak?.week_streak ?? 0;
  const state = bonusState(streak);
  const streakEnded = Boolean(streak && streak.session_streak === 0 && streak.best_session_streak > 0);

  const rows: EarnRow[] = [
    {
      kind: 'session',
      icon: 'play',
      title: 'Planned sessions',
      rule: `${sessionPoints(days, rules)} each · ${rules.session_week} a week over your ${days} days`,
      limit: days,
    },
    {
      kind: 'session_streak',
      icon: 'redo',
      title: 'Session streak bonus',
      rule: `+${POINTS.sessionStreakBonus} a session once you have 3 or more in a row`,
    },
    {
      kind: 'week_streak',
      icon: 'calendar',
      title: 'Week streak bonus',
      rule: 'Every full week: 5, plus 1 for every 4 weeks in a row',
      limit: 1,
    },
    { kind: 'checkin', icon: 'check', title: 'Daily check-in', rule: `${rules.checkin} a day`, limit: rules.checkin_limit },
    { kind: 'review', icon: 'chart', title: 'Weekly review', rule: `${rules.review}, once a week`, limit: 1 },
    { kind: 'lesson', icon: 'book', title: 'Read a lesson', rule: `${rules.lesson} for each new lesson`, limit: rules.lesson_limit },
    {
      kind: 'quiz',
      icon: 'star',
      title: 'Pass a quiz',
      rule: `${rules.quiz} the first time you get every answer right`,
      limit: rules.quiz_limit,
    },
  ];

  // The step graph: four steps around where the person is (5 -> 6 -> 7 -> 8 ...).
  const stepIndex = Math.floor(weekStreak / 4);
  const firstStep = Math.max(0, stepIndex - 1);
  const steps = [0, 1, 2, 3].map((i) => {
    const index = firstStep + i;
    return { index, bonus: 5 + index, from: Math.max(1, index * 4), to: index * 4 + 3 };
  });
  const nextStepWeek = nextBonusStepWeek(weekStreak);

  let bonusLine: string;
  if (state.kind === 'earned') bonusLine = `Full week done: +${state.bonus} week streak bonus.`;
  else if (state.kind === 'missed') bonusLine = 'This week can’t count toward the week streak. A full week next week earns +5.';
  else if (weekStreak === 0) bonusLine = 'Finish every planned session this week for a +5 week streak bonus.';
  else bonusLine = `Week streak bonus: +${state.bonus} when you finish this week.`;

  return (
    <>
      <Card>
        <View style={styles.rowBetween}>
          <Eyebrow>This week</Eyebrow>
          <Pill tone="soft" label="Resets Monday 00:00 WAT" />
        </View>
        <View style={styles.totalRow}>
          <Text
            style={[type.display, { color: t.text, fontVariant: ['tabular-nums'] }]}
            accessibilityLabel={`${week.total} points this week`}
          >
            {week.total}
          </Text>
          <Text style={[type.bodySmall, { color: t.text2, paddingBottom: 6 }]}>
            {week.total === 1 ? 'point' : 'points'} · {allTime} in total
          </Text>
        </View>
        <View style={[styles.bonusRow, { backgroundColor: t.flameSoft }]}>
          <Flame size={26} />
          <Text style={[type.bodySmall, { color: t.flameInk, flex: 1, fontWeight: '600' }]}>{bonusLine}</Text>
        </View>
        {streakEnded ? (
          <Text style={[type.note, { color: t.text2 }]}>
            A new streak starts today. Your best is {streak!.best_session_streak}{' '}
            {streak!.best_session_streak === 1 ? 'session' : 'sessions'}.
          </Text>
        ) : null}
        {streak && streak.this_week.protected > 0 ? (
          <Note tone="protect">Rest day for your health. Your streak and bonus are safe.</Note>
        ) : null}
        <Text style={[type.note, { color: t.text3 }]}>
          There’s no weekly cap. Each action has its own limit, and only the week streak bonus keeps growing.
        </Text>
      </Card>

      {onOpenLeaderboard ? (
        <RowLink
          icon="star"
          iconBg={t.primarySoft}
          iconColor={t.primary}
          title="Leaderboard"
          sub="Every week is a fresh start"
          onPress={onOpenLeaderboard}
        />
      ) : null}

      <Card>
        <Eyebrow>How you earn points</Eyebrow>
        <View style={{ gap: 12 }}>
          {rows.map((row) => {
            const got = week.byKind[row.kind];
            const full = typeof row.limit === 'number' && got.count >= row.limit;
            return (
              <View key={row.kind} style={styles.earnRow}>
                <IconWell
                  name={row.icon}
                  bg={full ? t.primarySoft : t.fill}
                  color={full ? t.primaryText : t.text2}
                  size={38}
                />
                <View style={{ flex: 1, gap: 1 }}>
                  <Text style={[type.bodySmall, { color: t.text, fontWeight: '600' }]}>{row.title}</Text>
                  <Text style={[type.note, { color: t.text3 }]}>
                    {row.rule}
                    {typeof row.limit === 'number' && row.kind !== 'week_streak' && row.kind !== 'review'
                      ? ` · up to ${row.limit} a week`
                      : ''}
                  </Text>
                </View>
                <View style={styles.earnRight}>
                  <Text
                    style={[
                      type.subheading,
                      { color: got.points > 0 ? t.primaryText : t.text3, fontVariant: ['tabular-nums'] },
                    ]}
                  >
                    +{got.points}
                  </Text>
                  {typeof row.limit === 'number' ? (
                    <Text style={[type.note, { color: t.text3, fontVariant: ['tabular-nums'] }]}>
                      {got.count} of {row.limit}
                    </Text>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
        {week.byKind.lesson.count < rules.lesson_limit ? (
          <Text style={[type.note, { color: t.primaryText, fontWeight: '600' }]} onPress={onOpenLibrary} accessibilityRole="link">
            Open the Library for lessons and quizzes
          </Text>
        ) : null}
      </Card>

      <Card>
        <Eyebrow>Your streak bonus grows</Eyebrow>
        <View style={styles.graph} accessible accessibilityLabel={`Week streak ${weekStreak}. Next step: +${weekStreakBonus(nextStepWeek)} from week ${nextStepWeek}.`}>
          {steps.map((step, i) => {
            const here = step.index === stepIndex;
            return (
              <View key={step.index} style={styles.graphCol}>
                {here ? <Pill tone="streak" label="You are here" /> : <View style={{ height: 26 }} />}
                <View
                  style={[
                    styles.bar,
                    {
                      height: 36 + i * 18,
                      backgroundColor: here ? t.flame : step.index < stepIndex ? t.primary : t.fill,
                      borderColor: here ? t.flame : t.line,
                    },
                  ]}
                >
                  <Text
                    style={[
                      type.subheading,
                      { color: here || step.index < stepIndex ? t.onPrimary : t.text2, fontVariant: ['tabular-nums'] },
                    ]}
                  >
                    +{step.bonus}
                  </Text>
                </View>
                <Text style={[type.note, { color: t.text3, textAlign: 'center' }]}>
                  wk {step.from}–{step.to}
                </Text>
              </View>
            );
          })}
        </View>
        <Text style={[type.note, { color: t.text2 }]}>
          {weekStreak === 1 ? '1 full week' : `${weekStreak} full weeks`} in a row. Next step: +{weekStreakBonus(nextStepWeek)} from week {nextStepWeek}.
        </Text>
      </Card>

      <Note tone="protect" title="What never earns points">
        Extra workouts, “Make it harder”, pushing through pain, opening the app, food scans, photos and runs earn nothing, so nobody is pushed to overtrain.
      </Note>
    </>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  totalRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  bonusRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radius.md, padding: 12 },
  earnRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  earnRight: { alignItems: 'flex-end', minWidth: 48 },
  graph: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingTop: 4 },
  graphCol: { flex: 1, alignItems: 'center', gap: 6 },
  bar: {
    alignSelf: 'stretch',
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 8,
  },
});
