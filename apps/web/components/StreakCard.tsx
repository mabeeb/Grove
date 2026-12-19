// Today's streak: two number tiles, then this week's days, the goal and the rule
// that keeps it fair. The engine works the numbers out; this card only shows them.
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { StatTile } from './ui2/StatTile';
import { Flame } from './Guided';
import { Card, Icon, Pill } from './ui';
import { ActivityLog, fetchStreaks, getActivity, startTracking, StreakResult } from '../utils/streaks';
import { localIsoDate } from '../utils/planEngine';
import { type, useTokens } from '../theme';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function thisWeek(today = new Date()): { name: string; iso: string; isToday: boolean }[] {
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  return WEEKDAYS.map((name, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return { name, iso: localIsoDate(d), isToday: localIsoDate(d) === localIsoDate(today) };
  });
}

export function StreakCard({ trainingDays, refreshKey, tiles = true }: { trainingDays: string[]; refreshKey: number; tiles?: boolean }) {
  const t = useTokens();
  const [log, setLog] = useState<ActivityLog | null>(null);
  const [streak, setStreak] = useState<StreakResult | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      await startTracking().catch(() => {});
      const activity = await getActivity();
      const result = await fetchStreaks(trainingDays);
      if (!active) return;
      setLog(activity);
      setStreak(result);
    })();
    return () => { active = false; };
  }, [refreshKey, trainingDays.join(',')]);

  const count = streak?.session_streak ?? 0;
  const weeks = streak?.week_streak ?? 0;
  const message = streak?.message ?? 'Your first session starts your streak.';
  const week = thisWeek();
  const done = new Set(log?.done ?? []);
  const prot = new Set(log?.protected ?? []);
  const goal = streak?.goal;

  return (
    <>
    {tiles ? <View style={styles.tiles}>
      <StatTile value={count} label={`${count === 1 ? 'session' : 'sessions'} in a row`} icon={<Flame size={26} />} />
      <StatTile value={weeks} label={`full ${weeks === 1 ? 'week' : 'weeks'}`} />
    </View> : null}
    <Card style={{ gap: 14 }}>
      <View style={styles.row}>
        <Text style={[type.subheading, { color: t.text, flex: 1 }]}>{message}</Text>
        {goal ? <Pill tone="soft" label={goal.reached ? `Goal reached` : `Goal ${goal.weeks} wks`} /> : null}
      </View>

      <View style={styles.week}>
        {week.map((d) => {
          const planned = trainingDays.includes(d.name);
          const isDone = done.has(d.iso);
          const isProt = prot.has(d.iso) && !isDone;
          const isToday = d.isToday && planned && !isDone && !isProt;
          const label = `${d.name}${d.isToday ? ', today' : ''}: ${isDone ? 'done' : isProt ? 'rest day for your health, streak protected' : planned ? 'planned' : 'rest day'}`;
          return (
            <View key={d.name} style={styles.dayCol} accessible accessibilityLabel={label}>
              <View style={[styles.dot, { backgroundColor: t.fill },
                planned && { backgroundColor: t.surface, borderWidth: 2, borderColor: t.lineStrong },
                isToday && { backgroundColor: t.primarySoft, borderWidth: 2.5, borderColor: t.primary },
                isProt && { backgroundColor: t.infoSoft, borderWidth: 0 },
                isDone && { backgroundColor: t.primary, borderWidth: 0 }]}>
                {isDone ? <Icon name="check" color={t.onPrimary} size={16} stroke={3.2} />
                  : isProt ? <Icon name="shield" color={t.warning} size={16} stroke={2.2} />
                  : isToday ? <Icon name="play" color={t.primary} size={13} /> : null}
              </View>
              <Text style={[type.label, { fontSize: 12, color: d.isToday ? t.primaryText : t.text3 }]}>
                {d.isToday ? 'Today' : d.name}
              </Text>
            </View>
          );
        })}
      </View>

      {goal ? (
        <View style={{ gap: 6 }}>
          <View style={styles.row}>
            <Text style={[type.label, { color: t.text3 }]}>Streak goal</Text>
            <Text style={[type.note, { color: t.text2 }]}>{goal.progress} of {goal.weeks} weeks</Text>
          </View>
          <View style={[styles.bar, { backgroundColor: t.fill }]}>
            <View style={[styles.barFill, { backgroundColor: t.primary, width: `${Math.round((goal.progress / goal.weeks) * 100)}%` }]} />
          </View>
        </View>
      ) : null}

      <View style={[styles.rule, { borderTopColor: t.line }]}>
        <Icon name="shield" color={t.primary} size={16} />
        <Text style={[type.note, { color: t.text2, flex: 1 }]}>Rest days and check-in rest days never break your streak.</Text>
      </View>
    </Card>
    </>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  week: { flexDirection: 'row', justifyContent: 'space-between' },
  dayCol: { alignItems: 'center', gap: 6, flex: 1 },
  dot: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  bar: { height: 6, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3 },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 12, borderTopWidth: 1 },
});