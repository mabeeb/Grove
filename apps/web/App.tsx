import React, { useEffect, useRef, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { Platform, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import OnboardingScreen from './screens/OnboardingScreen';
import TeenConsentScreen from './screens/TeenConsentScreen';
import HealthCheckScreen from './screens/HealthCheckScreen';
import StartingPointScreen from './screens/StartingPointScreen';
import YourGoalScreen from './screens/YourGoalScreen';
import WhereAndWhenScreen from './screens/WhereAndWhenScreen';
import DailyHabitsScreen from './screens/DailyHabitsScreen';
import CheckinScreen from './screens/CheckinScreen';
import WorkoutScreen from './screens/WorkoutScreen';
import LibraryScreen from './screens/LibraryScreen';
import ExerciseDetailScreen from './screens/ExerciseDetailScreen';
import FocusWorkoutScreen from './screens/FocusWorkoutScreen';
import CommitScreen from './screens/CommitScreen';
import ProgressScreen from './screens/ProgressScreen';
import MeScreen from './screens/MeScreen';
import ChangeAvatarScreen from './screens/ChangeAvatarScreen';
import WeeklyReviewScreen from './screens/WeeklyReviewScreen';
import LessonScreen from './screens/LessonScreen';
import LessonQuizScreen from './screens/LessonQuizScreen';
import WelcomeBackScreen from './screens/WelcomeBackScreen';
import PhotoCaptureScreen from './screens/PhotoCaptureScreen';
import PhotoAlbumScreen from './screens/PhotoAlbumScreen';
import FoodScannerScreen from './screens/FoodScannerScreen';
import RunScreen from './screens/RunScreen';
import AccountScreen from './screens/AccountScreen';
import { ChangePasswordScreen, DeleteAccountScreen, DownloadDataScreen, WhatWeKeepScreen } from './screens/PrivacyScreens';
import SettingsScreen from './screens/SettingsScreen';
import HelpScreen from './screens/HelpScreen';
import CommunityPostScreen from './screens/CommunityPostScreen';
import CommunityScreen from './screens/CommunityScreen';
import CommunitySettingsScreen from './screens/CommunitySettingsScreen';
import FeedbackScreen from './screens/FeedbackScreen';
import NewPostScreen from './screens/NewPostScreen';
import { sendWaitingHurtReports } from './utils/hurtReports';
import { planHasPaused } from './utils/pausedMoves';
import ProfileScreen from './screens/ProfileScreen';
import BackupEmailScreen from './screens/BackupEmailScreen';
import LeaderboardScreen from './screens/LeaderboardScreen';
import { AuthScreen } from './screens/AuthScreen';
import { Pressable } from 'react-native';
import { AppTabBar } from './components/AppTabBar';
import { StreakCard } from './components/StreakCard';
import { MakeTodayWorkSheet } from './components/MakeTodayWorkSheet';
import { MorningSheet } from './components/MorningSheet';
import { AvatarLook } from './components/Avatar';
import { ProfilePicture } from './components/ProfilePicture';
import { useProfile } from './utils/profile';
import { Ayo } from './components/Guide';
import { Button, OptionCard } from './components/Guided';
import { Adire, Card, Eyebrow, Icon, IconWell, Note, Page, Pill, RowLink, type IconName } from './components/ui';
import { getData, STORAGE_KEYS } from './utils/storage';
import { canUseProgressPhotos, getPhotoSettings, getProgressPhotos, nextPhotoDate } from './utils/photos';
import { loadWebFonts } from './utils/fonts';
import { fonts, radius, type, useTokens } from './theme';
import { CommunityNotice } from './components/CommunityNotice';
import { NewsCards } from './components/NewsCards';
import { useNewsUpdates } from './utils/news';
import { MessageCard, UpdatePage } from './components/AppNotices';
import { APP_VERSION, isOlder, useAppConfig, useAppConfigUpdates } from './utils/appConfig';
import { UserProvider, useUser } from './utils/UserContext';
import { localIsoDate, type FormattedScheduleDay, type UserAnswers } from './utils/planEngine';
import {
  ActivityLog,
  countDoneThisWeek,
  fetchStreaks,
  getActivity,
  isWorkoutDoneToday,
  StreakResult,
} from './utils/streaks';
import {
  applyOverrideToSchedule,
  clearTodayOverride,
  getTodayOverride,
  TodayOverride,
} from './utils/todaySession';
import { useOfflineQueue } from './utils/offlineQueue';
import { getLastReturnHandled, getLastReviewedWeek, getProgressionState } from './utils/progressionSync';
import { getWelcomeBackPrompt } from './utils/returnAfterBreak';
import { getWeeklyReviewPrompt } from './utils/weeklyReview';
import {
  DEFAULT_REMINDER_SETTINGS,
  getMorningSheetDecision,
  getMorningSheetShown,
  getSavedReminderSettings,
  loadReminderSettings,
  markMorningSheetShown,
  MorningSheetDecision,
  ReminderCheckin,
  ReminderSettings,
  requestReminderPermission,
  rescheduleReminders,
  saveReminderSettings,
  scheduleWeek,
} from './utils/reminders';
import {
  buildTipContext,
  getTipForToday,
  getTipHistory,
  markTipShown,
  Tip,
  TipCheckinState,
  TipHistory,
  TOPIC_ICONS,
} from './utils/tips';

if (typeof document !== 'undefined' && !document.getElementById('ayo-web-viewport-fix')) {
  const style = document.createElement('style');
  style.id = 'ayo-web-viewport-fix';
  style.textContent = `
    html, body, #root {
      width: 100%;
      min-height: 100%;
      margin: 0;
      padding: 0;
      overflow-x: hidden;
      -webkit-text-size-adjust: 100%;
    }
    #root > div {
      width: 100%;
      min-height: 100%;
    }
  `;
  document.head.appendChild(style);
}


const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const FULL_DAY: Record<string, string> = {
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
  Sun: 'Sunday',
};
const LEVEL_NAME: Record<string, string> = { g: 'Gentle', m: 'Moderate', c: 'Challenging' };

function todayWeekday(): string {
  return WEEKDAYS[(new Date().getDay() + 6) % 7];
}

// Engine text can start in lower case when it is joined from parts.
function sentence(text: string): string {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

function greeting(): string {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

// The next planned session after today, looking up to a week ahead.
function nextSession(schedule: FormattedScheduleDay[]): FormattedScheduleDay | null {
  const start = WEEKDAYS.indexOf(todayWeekday());
  for (let step = 1; step <= 7; step++) {
    const found = schedule.find((d) => d.weekday === WEEKDAYS[(start + step) % 7]);
    if (found) return found;
  }
  return null;
}

function HomeScreen({ navigation }: any) {
  const t = useTokens();
  const insets = useSafeAreaInsets();
  const {
    plan,
    loading,
    error,
    regenerationError,
    answers,
    userId,
    accessToken,
    saveAnswers,
    regeneratePlan,
    loadUserData,
    clearError,
    clearRegenerationError,
  } = useUser();
  const { picture } = useProfile(userId, accessToken);
  const { pendingCounts, online } = useOfflineQueue();
  const planResult = plan;
  const [look, setLook] = useState<AvatarLook | null>(null);
  const [activityLog, setActivityLog] = useState<ActivityLog | null>(null);
  const [streak, setStreak] = useState<StreakResult | null>(null);
  const [todayOverride, setTodayOverride] = useState<TodayOverride | null>(null);
  const [makeTodayOpen, setMakeTodayOpen] = useState(false);
  const [reminderChoice, setReminderChoice] = useState<ReminderSettings | null | undefined>(undefined);
  const [reminderError, setReminderError] = useState<string | null>(null);
  const [morningSheet, setMorningSheet] = useState<MorningSheetDecision | null>(null);
  const [dailyTip, setDailyTip] = useState<Tip | null>(null);
  const [photoDue, setPhotoDue] = useState(false);

  const handleDoctorClearance = async () => {
    if (!answers) return;
    const updated: UserAnswers = { ...answers, cleared_by_doctor: true };
    await saveAnswers(updated);
    await regeneratePlan(updated);
  };

  const handleSwitchFocusAlternative = async (nextMode?: 'general' | 'balanced' | 'focused', nextArea?: string[]) => {
    if (!answers) return;
    const updated: UserAnswers = { ...answers };
    if (nextMode) updated.focus_mode = nextMode;
    if (nextArea) updated.focus_area = nextArea;
    await saveAnswers(updated);
    // Keep the saved level and step: without it the server rebuilds at the starting level.
    await regeneratePlan(updated, await getProgressionState().catch(() => null));
  };

  const handleRetry = async () => {
    clearError();
    clearRegenerationError();
    if (answers) {
      await regeneratePlan(answers, await getProgressionState().catch(() => null));
    } else {
      await loadUserData();
    }
  };

  const handleTurnOnReminders = async () => {
    const allowed = await requestReminderPermission().catch(() => false);
    if (!allowed) {
      setReminderError('Notifications are off in your phone’s settings.');
      return;
    }
    const next: ReminderSettings = { ...(await loadReminderSettings().catch(() => DEFAULT_REMINDER_SETTINGS)), morning: true, checkin: true };
    await saveReminderSettings(next).catch(() => {});
    setReminderChoice(next);
    setReminderError(null);
    await scheduleWeek(planResult, next).catch(() => {});
  };

  const handleDismissReminders = async () => {
    await saveReminderSettings(DEFAULT_REMINDER_SETTINGS).catch(() => {});
    setReminderChoice({ ...DEFAULT_REMINDER_SETTINGS });
    setReminderError(null);
  };

  // Refresh the avatar, streak, today-only override, and completion state each time Home comes back into view.
  const [refreshKey, setRefreshKey] = useState(0);
  const weeklyReviewOpenedRef = useRef(false);
  const welcomeBackOpenedRef = useRef(false);
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => setRefreshKey((k) => k + 1));
    return unsubscribe;
  }, [navigation]);

  const baseSchedule: FormattedScheduleDay[] = planResult?.schedule || [];
  const today = todayWeekday();
  const todayIso = localIsoDate();
  const { schedule, session, movedAwayTo } = (() => {
    const applied = applyOverrideToSchedule(baseSchedule, todayOverride, today);
    return { schedule: applied.schedule, session: applied.todaySession, movedAwayTo: applied.movedAwayTo };
  })();
  const trainingDays = schedule.map((d) => d.weekday);

  useEffect(() => {
    let active = true;
    getData<AvatarLook>(STORAGE_KEYS.AVATAR)
      .then((saved) => { if (active) setLook(saved); })
      .catch(() => { if (active) setLook(null); });
    getActivity()
      .then(async (log) => {
        if (active) setActivityLog(log);
        const [lastHandled, lastReviewedWeek] = await Promise.all([
          getLastReturnHandled(),
          getLastReviewedWeek(),
        ]);
        const welcomeBack = getWelcomeBackPrompt({
          activityLog: log,
          todayIso,
          lastHandled,
        });
        if (active && welcomeBack && !welcomeBackOpenedRef.current) {
          welcomeBackOpenedRef.current = true;
          navigation.navigate('WelcomeBack', welcomeBack);
          return;
        }
        const prompt = getWeeklyReviewPrompt({
          schedule: baseSchedule,
          activityLog: log,
          todayIso,
          lastReviewedWeek,
        });
        if (active && prompt && !weeklyReviewOpenedRef.current) {
          weeklyReviewOpenedRef.current = true;
          navigation.navigate('WeeklyReview', { weekKey: prompt.weekKey, reason: prompt.reason });
        }
      })
      .catch(() => { if (active) setActivityLog(null); });
    getTodayOverride(todayIso)
      .then((ov) => { if (active) setTodayOverride(ov); })
      .catch(() => { if (active) setTodayOverride(null); });
    if (trainingDays.length > 0) {
      fetchStreaks(trainingDays)
        .then((res) => { if (active) setStreak(res); })
        .catch(() => {});
    }
    if (canUseProgressPhotos(answers)) {
      Promise.all([getPhotoSettings(), getProgressPhotos()])
        .then(([settings, photos]) => {
          if (!active) return;
          setPhotoDue(Boolean(settings.enabled && nextPhotoDate(photos, todayIso) <= todayIso && settings.lastSkipped !== todayIso));
        })
        .catch(() => { if (active) setPhotoDue(false); });
    } else if (active) {
      setPhotoDue(false);
    }
    return () => { active = false; };
  }, [refreshKey, todayIso, trainingDays.join(','), answers]);

  useEffect(() => {
    let active = true;
    getSavedReminderSettings()
      .then((saved) => { if (active) setReminderChoice(saved); })
      .catch(() => { if (active) setReminderChoice(null); });
    return () => { active = false; };
  }, [refreshKey]);

  useEffect(() => {
    if (loading || !planResult) return;
    rescheduleReminders().catch(() => {});
  }, [loading, planResult, refreshKey]);

  // An exercise in this saved plan was paused for safety: get a plan without it. Once for each change;
  // offline, the workout itself leaves it out (utils/pausedMoves.ts).
  const { paused_exercises } = useAppConfig();
  const replacedFor = useRef('');
  useEffect(() => {
    const key = paused_exercises.join(',');
    if (loading || !answers || !online || replacedFor.current === key || !planHasPaused(planResult?.schedule, paused_exercises)) return;
    replacedFor.current = key;
    void (async () => regeneratePlan(answers, await getProgressionState().catch(() => null)))();
  }, [paused_exercises, planResult, loading, online]);

  const next = nextSession(schedule);
  const name = answers?.nickname || 'Welcome';
  const doneToday = isWorkoutDoneToday(activityLog, todayIso);
  const pendingSplitPart2 = Boolean(todayOverride?.split && todayOverride.selectedPart === 2);
  const doneThisWeek = countDoneThisWeek(activityLog, todayIso);
  const streakCount = streak?.session_streak ?? 0;
  const pendingSyncCount = pendingCounts.checkins + pendingCounts.workouts;
  const activeError = regenerationError || error;

  useEffect(() => {
    let active = true;
    if (loading || !planResult || planResult.status !== 'plan' || doneToday) return;
    (async () => {
      try {
        const [shown, lastCheckin, reminders] = await Promise.all([
          getMorningSheetShown().catch(() => null),
          getData<ReminderCheckin>('@workout_app_last_checkin').catch(() => null),
          loadReminderSettings().catch(() => null),
        ]);
        const decision = getMorningSheetDecision({
          now: new Date(),
          todayIso,
          lastShownDate: shown,
          doneToday,
          onHold: planResult.status !== 'plan',
          session: session || null,
          lastCheckin: lastCheckin || null,
          hour: reminders?.hour,
        });
        if (!active || !decision) return;
        await markMorningSheetShown(todayIso).catch(() => {});
        if (active) setMorningSheet(decision);
      } catch {
        if (active) setMorningSheet(null);
      }
    })();
    return () => { active = false; };
  }, [loading, refreshKey, doneToday, todayIso, planResult?.status, session?.name, session?.minutes]);

  useEffect(() => {
    let active = true;
    if (loading || !answers || planResult?.status !== 'plan') return;
    (async () => {
      try {
        const history: TipHistory = await getTipHistory().catch(() => ({ shown: {} } as TipHistory));
        const lastCheckin = await getData<TipCheckinState>('@workout_app_last_checkin').catch(() => null);
        const now = new Date();
        const context = buildTipContext({
          answers,
          plan: planResult,
          workout: Boolean(session),
          lastCheckIn: lastCheckin,
          now,
        });
        const tip = getTipForToday(context, now, history);
        if (!active || !tip) return;
        if (!history.shown[todayIso]) {
          await markTipShown(todayIso, tip.id).catch(() => undefined);
        }
        if (active) setDailyTip(tip);
      } catch {
        if (active) setDailyTip(null);
      }
    })();
    return () => { active = false; };
  }, [answers, loading, planResult, refreshKey, session, todayIso]);

  const header = (
    <View style={styles.header}>
      <ProfilePicture picture={picture} look={look} size={52} />
      <View style={{ flex: 1 }}>
        <Text style={[type.bodySmall, { color: t.text3 }]}>{greeting()}</Text>
        <Text style={[type.title, { color: t.text, fontSize: 24, lineHeight: 28 }]}>{name}</Text>
      </View>
    </View>
  );

  const systemBanners = (
    <>
      {!online ? (
        <Note tone="warn" title="Offline:">
          Your plan, timer and local health records keep working on this device.
        </Note>
      ) : null}
      {pendingSyncCount > 0 ? (
        <Note tone="info" title="Sync waiting:">
          {online
            ? `${pendingSyncCount} local ${pendingSyncCount === 1 ? 'update is' : 'updates are'} saved on this phone and waiting to sync.`
            : `${pendingSyncCount} local ${pendingSyncCount === 1 ? 'update' : 'updates'} will sync when you are back online.`}
        </Note>
      ) : null}
      {activeError && planResult ? (
        <Card style={{ gap: 10 }}>
          <Note tone="danger" title="Could not refresh your plan:">
            {activeError}
          </Note>
          <Button ghost label="Try again" onPress={handleRetry} />
        </Card>
      ) : null}
    </>
  );

  const libraryLink = (
    <RowLink icon="book" iconBg={t.accentSoft} iconColor={t.accentInk} title="Exercise library"
      sub="Every move with how to do it, plus focus workouts" onPress={() => navigation.navigate('Library')} />
  );

  const remindersOptInCard = (
    <Card>
      <Text style={[type.subheading, { color: t.text }]}>Morning reminders</Text>
      <Text style={[type.bodySmall, { color: t.text2 }]}>Every day at 8:00 am, your time.</Text>
      {Platform.OS === 'web' ? (
        <Text style={[type.note, { color: t.text3 }]}>Reminders arrive in the phone app.</Text>
      ) : null}
      {reminderError ? <Note tone="warn">{reminderError}</Note> : null}
      {Platform.OS === 'web' ? (
        <Button label="OK" onPress={handleDismissReminders} />
      ) : (
        <View style={{ gap: 8 }}>
          <Button label="Turn on reminders" onPress={handleTurnOnReminders} />
          <Button ghost label="Not now" onPress={handleDismissReminders} />
        </View>
      )}
    </Card>
  );

  const onHold = Boolean(planResult && planResult.status !== 'plan');
  let body: React.ReactNode;
  if (loading) {
    body = (
      <View accessibilityLabel="Loading today's plan" style={{ gap: 14 }}>
        <View style={[styles.skeletonHero, { backgroundColor: t.fill }]} />
        <View style={[styles.skeletonCard, { backgroundColor: t.fill }]} />
        <View style={[styles.skeletonCard, { backgroundColor: t.fill }]} />
      </View>
    );
  } else if (activeError && !planResult) {
    body = (
      <>
        <Card style={{ gap: 14 }}>
          <View style={styles.guideRow}>
            <Ayo mood="care" size={76} />
            <Text style={[type.title, { color: t.text, flex: 1, fontSize: 24, lineHeight: 28 }]}>
              Could not load your plan
            </Text>
          </View>
          <Note tone="danger">{activeError}</Note>
          <Text style={[type.bodySmall, { color: t.text2 }]}>
            Your saved answers on this phone are safe. Check your connection and try again.
          </Text>
          <Button label="Try again" onPress={handleRetry} />
        </Card>
        {libraryLink}
      </>
    );
  } else if (planResult && planResult.status === 'plan') {
    const doneSummary =
      `This week: ${doneThisWeek} of ${planResult.days} ${planResult.days === 1 ? 'session' : 'sessions'} done` +
      (streakCount > 0 ? ` · ${streakCount}-session streak` : '');

    body = (
      <>
        {session && doneToday && !pendingSplitPart2 ? (
          <>
            <Adire style={styles.hero}>
              <View style={styles.heroAyo} pointerEvents="none"><Ayo mood="cheer" size={124} /></View>
              <Pill
                tone="glass"
                icon={<Icon name="check" color={t.mint} size={14} stroke={2.6} />}
                label="Done for today"
              />
              <Text style={[type.hero, { color: t.onForest, maxWidth: 230 }]}>{session.name} complete</Text>
              <Text style={[type.bodySmall, { color: t.mint, maxWidth: 225, fontSize: 14, lineHeight: 20 }]}>
                {doneSummary}
              </Text>
            </Adire>

            {next ? (
              <Card>
                <Eyebrow>Next workout</Eyebrow>
                <Text style={[type.subheading, { color: t.text }]}>
                  {FULL_DAY[next.weekday] || next.weekday} · {next.name}
                </Text>
                <Text style={[type.note, { color: t.text2 }]}>
                  {Math.round(next.minutes)} min · Rest days help your muscles recover and never break your streak.
                </Text>
              </Card>
            ) : null}
          </>
        ) : session ? (
          <Adire style={styles.hero}>
            <View style={styles.heroAyo} pointerEvents="none"><Ayo mood="idle" size={124} /></View>
            <Eyebrow color={t.mint}>Today · {FULL_DAY[today]}</Eyebrow>
            <Text style={[type.hero, { color: t.onForest, maxWidth: 230 }]}>{session.name}</Text>
            {session.items?.length ? (
              <Text style={[type.bodySmall, { color: t.onForestMuted, maxWidth: 220, fontSize: 14, lineHeight: 20 }]} numberOfLines={2}>
                {session.items.slice(0, 4).map((i) => i.name).join(', ')}
              </Text>
            ) : null}
            <View style={styles.pills}>
              <Pill tone="glass" label={`${Math.round(session.minutes)} min`} />
              <Pill tone="glass" label={`${session.items?.length ?? 0} moves`} />
              {session.circuit ? <Pill tone="glass" label="Circuit" /> : null}
              {pendingSplitPart2 ? <Pill tone="lighter" label="Part 2 of 2" /> : todayOverride ? <Pill tone="lighter" label="Adjusted today" /> : null}
            </View>
            <View style={{ marginTop: 8, gap: 8 }}>
              <Button variant="mint" icon="play" label="Check in and start" onPress={() => navigation.navigate('Checkin')} />
              {answers ? (
                <Button variant="glass" label="Make today work" onPress={() => setMakeTodayOpen(true)} />
              ) : null}
            </View>
          </Adire>
        ) : (
          <View style={[styles.restHero, { backgroundColor: t.primarySoft }]}>
            <View style={styles.restAyo} pointerEvents="none"><Ayo mood={doneToday ? 'cheer' : 'idle'} size={140} /></View>
            <Eyebrow color={t.primaryText}>Today · {FULL_DAY[today]}</Eyebrow>
            <Text style={[type.hero, { color: t.text }]}>Rest day</Text>
            <Text style={[type.bodySmall, { color: t.text2, maxWidth: 210 }]}>
              {movedAwayTo
                ? `Moved today's session to ${FULL_DAY[movedAwayTo] || movedAwayTo}. Your streak follows your updated schedule.`
                : doneToday
                  ? 'Extra workout logged today. Rest well now.'
                  : 'Muscles get stronger while you rest. Enjoy it.'}
            </Text>
            {movedAwayTo ? (
              <View style={{ alignSelf: 'flex-start', marginTop: 4 }}>
                <Button
                  ghost
                  label="Undo move"
                  onPress={async () => {
                    await clearTodayOverride();
                    setTodayOverride(null);
                  }}
                />
              </View>
            ) : null}
            {next ? (
              <View style={[styles.nextBox, { backgroundColor: t.surface }]}>
                <Eyebrow>Next workout</Eyebrow>
                <Text style={[type.subheading, { color: t.text, fontSize: 15 }]}>{next.weekday} · {next.name}</Text>
                <Text style={[type.note, { color: t.text3 }]}>{Math.round(next.minutes)} min</Text>
              </View>
            ) : null}
          </View>
        )}

        {todayOverride && todayOverride.result.notes?.length > 0 ? (
          <Note tone="ok" title="Today only:">
            {todayOverride.result.notes[0]}
          </Note>
        ) : null}

        <StreakCard trainingDays={trainingDays} refreshKey={refreshKey} />

        {photoDue ? (
          <Card>
            <View style={styles.rowBetween}>
              <IconWell name="camera" bg={t.primarySoft} color={t.primary} />
              <Pill tone="soft" label="Due today" />
            </View>
            <Text style={[type.subheading, { color: t.text }]}>Progress photo day</Text>
            <Text style={[type.bodySmall, { color: t.text2 }]}>
              Same place, same light, similar clothes. Prop the phone at waist height and use the 10-second timer.
            </Text>
            <Button icon="camera" label="Take three photos" onPress={() => navigation.navigate('PhotoCapture')} />
            <Text style={[type.note, { color: t.text3 }]}>Front, left side and right side in one album. No points are given for photos.</Text>
          </Card>
        ) : null}

        {dailyTip ? (
          <Card>
            <View style={styles.rowBetween}>
              <IconWell name={TOPIC_ICONS[dailyTip.topic] as IconName} bg={t.accentSoft} color={t.accentInk} />
              <Eyebrow>Tip of the day</Eyebrow>
            </View>
            <Text style={[type.subheading, { color: t.text }]}>{dailyTip.title}</Text>
            <Text style={[type.body, { color: t.text2 }]}>{dailyTip.text}</Text>
          </Card>
        ) : null}

        {reminderChoice === null ? remindersOptInCard : null}

        <Card>
          <View style={styles.rowBetween}>
            <Text style={[type.subheading, { color: t.text }]}>This week</Text>
            <Text style={[type.note, { color: t.text3 }]}>{planResult.days} workouts</Text>
          </View>
          {schedule.map((day, index) => {
            const isToday = day.weekday === today;
            const dayDone = isToday && doneToday;
            return (
              <View key={`${day.weekday}-${index}`} style={[styles.dayRow, { borderTopColor: t.line }, index === 0 && { borderTopWidth: 0, paddingTop: 0 }]}>
                <View style={styles.rowBetween}>
                  <Text style={[type.bodySmall, { color: t.text, flex: 1 }]}>
                    <Text style={{ fontWeight: '700', color: isToday ? t.primaryText : t.text }}>{isToday ? 'Today' : day.weekday}</Text>
                    {'  ·  '}{day.name}{day.circuit ? ' (circuit)' : ''}
                  </Text>
                  <Text style={[type.note, { color: dayDone ? t.primaryText : t.text3, fontWeight: dayDone ? '600' : '400' }]}>
                    {dayDone ? 'Done' : `${Math.round(day.minutes)} min`}
                  </Text>
                </View>
                {day.items?.length ? (
                  <Text style={[type.note, { color: t.text3 }]}>{day.items.map((i) => `${i.name} (${i.dose_text})`).join(' · ')}</Text>
                ) : null}
              </View>
            );
          })}
        </Card>

        <Card>
          <Text style={[type.subheading, { color: t.text }]}>Your plan</Text>
          <View style={styles.pills}>
            <Pill tone="soft" label={`${LEVEL_NAME[String(planResult.level)] || planResult.level} level`} />
            <Pill label={`${planResult.days} days a week`} />
            {planResult.family ? <Pill label={String(planResult.family)} /> : null}
            {planResult.focus_mode ? <Pill label={`Focus: ${String(planResult.focus_mode).replace('_', ' ')}`} /> : null}
          </View>
          <Text style={[type.bodySmall, { color: t.text2 }]}>
            {sentence(planResult.why?.join(' · ') || planResult.notes?.[0] || 'Your personal plan is ready.')}
          </Text>
          {planResult.notes && planResult.notes.length > 0 ? (
            <View style={{ gap: 6 }}>
              <Eyebrow>Plan and safety notes</Eyebrow>
              {planResult.notes.map((n: string, idx: number) => (
                <Text key={idx} style={[type.note, { color: t.text2 }]}>• {n}</Text>
              ))}
            </View>
          ) : null}
        </Card>

        {libraryLink}
        <Button ghost label="Retake the questionnaire" onPress={() => navigation.navigate('Onboarding')} />
      </>
    );
  } else if (planResult && planResult.status === 'focus_unavailable') {
    body = (
      <>
        <Card>
          <View style={styles.guideRow}>
            <Ayo mood="care" size={72} />
            <Text style={[type.title, { color: t.text, flex: 1, fontSize: 24, lineHeight: 28 }]}>A focus-only plan isn't safe for you yet</Text>
          </View>
          <Text style={[type.body, { color: t.text2 }]}>{planResult.message}</Text>
          {planResult.reasons && planResult.reasons.length > 0 ? (
            <View style={{ gap: 4 }}>
              <Eyebrow>Why</Eyebrow>
              {planResult.reasons.map((r: string, i: number) => (
                <Text key={i} style={[type.note, { color: t.text2 }]}>• {r}</Text>
              ))}
            </View>
          ) : null}
          {planResult.alternatives && planResult.alternatives.length > 0 ? (
            <View style={{ gap: 8 }}>
              <Eyebrow>Safe choices</Eyebrow>
              {planResult.alternatives.map((alt: any, i: number) => (
                <OptionCard key={i} title={alt.label || String(alt)} onPress={() => handleSwitchFocusAlternative(alt.focus_mode, alt.focus_area)} />
              ))}
            </View>
          ) : null}
        </Card>
        <Button ghost label="Change my goal or focus areas" onPress={() => navigation.navigate('YourGoal')} />
      </>
    );
  } else if (planResult) {
    body = (
      <>
        <Card style={{ gap: 16 }}>
          <View style={styles.guideRow}>
            <Ayo mood="serious" size={84} />
            <View style={[styles.lockWell, { backgroundColor: t.dangerSoft }]}><Icon name="lock" color={t.danger} size={26} stroke={2.2} /></View>
          </View>
          <Text style={[type.title, { color: t.text }]}>Your plan is on hold for now</Text>
          <Text style={[type.body, { color: t.text2 }]}>{planResult.message}</Text>
          {planResult.status === 'see_doctor' ? (
            <>
              <Note tone="danger">Chest pain, fainting or trouble breathing right now? Call emergency services (112 in Nigeria).</Note>
              <Button label="My doctor has cleared me" onPress={handleDoctorClearance} />
            </>
          ) : null}
          <Button ghost label="Update my answers" onPress={() => navigation.navigate('Onboarding')} />
        </Card>
        {libraryLink}
      </>
    );
  } else {
    body = (
      <>
        <Adire style={[styles.hero, { alignItems: 'center', paddingVertical: 32 }]}>
          <Ayo mood="cheer" size={170} />
          <Text style={[type.display, { color: t.onForest, textAlign: 'center' }]}>Your home workout, made for you.</Text>
          <Text style={[type.bodySmall, { color: t.onForestMuted, textAlign: 'center' }]}>
            Fola asks a few questions, then builds a safe plan for your body, your space and your week.
          </Text>
          <View style={{ alignSelf: 'stretch', marginTop: 6 }}>
            <Button variant="mint" label="Let's start" onPress={() => navigation.navigate('Onboarding')} />
          </View>
        </Adire>
        {libraryLink}
      </>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Page padTop={insets.top + 18}>
        {header}
        {systemBanners}
        {onHold ? null : <CommunityNotice navigation={navigation} />}
        {onHold ? null : <NewsCards accessToken={accessToken} />}
        {body}
        {/* Stopping for a doctor's check comes before any news. */}
        {onHold ? <NewsCards accessToken={accessToken} /> : null}
      </Page>
      {answers ? (
        <MakeTodayWorkSheet
          visible={makeTodayOpen}
          onClose={() => setMakeTodayOpen(false)}
          answers={answers}
          accessToken={accessToken}
          baseSchedule={baseSchedule}
          todayWeekday={today}
          currentSession={session}
          activeOverride={todayOverride}
          onApplied={(ov) => setTodayOverride(ov)}
        />
      ) : null}
      <MorningSheet
        visible={Boolean(morningSheet)}
        decision={morningSheet}
        streakCount={streakCount}
        onClose={() => setMorningSheet(null)}
        onPrimary={() => {
          const action = morningSheet?.mainAction;
          setMorningSheet(null);
          if (action === 'checkin') navigation.navigate('Checkin');
          if (action === 'workout') navigation.navigate('Workout');
        }}
      />
      <StatusBar style="dark" />
    </View>
  );
}

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function MainTabs() {
  const { width } = useWindowDimensions();
  const isWide = width >= 768;

  return (
    <Tab.Navigator
      initialRouteName="Today"
      screenOptions={{
        headerShown: false,
        tabBarPosition: isWide ? 'left' : 'bottom',
      }}
      tabBar={(props) => <AppTabBar {...props} isWide={isWide} />}
    >
      <Tab.Screen name="Today" component={HomeScreen} />
      <Tab.Screen name="Progress" component={ProgressScreen} />
      <Tab.Screen name="Library" component={LibraryScreen} />
      <Tab.Screen name="Me" component={MeScreen} />
    </Tab.Navigator>
  );
}

function AccountGate() {
  const t = useTokens();
  const { loading } = useUser();
  // The signed-out pages show first (owner, 11 Dec 2026: "sign up or sign in first always"): welcome,
  // sign-in, sign-up, the 6-digit code step and "Forgot password?" all happen there, and signing in
  // opens the app (the questionnaire first when it isn't done yet).
  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
        <Ayo mood="idle" size={96} />
        <Text style={[type.bodySmall, { color: t.text3 }]}>Loading your account…</Text>
        <StatusBar style="dark" />
      </View>
    );
  }
  return (
    <View style={{ flex: 1 }}>
      <AuthScreen />
      <StatusBar style="dark" />
    </View>
  );
}

function MainApp() {
  const t = useTokens();
  const { answers, accessToken } = useUser();
  useNewsUpdates(accessToken);
  useEffect(() => { if (accessToken) void sendWaitingHurtReports().catch(() => {}); }, [accessToken]);
  // Straight after signing up or signing in: the questionnaire first when this account hasn't
  // answered it yet, otherwise Today (owner, 11 Dec 2026). The answers are already loaded here:
  // loginUser restores them from the account before the app opens.
  const [firstRoute] = useState(answers ? 'Home' : 'Onboarding');
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName={firstRoute} screenOptions={{
        headerStyle: { backgroundColor: t.bg },
        headerShadowVisible: false,
        headerTintColor: t.text,
        headerTitleStyle: { fontFamily: fonts.display, fontWeight: '700', fontSize: 18, color: t.text },
        contentStyle: { backgroundColor: t.bg },
      }}>
        <Stack.Screen name="Home" component={MainTabs} options={{ title: 'Today', headerShown: false }} />
        {/* The guided screens draw their own top bar (back arrow and progress), so no header. */}
        <Stack.Screen name="Onboarding" component={OnboardingScreen} options={{ title: 'About you', headerShown: false }} />
        <Stack.Screen name="TeenConsent" component={TeenConsentScreen} options={{ title: 'Before you start' }} />
        <Stack.Screen name="HealthCheck" component={HealthCheckScreen} options={{ title: 'Health check', headerShown: false }} />
        <Stack.Screen name="StartingPoint" component={StartingPointScreen} options={{ title: 'Starting point', headerShown: false }} />
        <Stack.Screen name="YourGoal" component={YourGoalScreen} options={{ title: 'Your goal', headerShown: false }} />
        <Stack.Screen name="WhereAndWhen" component={WhereAndWhenScreen} options={{ title: 'Where and when', headerShown: false }} />
        <Stack.Screen name="DailyHabits" component={DailyHabitsScreen} options={{ title: 'Daily habits', headerShown: false }} />
        <Stack.Screen name="Commit" component={CommitScreen} options={{ title: 'Your plan', headerShown: false }} />
        <Stack.Screen name="Checkin" component={CheckinScreen} options={{ title: 'Check-in' }} />
        <Stack.Screen name="Workout" component={WorkoutScreen} options={{ title: 'Workout' }} />
        <Stack.Screen name="ExerciseDetail" component={ExerciseDetailScreen} options={{ title: 'Exercise' }} />
        <Stack.Screen name="FocusWorkout" component={FocusWorkoutScreen} options={{ title: 'Focus workout' }} />
        <Stack.Screen name="ChangeAvatar" component={ChangeAvatarScreen} options={{ title: 'Change my avatar' }} />
        <Stack.Screen name="WeeklyReview" component={WeeklyReviewScreen} options={{ title: 'Weekly review' }} />
        <Stack.Screen name="Lesson" component={LessonScreen} options={{ title: 'Lesson' }} />
        <Stack.Screen name="LessonQuiz" component={LessonQuizScreen} options={{ title: 'Quiz' }} />
        <Stack.Screen name="WelcomeBack" component={WelcomeBackScreen} options={{ title: 'Welcome back', headerShown: false }} />
        <Stack.Screen name="PhotoCapture" component={PhotoCaptureScreen} options={{ title: 'Progress photo' }} />
        <Stack.Screen name="PhotoAlbum" component={PhotoAlbumScreen} options={{ title: 'Photo albums' }} />
        <Stack.Screen name="FoodScanner" component={FoodScannerScreen} options={{ title: 'Food scanner' }} />
        <Stack.Screen name="Run" component={RunScreen} options={{ title: 'Run', headerShown: false }} />
        <Stack.Screen name="Account" component={AccountScreen} options={{ title: 'Account', headerShown: false }} />
        <Stack.Screen name="Leaderboard" component={LeaderboardScreen} options={{ title: 'Leaderboard', headerShown: false }} />
        <Stack.Screen name="Community" component={CommunityScreen} options={{ title: 'Community', headerShown: false }} />
        <Stack.Screen name="CommunityPost" component={CommunityPostScreen} options={{ title: 'A post', headerShown: false }} />
        <Stack.Screen name="NewPost" component={NewPostScreen} options={{ title: 'New post', headerShown: false }} />
        <Stack.Screen name="CommunitySettings" component={CommunitySettingsScreen} options={{ title: 'Community settings', headerShown: false }} />
        <Stack.Screen name="Feedback" component={FeedbackScreen} options={{ title: 'Tell us what you think', headerShown: false }} />
        <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: 'Your profile', headerShown: false }} />
        <Stack.Screen name="BackupEmail" component={BackupEmailScreen} options={{ title: 'Backup email', headerShown: false }} />
        <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} options={{ title: 'Password', headerShown: false }} />
        <Stack.Screen name="WhatWeKeep" component={WhatWeKeepScreen} options={{ title: 'What we keep', headerShown: false }} />
        <Stack.Screen name="DownloadData" component={DownloadDataScreen} options={{ title: 'Download my data', headerShown: false }} />
        <Stack.Screen name="DeleteAccount" component={DeleteAccountScreen} options={{ title: 'Delete my account', headerShown: false }} />
        <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: 'Settings', headerShown: false }} />
        <Stack.Screen name="Help" component={HelpScreen} options={{ title: 'Help', headerShown: false }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

function Root() {
  const { accessToken, loading } = useUser();
  useAppConfigUpdates();
  const { min_version } = useAppConfig();

  if (isOlder(APP_VERSION, min_version)) {
    return (
      <View style={{ flex: 1 }}>
        <UpdatePage />
        <StatusBar style="dark" />
      </View>
    );
  }

  // Account first: until someone signs in and verifies their email, the app
  // shows only the account screen. Everything the app saves then belongs to
  // that account and follows it to a new phone or a reinstall.
  return (
    <View style={{ flex: 1 }}>
      {loading || !accessToken ? <AccountGate /> : <MainApp />}
      <MessageCard />
    </View>
  );
}

export default function App() {
  useEffect(() => { loadWebFonts(); }, []);
  // Every screen that calls useUser() (Home, Check-in, the offline queue) must sit inside
  // UserProvider, or it throws "useUser must be used within a UserProvider" and the page is blank.
  return (
    <UserProvider>
      {/* AppNotices sits outside the navigation, which would otherwise bring this with it. */}
      <SafeAreaProvider>
        <Root />
      </SafeAreaProvider>
    </UserProvider>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 2 },
  hero: { borderRadius: radius.xl, padding: 20, gap: 10, position: 'relative' },
  heroAyo: { position: 'absolute', right: 4, top: 36 },
  restHero: { borderRadius: radius.xl, padding: 20, gap: 10, minHeight: 250, overflow: 'hidden', position: 'relative' },
  restAyo: { position: 'absolute', right: -10, bottom: -8 },
  nextBox: { marginTop: 'auto', alignSelf: 'flex-start', borderRadius: radius.md, paddingVertical: 12, paddingHorizontal: 14, gap: 2, maxWidth: 200 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, maxWidth: 260 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  dayRow: { gap: 4, paddingTop: 10, borderTopWidth: 1 },
  guideRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  lockWell: { width: 56, height: 56, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  skeletonHero: { height: 190, borderRadius: radius.xl },
  skeletonCard: { height: 120, borderRadius: radius.lg },
});
