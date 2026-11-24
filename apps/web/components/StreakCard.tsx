// Home's streak card (UI 2.0): the flame and count, Ayo's line, this week's days, the goal and the rule
// that keeps it fair. The engine works the numbers out; this card only shows them.
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ayo, Speech } from './Guide';
import { Flame } from './Guided';
import { Icon, Pill } from './ui';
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

export function StreakCard({ trainingDays, refreshKey }: { trainingDays: string[]; refreshKey: number }) {
  const t = useTokens();
  const [log, setLog] = useState<ActivityLog | null>(null);
  const [streak, setStreak] = useState<StreakResult | null>(null);
  const [typing, setTyping] = useState(false);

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
  const sub = count > 0 ? `in a row · ${weeks} full ${weeks === 1 ? 'week' : 'weeks'}` : 'in a row';

  return (
    <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.line }]}>
      <View style={styles.row}>
        <View style={[styles.row, { gap: 12, justifyContent: 'flex-start', flex: 1 }]} accessible
          accessibilityLabel={`${count} ${count === 1 ? 'session' : 'sessions'} in a row, ${weeks} full ${weeks === 1 ? 'week' : 'weeks'}`}>
          <Flame size={36} />
          <View style={{ flex: 1 }}>
            <Text style={[type.heading, { color: t.text, fontSize: 24, lineHeight: 28, fontVariant: ['tabular-nums'] }]}>
              {count} {count === 1 ? 'session' : 'sessions'}
            </Text>
            <Text style={[type.note, { color: t.text3 }]}>{sub}</Text>
          </View>
        </View>
        {goal ? <Pill tone="soft" label={goal.reached ? `Goal reached` : `Goal ${goal.weeks} wks`} /> : null}
      </View>

      <View style={styles.guideRow}>
        <Ayo mood={typing ? 'talk' : streak?.today.done ? 'cheer' : streak?.today.protected ? 'care' : 'idle'} size={56} />
        <Speech text={message} onTyping={setTyping} />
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
                isProt && { backgroundColor: t.accentSoft, borderWidth: 0 },
                isDone && { backgroundColor: t.primary, borderWidth: 0 }]}>
                {isDone ? <Icon name="check" color={t.onPrimary} size={16} stroke={3.2} />
                  : isProt ? <Icon name="shield" color={t.accent} size={16} stroke={2.2} />
                  : isToday ? <Icon name="play" color={t.primary} size={13} /> : null}
              </View>
              <Text style={[type.label, { textTransform: 'none', letterSpacing: 0, color: d.isToday ? t.primaryText : t.text3 }]}>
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
        <Icon name="shield" color={t.accent} size={16} />
        <Text style={[type.note, { color: t.text2, flex: 1 }]}>Rest days and check-in rest days never break your streak.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { width: '100%', borderWidth: 1, borderRadius: 20, padding: 16, gap: 14 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  guideRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  week: { flexDirection: 'row', justifyContent: 'space-between' },
  dayCol: { alignItems: 'center', gap: 6, flex: 1 },
  dot: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4 },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 12, borderTopWidth: 1 },
});
