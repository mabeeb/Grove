import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, AvatarLook } from '../components/Avatar';
import { OrchidBoard } from '../components/OrchidBoard';
import { Ayo, Speech } from '../components/Guide';
import { Button, Chip, Flame } from '../components/Guided';
import { Adire, Card, Eyebrow, Icon, Note, Page, Pill } from '../components/ui';
import { buildApprovedLibraryMap, Exercise, loadExerciseLibrary } from '../data/exercisesData';
import { radius, type, useTokens } from '../theme';
import { resolveWorkoutScreenSession, SoreSeverity } from '../utils/checkinHelpers';
import { Exercise as LibraryExercise } from '../utils/libraryTools';
import { localIsoDate, PLAN_CACHE_KEY, UserAnswers } from '../utils/planEngine';
import { getData, removeData, saveData, STORAGE_KEYS } from '../utils/storage';
import { rescheduleReminders } from '../utils/reminders';
import { awardSession, getPointsLedger, openLongEnough, plannedSeconds, sessionEarnings } from '../utils/points';
import {
  fetchStreaks,
  recordProtectedDay,
  recordWorkoutDone,
  StreakResult,
} from '../utils/streaks';
import { queueWorkout } from '../utils/offlineQueue';
import {
  applyOverrideToSchedule,
  clearTodayOverride,
  getTodayOverride,
  saveTodayOverride,
  TodayOverride,
} from '../utils/todaySession';
import { Level, Rating } from '../utils/weeklyProgression';
import {
  applyPainChoice,
  buildPlayerMoves,
  completeCurrentSet,
  COOLDOWN_SECONDS,
  createInitialPlayerState,
  DEFAULT_REST_SECONDS,
  canOfferExtraWorkout,
  endWorkoutEarly,
  finishSessionToComplete,
  formatClock,
  HURT_AREAS,
  pauseWorkout,
  proceedFromCooldown,
  resumeWorkout,
  setMoveRating,
  startMainWorkout,
  startNextSetFromRest,
  StreakAction,
  submitMoveRatings,
  WARMUP_SECONDS,
  WorkoutPlayerState,
} from '../utils/workoutPlayer';
import { pausedExercises } from '../utils/appConfig';
import { useCommunityOpen } from '../utils/community';
import { reportHurt } from '../utils/hurtReports';
import { withoutPaused } from '../utils/pausedMoves';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function todayWeekday(): string {
  return WEEKDAYS[(new Date().getDay() + 6) % 7];
}

/** "+20 workout · +1 streak bonus" (`Backend and database.md` section 8), plus the full-week bonus when it lands today. */
function pointsLine(earned: { session: number; streak: number; week: number }): string {
  const parts = [`+${earned.session} workout`];
  if (earned.streak > 0) parts.push(`+${earned.streak} streak bonus`);
  if (earned.week > 0) parts.push(`+${earned.week} full week`);
  return parts.join(' · ');
}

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

  const [loading, setLoading] = useState(true);
  const [trainingDays, setTrainingDays] = useState<string[]>([]);
  const [look, setLook] = useState<AvatarLook | null>(null);
  const [answers, setAnswers] = useState<UserAnswers | null>(null);
  const [planLevel, setPlanLevel] = useState<Level>('g');
  const [libraryMap, setLibraryMap] = useState<Record<string, LibraryExercise>>({});
  const [streak, setStreak] = useState<StreakResult | null>(null);
  const [earned, setEarned] = useState<{ session: number; streak: number; week: number } | null>(null);

  const [restDay, setRestDay] = useState(false);
  const [nextSession, setNextSession] = useState<any>(null);

  const [sessionTitle, setSessionTitle] = useState("Today's Session");
  const [sessionMinutes, setSessionMinutes] = useState<number>(20);
  const [skippedNames, setSkippedNames] = useState<string[]>([]);
  const [replacedItems, setReplacedItems] = useState<
    Array<{ fromId: string; fromName: string; toId: string; toName: string }>
  >([]);
  const [todayNotes, setTodayNotes] = useState<string[]>([]);
  const [leftOutForSafety, setLeftOutForSafety] = useState(false);
  const [splitPart, setSplitPart] = useState<1 | 2 | undefined>(undefined);
  const [activeOverride, setActiveOverride] = useState<TodayOverride | null>(null);
  const [wentLighter, setWentLighter] = useState(false);

  // Guided player state (E1-E9)
  const [player, setPlayer] = useState<WorkoutPlayerState>(() => createInitialPlayerState([]));
  const [secondsLeft, setSecondsLeft] = useState<number>(WARMUP_SECONDS);
  const [timerRunning, setTimerRunning] = useState<boolean>(true);
  const streakRecordedRef = useRef<boolean>(false);
  const planIdRef = useRef<string | null>(null);
  const openedAtRef = useRef<number>(Date.now());
  const [tooShort, setTooShort] = useState(false);
  const canShare = useCommunityOpen();

  // E5 "Something hurts" local selection
  const [hurtAreaId, setHurtAreaId] = useState<string>('knees');
  const [hurtSeverity, setHurtSeverity] = useState<SoreSeverity>('mild');

  const navigateBackToToday = () => {
    if (navigation?.canGoBack?.()) {
      navigation.goBack();
    } else {
      navigation.navigate('Home');
    }
  };

  useEffect(() => {
    let active = true;

    async function loadSession() {
      const todayIso = localIsoDate();
      const weekday = todayWeekday();
      const checkinSession =
        navigation?.getState?.()?.routes?.find((r: any) => r.name === 'Workout')?.params?.checkinWorkout ||
        (await getData('@workout_app_checkin_session'));

      const [cachedPlan, checkin, library, savedAnswers, override, paused] = await Promise.all([
        getData(PLAN_CACHE_KEY),
        getData('@workout_app_last_checkin'),
        loadExerciseLibrary(),
        getData<UserAnswers>(STORAGE_KEYS.USER_ANSWERS),
        getTodayOverride(todayIso),
        pausedExercises().catch(() => [] as string[]),
      ]);

      if (!active) return;
      setAnswers(savedAnswers || null);
      setActiveOverride(override);
      planIdRef.current = cachedPlan?.plan_id ?? null;
      if (cachedPlan?.level) setPlanLevel(cachedPlan.level as Level);

      const approved = buildApprovedLibraryMap(library) as unknown as Record<string, LibraryExercise>;
      const allowed = Object.fromEntries(Object.entries(approved).filter(([id]) => !paused.includes(id)));
      setLibraryMap(allowed);

      const baseSchedule: any[] = cachedPlan?.schedule || cachedPlan?.raw?.formatted_schedule || [];
      const effectiveSchedule = applyOverrideToSchedule(baseSchedule, override, weekday).schedule;
      setTrainingDays(effectiveSchedule.map((d) => d.weekday));
      getData<AvatarLook>(STORAGE_KEYS.AVATAR)
        .then((l) => {
          if (active) setLook(l);
        })
        .catch(() => {});

      const resolved = resolveWorkoutScreenSession({
        todayIso,
        todayWeekday: weekday,
        checkinSession,
        cachedPlan,
        lastCheckin: checkin,
        library,
        todayOverride: override,
      });

      setRestDay(resolved.restDay);
      if (resolved.restDay) {
        setNextSession(nextSessionAfterToday(effectiveSchedule));
      }
      setSessionTitle(resolved.sessionTitle);
      setSessionMinutes(resolved.sessionMinutes);
      setWentLighter(resolved.wentLighter);
      setSkippedNames(resolved.skippedNames);
      setReplacedItems(resolved.replacedItems);
      const checked = withoutPaused(resolved.exercises, paused, approved, savedAnswers, (cachedPlan?.level as Level) || 'g');
      setLeftOutForSafety(checked.notes.length > 0);
      setTodayNotes([...checked.notes, ...resolved.todayNotes]);
      setSplitPart(resolved.splitPart);

      const playerMoves = buildPlayerMoves(checked.moves, library as Exercise[]);
      setPlayer(createInitialPlayerState(playerMoves));
      setSecondsLeft(WARMUP_SECONDS);
      setTimerRunning(true);
      openedAtRef.current = Date.now();
      setLoading(false);
    }

    loadSession();
    return () => {
      active = false;
    };
  }, []);

  // Countdown tick for E1 (warm-up), E2 (timed moves), E3 (rest), and E7 (cool-down)
  const currentMove = player.moves[player.moveIndex];
  const hasActiveCountdown =
    player.screen === 'E1' ||
    player.screen === 'E3' ||
    player.screen === 'E7' ||
    (player.screen === 'E2' && Boolean(currentMove?.secondsPerSet));

  useEffect(() => {
    if (loading || restDay || !hasActiveCountdown || !timerRunning) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [loading, restDay, hasActiveCountdown, timerRunning]);

  const applyStreakOutcome = async (action: StreakAction, outcome: string) => {
    if (streakRecordedRef.current) return;
    streakRecordedRef.current = true;

    const todayIso = localIsoDate();
    if (action === 'done') {
      await saveData('@workout_app_last_log', {
        date: todayIso,
        session: sessionTitle,
        finished_at: new Date().toISOString(),
        ended_early: false,
        went_lighter: wentLighter,
      }).catch(() => {});
      await recordWorkoutDone(todayIso).catch(() => {});
      // The real plan id: the server refuses a plan it doesn't know (until 18 Dec 2026 this sent
      // "plan", so no finished workout was ever saved to an account).
      if (planIdRef.current) {
        void queueWorkout(
          planIdRef.current,
          sessionTitle || todayWeekday(),
          player.moves.map((m) => ({ id: String(m.id), dose: String(m.dose || ''), completed: true })),
          Math.round((Date.now() - openedAtRef.current) / 60000),
        ).catch(() => {});
      }
      // Points: once a day, 60 a week shared by the planned days (works offline; the streak
      // bonuses follow when the streak answer comes back from the server).
      const time = {
        open: Math.round((Date.now() - openedAtRef.current) / 1000),
        planned: plannedSeconds(
          sessionMinutes,
          wentLighter || skippedNames.length > 0 || player.skippedCount > 0 || player.strongPainTriggered,
        ),
      };
      await awardSession(todayIso, trainingDays.length, new Date(), time).catch(() => null);
      const ledger = await getPointsLedger().catch(() => null);
      if (ledger) {
        const today = sessionEarnings(ledger, todayIso);
        setEarned(today);
        setTooShort(today.session === 0 && !openLongEnough(time));
      }
      await removeData('@workout_app_checkin_session').catch(() => {});

      if (
        activeOverride?.split &&
        (activeOverride.selectedPart || 1) === 1 &&
        (activeOverride.result.parts?.length || 0) >= 2
      ) {
        await saveTodayOverride({ ...activeOverride, selectedPart: 2 }).catch(() => {});
      } else if (activeOverride) {
        await clearTodayOverride().catch(() => {});
      }
    } else if (action === 'protect') {
      await recordProtectedDay(todayIso).catch(() => {});
      await removeData('@workout_app_checkin_session').catch(() => {});
    }

    await rescheduleReminders().catch(() => {});

    if (action === 'done' || action === 'protect' || outcome === 'ended_early') {
      fetchStreaks(trainingDays)
        .then(async (result) => {
          setStreak(result);
          if (action === 'done') {
            const ledger = await getPointsLedger();
            setEarned(sessionEarnings(ledger, todayIso));
          }
        })
        .catch(() => {});
    }
  };

  const handleStartMain = () => {
    const next = startMainWorkout(player);
    setPlayer(next);
    const firstMove = next.moves[0];
    setSecondsLeft(next.screen === 'E7' ? COOLDOWN_SECONDS : firstMove?.secondsPerSet ?? 0);
    setTimerRunning(true);
  };

  const handleSetDone = () => {
    const next = completeCurrentSet(player);
    setPlayer(next);
    if (next.screen === 'E3') {
      setSecondsLeft(DEFAULT_REST_SECONDS);
      setTimerRunning(true);
    } else if (next.screen === 'E7') {
      setSecondsLeft(COOLDOWN_SECONDS);
      setTimerRunning(true);
    }
  };

  const handleStartNextSet = () => {
    const next = startNextSetFromRest(player);
    setPlayer(next);
    const move = next.moves[next.moveIndex];
    setSecondsLeft(move?.secondsPerSet ?? 0);
    setTimerRunning(true);
  };

  const handlePause = () => {
    setTimerRunning(false);
    setPlayer((p) => pauseWorkout(p));
  };

  const handleResume = () => {
    setPlayer((p) => resumeWorkout(p));
    setTimerRunning(true);
  };

  const handleEndEarly = async () => {
    const res = endWorkoutEarly(player);
    setPlayer(res.state);
    await applyStreakOutcome(res.streakAction, 'ended_early');
  };

  const handlePainAction = async (action: 'skip' | 'swap' | 'end') => {
    const hurting = player.moves[player.moveIndex];
    if (hurting) void reportHurt(hurting.id, hurtAreaId, hurtSeverity === 'strong').catch(() => {});
    const res = applyPainChoice({
      state: player,
      areaId: hurtAreaId,
      severity: hurtSeverity,
      action,
      libraryMap,
      answers,
      level: planLevel,
    });
    setPlayer(res.state);
    if (res.state.screen === 'E2') {
      const mv = res.state.moves[res.state.moveIndex];
      setSecondsLeft(mv?.secondsPerSet ?? 0);
      setTimerRunning(true);
    } else if (res.state.screen === 'E7') {
      setSecondsLeft(COOLDOWN_SECONDS);
      setTimerRunning(true);
    } else if (res.state.screen === 'E9') {
      await applyStreakOutcome(res.streakAction, res.state.outcome || 'protected_stop');
    }
  };

  const handleFinishSession = async (skipRatings: boolean) => {
    const ratingsToSave = skipRatings ? {} : player.ratings;
    if (!skipRatings && Object.keys(ratingsToSave).length > 0) {
      await submitMoveRatings({
        moves: player.moves,
        ratings: ratingsToSave,
        answers,
        level: planLevel,
        localDate: localIsoDate(),
      }).catch(() => {});
    }
    const done = finishSessionToComplete(player);
    setPlayer(done.state);
    await applyStreakOutcome(done.streakAction, 'completed');
  };

  const selectedAreaLabel = useMemo(
    () => HURT_AREAS.find((a) => a.areaId === hurtAreaId)?.label || 'area',
    [hurtAreaId]
  );

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: t.bg }]}>
        <OrchidBoard />
        <ActivityIndicator size="large" color={t.primary} />
      </View>
    );
  }

  if (restDay) {
    return (
      <Page padTop={insets.top + 16}>
        <View style={[styles.restHero, { backgroundColor: t.primarySoft }]}>
          <View style={styles.restAyo} pointerEvents="none">
            <Ayo mood="idle" size={140} />
          </View>
          <Eyebrow color={t.primaryText}>Today</Eyebrow>
          <Text style={[type.hero, { color: t.text }]}>Rest day</Text>
          <Text style={[type.bodySmall, { color: t.text2, maxWidth: 220 }]}>
            There is no session planned for today. Rest helps your body get stronger.
          </Text>
          {nextSession ? (
            <View style={[styles.nextBox, { backgroundColor: t.surface }]}>
              <Eyebrow>Next workout</Eyebrow>
              <Text style={[type.subheading, { color: t.text, fontSize: 15 }]}>
                {nextSession.weekday} · {nextSession.name}
              </Text>
            </View>
          ) : null}
        </View>
        <Note tone="ok">
          A relaxed walk is fine if you feel like it.
        </Note>
        <Button label="Back to Today" onPress={navigateBackToToday} />
      </Page>
    );
  }

  if (player.moves.length === 0 && player.screen === 'E1') {
    return (
      <Page padTop={insets.top + 16}>
        <Note tone="warn">
          {leftOutForSafety
            ? "Our team is checking today's moves, so there's no session right now. Open Grove online to get an updated plan."
            : skippedNames.length > 0
            ? "Every move in today's session works an area you said hurts, so none are left for today. If the pain lasts about a week or gets worse, see a doctor or physiotherapist."
            : 'No plan found yet. Finish the questionnaire on the Today screen to get your weekly plan.'}
        </Note>
        <Button label="Back to Today" onPress={navigateBackToToday} />
      </Page>
    );
  }

  // E9: Workout complete / protected stop / early pause
  if (player.screen === 'E9') {
    const nickname = answers?.nickname?.trim() || '';
    const count = streak?.session_streak;
    const offerExtra = canOfferExtraWorkout({
      state: player,
      wentLighter,
      splitPartPending: splitPart === 1,
    });
    // Extra workouts are the focus workouts in the Library tab.
    const openExtraWorkout = () => navigation.navigate('Home', { screen: 'Library' });
    const extraNote = 'Extra workouts don’t change your plan, earn points or count toward your streak.';

    if (player.outcome === 'ended_early') {
      return (
        <Page padTop={insets.top + 20}>
          <Card>
            <View style={styles.guideRow}>
              <Ayo mood="nod" size={84} />
              <Speech text="No problem at all. You can come back later today if you want to finish." />
            </View>
            <Text style={[type.title, { color: t.text }]}>Session paused for today</Text>
            <Text style={[type.bodySmall, { color: t.text2 }]}>
              You stopped early without pain, so today stays open. No missed day is ever marked in red.
            </Text>
            <Button label="Back to Today" onPress={navigateBackToToday} />
            {offerExtra ? (
              <>
                <Button variant="ghost" label="Do an extra workout" onPress={openExtraWorkout} />
                <Text style={[type.note, { color: t.text3 }]}>{extraNote}</Text>
              </>
            ) : null}
          </Card>
        </Page>
      );
    }

    if (player.outcome === 'protected_stop') {
      return (
        <Adire style={{ flex: 1 }}>
          <Page bg="transparent" style={{ paddingTop: 28 + insets.top }} gap={16}>
            <View style={styles.celebrate}>
              <Ayo mood="nod" size={140} />
              <Avatar look={look} size={88} ring={t.forestGlass} />
            </View>
            <Pill tone="glass" label="Streak protected" />
            <Text style={[type.display, { color: t.onForest }]}>Stopped safely</Text>
            <Text style={[type.body, { color: t.onForestMuted }]}>
              Listening to pain is smart training{nickname ? `, ${nickname}` : ''}. Today counts as a protected rest day, so your streak is safe.
            </Text>
            {player.strongPainTriggered ? (
              <Note tone="danger">
                Rest the area now. If pain is severe, sudden, or comes with chest pain, dizziness, or trouble breathing, Call emergency services (112 in Nigeria).
              </Note>
            ) : null}
            <Button variant="mint" label="Back to Today" onPress={navigateBackToToday} />
          </Page>
        </Adire>
      );
    }

    return (
      <Adire style={{ flex: 1 }}>
        <Page bg="transparent" style={{ alignItems: 'center', paddingTop: 32 + insets.top }} gap={16}>
          <View style={styles.celebrate}>
            <Ayo mood="cheer" size={160} />
            <Avatar look={look} size={96} celebrate={1} ring={t.forestGlass} />
          </View>
          <Pill tone="glass" label="Session complete" />
          <Text style={[type.display, { color: t.onForest, textAlign: 'center' }]}>
            {splitPart === 1 ? 'Part 1 complete!' : 'Steady work!'}
          </Text>
          <Text style={[type.body, { color: t.onForestMuted, textAlign: 'center' }]}>
            {splitPart === 1
              ? `Great start${nickname ? `, ${nickname}` : ''}. Come back before midnight for Part 2.`
              : `Great job showing up today${nickname ? `, ${nickname}` : ''}.`}
          </Text>
          <View style={styles.stats}>
            <View style={[styles.stat, { backgroundColor: t.forestGlass }]}>
              <Text style={[type.heading, { color: t.onForest, fontSize: 24 }]}>{sessionMinutes}</Text>
              <Text style={[type.note, { color: t.onForestMuted }]}>minutes</Text>
            </View>
            <View style={[styles.stat, { backgroundColor: t.forestGlass }]}>
              <Text style={[type.heading, { color: t.onForest, fontSize: 24 }]}>{player.moves.length}</Text>
              <Text style={[type.note, { color: t.onForestMuted }]}>moves</Text>
            </View>
          </View>
          {typeof count === 'number' ? (
            <View
              style={[styles.streakRow, { backgroundColor: t.surface }]}
              accessible
              accessibilityLabel={`Streak: ${count} ${count === 1 ? 'session' : 'sessions'} in a row`}
            >
              <Flame size={40} />
              <View>
                <Text style={[type.note, { color: t.text3 }]}>Streak</Text>
                <Text style={[type.heading, { color: t.text, fontSize: 24 }]}>
                  {count} {count === 1 ? 'session' : 'sessions'} in a row
                </Text>
              </View>
            </View>
          ) : null}
          {earned && earned.session > 0 ? (
            <Text
              style={[type.bodySmall, { color: t.mint, textAlign: 'center', fontWeight: '700' }]}
              accessibilityLabel={`Points: ${pointsLine(earned)}`}
            >
              {pointsLine(earned)}
            </Text>
          ) : null}
          {tooShort ? (
            <Text style={[type.bodySmall, { color: t.onForestMuted, textAlign: 'center' }]}>
              A workout earns points when it lasts at least half its planned time.
            </Text>
          ) : null}
          <View style={{ alignSelf: 'stretch', marginTop: 6, gap: 10 }}>
            <Button variant="mint" label="Back to Today" onPress={navigateBackToToday} />
            {canShare && splitPart !== 1 ? (
              <Button variant="glass" label="Share to Community" onPress={() => navigation.navigate('NewPost', { card: 'workout' })} />
            ) : null}
            {offerExtra ? (
              <>
                <Button variant="glass" label="Want more? Do an extra workout" onPress={openExtraWorkout} />
                <Text style={[type.note, { color: t.onForestMuted, textAlign: 'center' }]}>{extraNote}</Text>
              </>
            ) : null}
          </View>
        </Page>
      </Adire>
    );
  }

  // E1: Warm-up
  if (player.screen === 'E1') {
    const firstCaution = player.moves[0]?.caution || 'Move at an easy, steady pace and breathe normally.';
    return (
      <Page padTop={insets.top + 14}>
        <View style={styles.topRow}>
          <Pressable
            onPress={navigateBackToToday}
            accessibilityRole="button"
            accessibilityLabel="Back to Today"
            style={[styles.roundBtn, { backgroundColor: t.fill }]}
          >
            <Icon name="back" color={t.text} size={18} stroke={2.4} />
          </Pressable>
          <Text style={[type.subheading, { color: t.text, flex: 1 }]} numberOfLines={1}>
            {sessionTitle}
          </Text>
          <Pill tone="soft" label={`~${sessionMinutes} min`} />
        </View>

        {todayNotes.length > 0 ? <Note tone="info" title="Today only:">{leftOutForSafety ? todayNotes.filter((n) => n.startsWith('Our team is checking')).join(' ') : todayNotes[0]}</Note> : null}
        {replacedItems.length > 0 ? (
          <Note tone="ok" title="Swapped today:">
            {replacedItems.map((r) => `${r.fromName} -> ${r.toName}`).join(', ')}
          </Note>
        ) : null}
        {skippedNames.length > 0 ? (
          <Note tone="lighter" title="Left out to protect sore areas:">
            {skippedNames.join(', ')}
          </Note>
        ) : null}

        <Card>
          <View style={styles.rowBetween}>
            <Pill tone="soft" label="Warm-up · 2 min" />
            <Text style={[type.note, { color: t.text3 }]}>{player.moves.length} main moves ahead</Text>
          </View>

          <Text style={[type.title, { color: t.text }]}>March in place & shoulder rolls</Text>
          <Text style={[type.display, { color: t.primaryText, textAlign: 'center', paddingVertical: 8, fontVariant: ['tabular-nums'] }]}>
            {formatClock(secondsLeft)}
          </Text>

          <View style={styles.guideRow}>
            <Ayo mood="nod" size={68} />
            <Speech text={`Easy pace to warm your joints. ${firstCaution}`} />
          </View>

          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <Button
                ghost
                label={timerRunning ? 'Pause timer' : 'Resume timer'}
                onPress={() => setTimerRunning((r) => !r)}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button icon="play" label="Next: Move 1" onPress={handleStartMain} />
            </View>
          </View>
        </Card>
      </Page>
    );
  }

  // E2: Active move & set player
  if (player.screen === 'E2' && currentMove) {
    const usesBackpack = currentMove.equipment.includes('backpack');
    const canTrackRun = currentMove.id === 'brisk-walk' || currentMove.id === 'walk-jog-intervals' || /walk[- ]?jog|brisk walk/i.test(currentMove.name);
    return (
      <Page padTop={insets.top + 14}>
        <View style={styles.rowBetween}>
          <Pill
            tone="soft"
            label={`Move ${player.moveIndex + 1} of ${player.moves.length} · Set ${player.currentSet} of ${currentMove.totalSets}`}
          />
          <Chip
            label="Something hurts"
            onPress={() => {
              setTimerRunning(false);
              setPlayer((p) => ({ ...p, screen: 'E5' }));
            }}
          />
        </View>

        {player.statusBanner ? <Note tone="ok">{player.statusBanner}</Note> : null}

        <Card>
          <View style={styles.rowBetween}>
            <Text style={[type.title, { color: t.text, flex: 1 }]}>{currentMove.name}</Text>
            <Pressable
              onPress={() => navigation.navigate('ExerciseDetail', { exerciseId: currentMove.id })}
              accessibilityRole="button"
              accessibilityLabel={`How to do ${currentMove.name}`}
              style={[styles.formChip, { backgroundColor: t.primarySoft }]}
            >
              <Text style={[type.note, { color: t.primaryText, fontWeight: '700' }]}>Form</Text>
            </Pressable>
          </View>

          <View
            style={[
              styles.targetBox,
              { backgroundColor: t.fill, borderColor: t.lineStrong },
            ]}
          >
            {currentMove.secondsPerSet !== null ? (
              <>
                <Text
                  style={[
                    type.display,
                    { color: t.primaryText, fontVariant: ['tabular-nums'] },
                  ]}
                >
                  {formatClock(secondsLeft)}
                </Text>
                <Text style={[type.note, { color: t.text2 }]}>
                  Target: {currentMove.dose}
                </Text>
              </>
            ) : (
              <>
                <Text style={[type.display, { color: t.primaryText }]}>
                  {currentMove.repsLabel || currentMove.dose}
                </Text>
                <Text style={[type.note, { color: t.text2 }]}>
                  Plan dose: {currentMove.dose}
                </Text>
              </>
            )}
          </View>

          {usesBackpack ? (
            <Pressable
              onPress={() => setPlayer((p) => ({ ...p, screen: 'E6' }))}
              accessibilityRole="button"
              style={[styles.backpackBanner, { backgroundColor: t.accentSoft, borderColor: t.accent }]}
            >
              <Icon name="info" color={t.accentInk} size={18} />
              <Text style={[type.bodySmall, { color: t.accentInk, fontWeight: '600', flex: 1 }]}>
                Find your load (Backpack)
              </Text>
              <Icon name="chevron" color={t.accentInk} size={18} />
            </Pressable>
          ) : null}

          {canTrackRun ? (
            <Pressable
              onPress={() => navigation.navigate('Run', {
                itemId: currentMove.id,
                itemName: currentMove.name,
                doseText: currentMove.dose,
                planLevel,
                fallbackMinutes: sessionMinutes,
              })}
              accessibilityRole="button"
              accessibilityLabel="Track this run"
              style={[styles.backpackBanner, { backgroundColor: t.primarySoft, borderColor: t.primary }]}
            >
              <Icon name="play" color={t.primaryText} size={18} />
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={[type.bodySmall, { color: t.primaryText, fontWeight: '700' }]}>Track this run</Text>
                <Text style={[type.note, { color: t.text2 }]}>Spoken cues, distance and pace. Screen stays on.</Text>
              </View>
              <Icon name="chevron" color={t.primaryText} size={18} />
            </Pressable>
          ) : null}

          {currentMove.caution ? (
            <View style={styles.guideRow}>
              <Ayo mood="idle" size={64} />
              <Speech text={currentMove.caution} />
            </View>
          ) : null}

          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <Button ghost label="Pause" onPress={handlePause} />
            </View>
            <View style={{ flex: 1 }}>
              <Button icon="check" label="Set done" onPress={handleSetDone} />
            </View>
          </View>
        </Card>
      </Page>
    );
  }

  // E3: Rest timer
  if (player.screen === 'E3') {
    const upcomingMove = player.moves[player.moveIndex];
    return (
      <Page padTop={insets.top + 14}>
        <Card>
          <View style={styles.rowBetween}>
            <Pill tone="soft" label={`Rest · ${DEFAULT_REST_SECONDS} seconds`} />
            <Chip
              label="Something hurts"
              onPress={() => {
                setTimerRunning(false);
                setPlayer((p) => ({ ...p, screen: 'E5' }));
              }}
            />
          </View>

          <Text
            style={[
              type.display,
              {
                color: t.primaryText,
                textAlign: 'center',
                paddingVertical: 12,
                fontVariant: ['tabular-nums'],
              },
            ]}
          >
            {formatClock(secondsLeft)}
          </Text>

          {upcomingMove ? (
            <Text style={[type.bodySmall, { color: t.text2, textAlign: 'center' }]}>
              Up next:{' '}
              <Text style={{ fontWeight: '700', color: t.text }}>
                {upcomingMove.name} (Set {player.currentSet} of {upcomingMove.totalSets})
              </Text>
            </Text>
          ) : null}

          <Button icon="play" label="Start next set" onPress={handleStartNextSet} />
        </Card>
      </Page>
    );
  }

  // E4: Workout paused
  if (player.screen === 'E4') {
    return (
      <Page padTop={insets.top + 14}>
        <Card>
          <Text style={[type.title, { color: t.text }]}>Workout paused</Text>
          <Text style={[type.bodySmall, { color: t.text2 }]}>
            You have completed{' '}
            <Text style={{ fontWeight: '700', color: t.text }}>
              {player.completedMoveIds.length} of {player.moves.length} moves
            </Text>
            . Resume, or stop here for now?
          </Text>
          <Button icon="play" label="Resume workout" onPress={handleResume} />
          <Button ghost label="End workout early" onPress={handleEndEarly} />
        </Card>
      </Page>
    );
  }

  // E5: Something hurts
  if (player.screen === 'E5') {
    const isStrong = hurtSeverity === 'strong';
    return (
      <Page padTop={insets.top + 14}>
        <Card>
          <View style={styles.rowBetween}>
            <Text style={[type.title, { color: t.text }]}>Something hurts</Text>
            <Pressable
              onPress={handleResume}
              accessibilityRole="button"
              accessibilityLabel="Cancel and return to move"
              style={[styles.roundBtn, { backgroundColor: t.fill }]}
            >
              <Icon name="close" color={t.text} size={18} />
            </Pressable>
          </View>

          <Text style={[type.note, { color: t.text3 }]}>We count this without your name, to find exercises that hurt people.</Text>
          <Eyebrow>1. Where does it hurt?</Eyebrow>
          <View style={styles.chipWrap}>
            {HURT_AREAS.map((area) => (
              <Chip
                key={area.areaId}
                label={area.label}
                selected={hurtAreaId === area.areaId}
                onPress={() => setHurtAreaId(area.areaId)}
              />
            ))}
          </View>

          <Eyebrow>2. How strong is it?</Eyebrow>
          <View style={styles.chipWrap}>
            {(
              [
                { id: 'mild', label: 'Mild' },
                { id: 'moderate', label: 'Moderate' },
                { id: 'strong', label: 'Strong' },
              ] as const
            ).map((lvl) => (
              <Chip
                key={lvl.id}
                label={lvl.label}
                selected={hurtSeverity === lvl.id}
                onPress={() => setHurtSeverity(lvl.id)}
              />
            ))}
          </View>

          {isStrong ? (
            <>
              <Note tone="danger" title="Strong pain — stopping today's session.">
                Your streak is protected. Rest the area, and if symptoms are urgent or severe, Call emergency services (112 in Nigeria).
              </Note>
              <Button icon="shield" label="End today safely" onPress={() => handlePainAction('end')} />
            </>
          ) : (
            <>
              <Eyebrow>3. Choose what feels safest</Eyebrow>
              <View style={{ gap: 8 }}>
                <Pressable
                  onPress={() => handlePainAction('skip')}
                  accessibilityRole="button"
                  style={[styles.painOption, { backgroundColor: t.surface, borderColor: t.lineStrong }]}
                >
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[type.subheading, { color: t.text }]}>Skip this move</Text>
                    <Text style={[type.note, { color: t.text2 }]}>Move straight to the next exercise</Text>
                  </View>
                  <Icon name="chevron" color={t.text2} size={18} />
                </Pressable>

                <Pressable
                  onPress={() => handlePainAction('swap')}
                  accessibilityRole="button"
                  style={[styles.painOption, { backgroundColor: t.surface, borderColor: t.lineStrong }]}
                >
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[type.subheading, { color: t.text }]}>Swap it</Text>
                    <Text style={[type.note, { color: t.text2 }]}>
                      Replace with a gentler move that spares your {selectedAreaLabel.toLowerCase()}
                    </Text>
                  </View>
                  <Icon name="swap" color={t.primary} size={18} />
                </Pressable>

                <Pressable
                  onPress={() => handlePainAction('end')}
                  accessibilityRole="button"
                  style={[styles.painOption, { backgroundColor: t.surface, borderColor: t.lineStrong }]}
                >
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[type.subheading, { color: t.text }]}>End today</Text>
                    <Text style={[type.note, { color: t.text2 }]}>Stop now — your streak is protected</Text>
                  </View>
                  <Icon name="shield" color={t.accent} size={18} />
                </Pressable>
              </View>
            </>
          )}
        </Card>
      </Page>
    );
  }

  // E6: Find your load (Backpack)
  if (player.screen === 'E6') {
    return (
      <Page padTop={insets.top + 14}>
        <Card>
          <View style={styles.rowBetween}>
            <Text style={[type.title, { color: t.text }]}>Find your load (Backpack)</Text>
            <Pill tone="lighter" label="Draft: trainer review" />
          </View>

          <View
            style={[
              styles.trainerBox,
              { backgroundColor: t.fill, borderColor: t.lineStrong },
            ]}
          >
            <Icon name="info" color={t.text2} size={26} />
            <Text style={[type.subheading, { color: t.text, textAlign: 'center' }]}>
              Trainer's instructions go here
            </Text>
            <Text style={[type.note, { color: t.text3, textAlign: 'center' }]}>
              Placeholder box awaiting verified trainer instructions for safe household backpack loading.
            </Text>
          </View>

          <Button label="Back to workout" onPress={handleResume} />
        </Card>
      </Page>
    );
  }

  // E7: Cool-down
  if (player.screen === 'E7') {
    return (
      <Page padTop={insets.top + 14}>
        <Card>
          <Pill tone="soft" label="Cool-down · 2 min" />
          <Text style={[type.title, { color: t.text }]}>Slow breathing & gentle stretch</Text>
          <Text
            style={[
              type.display,
              {
                color: t.primaryText,
                textAlign: 'center',
                paddingVertical: 10,
                fontVariant: ['tabular-nums'],
              },
            ]}
          >
            {formatClock(secondsLeft)}
          </Text>
          <Text style={[type.bodySmall, { color: t.text2 }]}>
            Hold each gentle stretch for 20 seconds per side and breathe slowly. Never bounce.
          </Text>
          <Button
            icon="check"
            label="Finish cool-down"
            onPress={() => setPlayer((p) => proceedFromCooldown(p))}
          />
        </Card>
      </Page>
    );
  }

  // E8: Rate each move
  return (
    <Page padTop={insets.top + 14}>
      <Card>
        <Text style={[type.title, { color: t.text }]}>How did each move feel?</Text>
        <Text style={[type.bodySmall, { color: t.text2 }]}>
          Optional. Only that move changes next time.
        </Text>

        <View style={{ gap: 10 }}>
          {player.moves.map((mv) => {
            const pick = player.ratings[mv.id];
            return (
              <View
                key={mv.id}
                style={[styles.ratingCard, { borderColor: t.line, backgroundColor: t.surface }]}
              >
                <Text style={[type.subheading, { color: t.text }]}>{mv.name}</Text>
                <View style={styles.ratingRow}>
                  {(
                    [
                      { id: 'too_easy', label: 'Too easy' },
                      { id: 'just_right', label: 'Just right' },
                      { id: 'too_hard', label: 'Too hard' },
                    ] as const
                  ).map((opt) => {
                    const selected = pick === opt.id;
                    return (
                      <Pressable
                        key={opt.id}
                        onPress={() => setPlayer((p) => setMoveRating(p, mv.id, opt.id as Rating))}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        style={[
                          styles.ratingChip,
                          {
                            backgroundColor: selected ? t.primarySoft : t.bg,
                            borderColor: selected ? t.primary : t.lineStrong,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            type.note,
                            {
                              color: selected ? t.primaryText : t.text,
                              fontWeight: selected ? '700' : '500',
                            },
                          ]}
                        >
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                {pick === 'too_hard' ? (
                  <Text style={[type.note, { color: t.accentInk }]}>
                    Next time: a bit less on this move.
                  </Text>
                ) : pick === 'too_easy' ? (
                  <Text style={[type.note, { color: t.primaryText }]}>
                    Next time: a bit more on this move.
                  </Text>
                ) : null}
              </View>
            );
          })}
        </View>

        <Button
          icon="check"
          label="Save and finish"
          onPress={() => handleFinishSession(false)}
        />
        <Button ghost label="Skip" onPress={() => handleFinishSession(true)} />
      </Card>
    </Page>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  roundBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  guideRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  twoCol: { flexDirection: 'row', gap: 10 },
  targetBox: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: radius.lg,
    paddingVertical: 20,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  formChip: {
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backpackBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1.5,
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  painOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    minHeight: 60,
  },
  trainerBox: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: radius.lg,
    paddingVertical: 28,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ratingCard: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: 12,
    gap: 8,
  },
  ratingRow: { flexDirection: 'row', gap: 6 },
  ratingChip: {
    flex: 1,
    minHeight: 42,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  restHero: {
    borderRadius: radius.xl,
    padding: 20,
    gap: 10,
    minHeight: 250,
    overflow: 'hidden',
    position: 'relative',
  },
  restAyo: { position: 'absolute', right: -10, bottom: -8 },
  nextBox: {
    marginTop: 'auto',
    alignSelf: 'flex-start',
    borderRadius: radius.md,
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 2,
    maxWidth: 220,
  },
  celebrate: { flexDirection: 'row', alignItems: 'flex-end' },
  stats: { flexDirection: 'row', gap: 8, alignSelf: 'stretch' },
  stat: { flex: 1, borderRadius: radius.md, padding: 12, gap: 2 },
  streakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    alignSelf: 'stretch',
    borderRadius: radius.lg,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
});