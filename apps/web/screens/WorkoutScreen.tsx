import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getData, removeData, saveData, STORAGE_KEYS } from '../utils/storage';
import { PLAN_CACHE_KEY, localIsoDate } from '../utils/planEngine';
import { loadExerciseLibrary } from '../data/exercisesData';
import { resolveWorkoutScreenSession } from '../utils/checkinHelpers';
import { fetchStreaks, recordWorkoutDone, StreakResult } from '../utils/streaks';
import { Avatar, AvatarLook } from '../components/Avatar';
import { Ayo } from '../components/Guide';
import { Button, Flame } from '../components/Guided';
import { Adire, Card, Eyebrow, Note, Page, Pill } from '../components/ui';
import { radius, type, useTokens } from '../theme';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// The plan's sessions use Mon..Sun; JavaScript's getDay() counts from Sunday (0).
function todayWeekday(): string {
  return WEEKDAYS[(new Date().getDay() + 6) % 7];
}

// The next planned session after today, looking up to a week ahead.
function nextSessionAfterToday(schedule: any[]): any | null {
  const start = WEEKDAYS.indexOf(todayWeekday());
  for (let step = 1; step <= 7; step++) {
    const day = WEEKDAYS[(start + step) % 7];
    const found = schedule.find((d: any) => d.weekday === day);
    if (found) return found;
  }
  return null;
}

export default function WorkoutScreen({ navigation }: any) {
  const t = useTokens();
  const insets = useSafeAreaInsets();
  const [trainingDays, setTrainingDays] = useState<string[]>([]);
  const [look, setLook] = useState<AvatarLook | null>(null);
  const [nickname, setNickname] = useState('');
  const [streak, setStreak] = useState<StreakResult | null>(null);
  const [restDay, setRestDay] = useState(false);
  const [nextSession, setNextSession] = useState<any>(null);
  const [mostlySitting, setMostlySitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sessionTitle, setSessionTitle] = useState("Today's Session");
  const [sessionMinutes, setSessionMinutes] = useState<number>(20);
  const [exercises, setExercises] = useState<any[]>([]);
  const [skippedNames, setSkippedNames] = useState<string[]>([]);
  const [replacedItems, setReplacedItems] = useState<Array<{ fromId: string; fromName: string; toId: string; toName: string }>>([]);
  const [wentLighter, setWentLighter] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [hurtsReported, setHurtsReported] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadSession() {
      const todayIso = localIsoDate();
      const weekday = todayWeekday();
      const checkinSession =
        navigation?.getState?.()?.routes?.find((r: any) => r.name === 'Workout')?.params?.checkinWorkout ||
        (await getData('@workout_app_checkin_session'));

      const [cachedPlan, checkin, library, answers] = await Promise.all([
        getData(PLAN_CACHE_KEY),
        getData('@workout_app_last_checkin'),
        loadExerciseLibrary(),
        getData(STORAGE_KEYS.USER_ANSWERS),
      ]);

      if (!active) return;
      setMostlySitting(Boolean(answers?.mostly_sitting));
      setNickname(answers?.nickname || '');
      setTrainingDays(((cachedPlan?.schedule || cachedPlan?.raw?.formatted_schedule || []) as any[]).map((d) => d.weekday));
      getData<AvatarLook>(STORAGE_KEYS.AVATAR).then((l) => { if (active) setLook(l); }).catch(() => {});

      const resolved = resolveWorkoutScreenSession({
        todayIso,
        todayWeekday: weekday,
        checkinSession,
        cachedPlan,
        lastCheckin: checkin,
        library,
      });

      setRestDay(resolved.restDay);
      if (resolved.restDay) {
        const schedule: any[] = cachedPlan?.schedule || cachedPlan?.raw?.formatted_schedule || [];
        setNextSession(nextSessionAfterToday(schedule));
      }
      setSessionTitle(resolved.sessionTitle);
      setSessionMinutes(resolved.sessionMinutes);
      setWentLighter(resolved.wentLighter);
      setSkippedNames(resolved.skippedNames);
      setReplacedItems(resolved.replacedItems);
      setExercises(resolved.exercises);
      setLoading(false);
    }

    loadSession();
    return () => {
      active = false;
    };
  }, []);

  const handleFinish = async () => {
    const log = {
      date: localIsoDate(),
      session: sessionTitle,
      finished_at: new Date().toISOString(),
      ended_early: hurtsReported,
      went_lighter: wentLighter,
    };
    await saveData('@workout_app_last_log', log);
    // Streaks: a finished session counts, lighter or shorter ones included.
    await recordWorkoutDone(log.date).catch(() => {});
    await removeData('@workout_app_checkin_session');
    setCompleted(true);
    fetchStreaks(trainingDays).then(setStreak).catch(() => {});
  };

  const handleSomethingHurts = () => {
    setHurtsReported(true);
    alert('Safety note recorded: Stop any movement that causes sharp pain. You can end early or skip that move.');
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: t.bg }]}>
        <ActivityIndicator size="large" color={t.primary} />
      </View>
    );
  }

  if (restDay) {
    return (
      <Page>
        <View style={[styles.restHero, { backgroundColor: t.primarySoft }]}>
          <View style={styles.restAyo} pointerEvents="none"><Ayo mood="idle" size={140} /></View>
          <Eyebrow color={t.primaryText}>Today</Eyebrow>
          <Text style={[type.hero, { color: t.text }]}>Rest day</Text>
          <Text style={[type.bodySmall, { color: t.text2, maxWidth: 210 }]}>
            There's no session planned for today. Rest helps your body get stronger.
          </Text>
          {nextSession ? (
            <View style={[styles.nextBox, { backgroundColor: t.surface }]}>
              <Eyebrow>Next workout</Eyebrow>
              <Text style={[type.subheading, { color: t.text, fontSize: 15 }]}>{nextSession.weekday} · {nextSession.name}</Text>
            </View>
          ) : null}
        </View>
        <Note tone="ok">A relaxed walk is fine if you feel like it.{mostlySitting ? ' You sit most of the day, so short movement breaks still help today.' : ''}</Note>
        <Button label="Back to Today" onPress={() => navigation.navigate('Home')} />
      </Page>
    );
  }

  if (completed) {
    const count = streak?.session_streak;
    return (
      <Adire style={{ flex: 1 }}>
        <Page bg="transparent" style={{ alignItems: 'center', paddingTop: 32 + insets.top }} gap={16}>
          <View style={styles.celebrate}>
            <Ayo mood="cheer" size={160} />
            <Avatar look={look} size={96} celebrate={1} ring={t.forestGlass} />
          </View>
          <Text style={[type.display, { color: t.onForest, textAlign: 'center' }]}>Workout complete!</Text>
          <Text style={[type.body, { color: t.onForestMuted, textAlign: 'center' }]}>
            Great job showing up today{nickname ? `, ${nickname}` : ''}.
            {hurtsReported ? ' You listened to your body, and that counts too.' : ''}
          </Text>
          <View style={styles.stats}>
            <View style={[styles.stat, { backgroundColor: t.forestGlass }]}>
              <Text style={[type.heading, { color: t.onForest, fontSize: 24 }]}>{sessionMinutes}</Text>
              <Text style={[type.note, { color: t.onForestMuted }]}>minutes</Text>
            </View>
            <View style={[styles.stat, { backgroundColor: t.forestGlass }]}>
              <Text style={[type.heading, { color: t.onForest, fontSize: 24 }]}>{exercises.length}</Text>
              <Text style={[type.note, { color: t.onForestMuted }]}>moves</Text>
            </View>
          </View>
          {typeof count === 'number' ? (
            <View style={[styles.streakRow, { backgroundColor: t.surface }]} accessible
              accessibilityLabel={`Streak: ${count} ${count === 1 ? 'session' : 'sessions'} in a row`}>
              <Flame size={40} />
              <View>
                <Text style={[type.note, { color: t.text3 }]}>Streak</Text>
                <Text style={[type.heading, { color: t.text, fontSize: 24 }]}>{count} {count === 1 ? 'session' : 'sessions'} in a row</Text>
              </View>
            </View>
          ) : null}
          <View style={{ alignSelf: 'stretch', marginTop: 6 }}>
            <Button variant="mint" label="Back to Today" onPress={() => navigation.navigate('Home')} />
          </View>
        </Page>
      </Adire>
    );
  }

  return (
    <Page>
      <Adire style={styles.hero}>
        <View style={styles.heroAyo} pointerEvents="none"><Ayo mood="cheer" size={112} /></View>
        <Eyebrow color={t.mint}>Today's session</Eyebrow>
        <Text style={[type.hero, { color: t.onForest, maxWidth: 230 }]}>{sessionTitle}</Text>
        <View style={styles.pills}>
          <Pill tone="glass" label={`About ${sessionMinutes} min`} />
          <Pill tone="glass" label={`${exercises.length} moves`} />
          {wentLighter ? <Pill tone="lighter" label="Lighter today" /> : null}
        </View>
      </Adire>

      {replacedItems.length > 0 && (
        <Note tone="ok" title="Swapped today:">{replacedItems.map((r) => `${r.fromName} → ${r.toName}`).join(', ')}</Note>
      )}
      {skippedNames.length > 0 && (
        <Note tone="lighter" title="Left out to protect sore areas:">{skippedNames.join(', ')}</Note>
      )}

      {exercises.length === 0 ? (
        <Note tone="warn">
          {skippedNames.length > 0
            ? "Every move in today's session works an area you said hurts, so none are left for today. If the pain lasts about a week or gets worse, see a doctor or physiotherapist."
            : 'No plan found yet. Finish the questionnaire on the Today screen to get your weekly plan.'}
        </Note>
      ) : (
        <Card style={{ gap: 0, paddingVertical: 6 }}>
          {exercises.map((ex, idx) => (
            <View key={`${ex.id}-${idx}`} style={[styles.move, { borderTopColor: t.line }, idx === 0 && { borderTopWidth: 0 }]}>
              <View style={[styles.num, { backgroundColor: t.fill }]}>
                <Text style={[type.note, { color: t.text2, fontWeight: '700' }]}>{idx + 1}</Text>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[type.bodySmall, { color: t.text, fontWeight: '600' }]}>{ex.name}</Text>
                <Text style={[type.note, { color: t.primaryText, fontWeight: '600' }]}>{ex.dose}</Text>
                {ex.caution ? <Text style={[type.note, { color: t.text3 }]}>Tip: {ex.caution}</Text> : null}
              </View>
              <Pressable onPress={() => navigation.navigate('ExerciseDetail', { exerciseId: ex.id })} accessibilityRole="button"
                accessibilityLabel={`How to do ${ex.name}`} style={[styles.form, { backgroundColor: t.primarySoft }]}>
                <Text style={[type.note, { color: t.primaryText, fontWeight: '700' }]}>Form</Text>
              </Pressable>
            </View>
          ))}
        </Card>
      )}

      <View style={{ gap: 10, marginTop: 4 }}>
        <Button variant="danger" label="Something hurts" onPress={handleSomethingHurts} />
        <Button icon="check" label="Finish workout" onPress={handleFinish} />
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  hero: { borderRadius: radius.xl, padding: 20, gap: 10, minHeight: 170, position: 'relative' },
  heroAyo: { position: 'absolute', right: -4, bottom: -12 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, maxWidth: 240 },
  restHero: { borderRadius: radius.xl, padding: 20, gap: 10, minHeight: 250, overflow: 'hidden', position: 'relative' },
  restAyo: { position: 'absolute', right: -10, bottom: -8 },
  nextBox: { marginTop: 'auto', alignSelf: 'flex-start', borderRadius: radius.md, paddingVertical: 12, paddingHorizontal: 14, gap: 2, maxWidth: 200 },
  celebrate: { flexDirection: 'row', alignItems: 'flex-end' },
  stats: { flexDirection: 'row', gap: 8, alignSelf: 'stretch' },
  stat: { flex: 1, borderRadius: radius.md, padding: 12, gap: 2 },
  streakRow: { flexDirection: 'row', alignItems: 'center', gap: 14, alignSelf: 'stretch', borderRadius: radius.lg, paddingVertical: 14, paddingHorizontal: 16 },
  move: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: 1 },
  num: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  form: { minHeight: 44, minWidth: 56, paddingHorizontal: 12, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
});
