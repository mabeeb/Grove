// Home's streak card: the avatar, the streak, Ayo's line, this week's days and the streak goal.
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Avatar, AvatarLook } from './Avatar';
import { Ayo, Speech } from './Guide';
import { Flame } from './Guided';
import { getData, STORAGE_KEYS } from '../utils/storage';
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

export function StreakCard({ name, trainingDays, refreshKey }: { name?: string; trainingDays: string[]; refreshKey: number }) {
  const t = useTokens();
  const [look, setLook] = useState<AvatarLook | null>(null);
  const [log, setLog] = useState<ActivityLog | null>(null);
  const [streak, setStreak] = useState<StreakResult | null>(null);
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      setLook(await getData<AvatarLook>(STORAGE_KEYS.AVATAR).catch(() => null));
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
  const message = streak?.message ?? 'Your first session starts your streak.';
  const week = thisWeek();
  const done = new Set(log?.done ?? []);
  const prot = new Set(log?.protected ?? []);
  const goal = streak?.goal;

  return (
    <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.line }]}>
      <View style={styles.row}>
        <View style={[styles.row, { gap: 12 }]}>
          <Avatar look={look} size={52} celebrate={count} />
          <View>
            <Text style={[type.label, { color: t.text3 }]}>Today</Text>
            <Text style={[type.subheading, { color: t.text }]}>Hi {name || 'there'}</Text>
          </View>
        </View>
        <View style={[styles.row, { gap: 4 }]} accessible accessibilityLabel={`${count} ${count === 1 ? 'session' : 'sessions'} in a row`}>
          <Flame size={22} />
          <Text style={[type.heading, { color: t.accent, fontVariant: ['tabular-nums'] }]}>{count}</Text>
        </View>
      </View>

      <View style={styles.guideRow}>
        <Ayo mood={typing ? 'talk' : streak?.today.done ? 'cheer' : streak?.today.protected ? 'care' : 'idle'} size={64} />
        <Speech text={message} onTyping={setTyping} />
      </View>

      <View style={styles.week}>
        {week.map((d) => {
          const planned = trainingDays.includes(d.name);
          const isDone = done.has(d.iso);
          const isProt = prot.has(d.iso) && !isDone;
          const label = `${d.name}: ${isDone ? 'done' : isProt ? 'rest day for your health' : planned ? 'planned' : 'rest day'}`;
          return (
            <View key={d.name} style={styles.dayCol} accessible accessibilityLabel={label}>
              <Text style={[type.note, { color: d.isToday ? t.text : t.text3, fontWeight: d.isToday ? '600' : '400' }]}>{d.name.charAt(0)}</Text>
              <View style={[styles.dot, { backgroundColor: t.fill },
                planned && { backgroundColor: t.surface, borderWidth: 2, borderColor: t.primary },
                isProt && { backgroundColor: t.surface, borderWidth: 2, borderColor: t.warning, borderStyle: 'dashed' },
                isDone && { backgroundColor: t.primary, borderWidth: 0 }]}>
                {isDone ? <Text style={{ color: t.onPrimary, fontWeight: '700', fontSize: 13 }}>✓</Text> : null}
              </View>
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
            <View style={[styles.barFill, { backgroundColor: t.accent, width: `${Math.round((goal.progress / goal.weeks) * 100)}%` }]} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { width: '100%', maxWidth: 600, borderWidth: 1, borderRadius: 16, padding: 16, gap: 14, marginBottom: 16 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  guideRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  week: { flexDirection: 'row', justifyContent: 'space-between' },
  dayCol: { alignItems: 'center', gap: 4, flex: 1 },
  dot: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4 },
});
