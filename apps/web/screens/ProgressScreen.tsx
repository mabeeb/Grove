import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, AvatarLook, DEFAULT_LOOK } from '../components/Avatar';
import { Button } from '../components/Guided';
import { PhotosPanel } from '../components/PhotosPanel';
import { StreakCard } from '../components/StreakCard';
import { Adire, Card, Eyebrow, Icon, Note, Page, Pill } from '../components/ui';
import { radius, type, useTokens } from '../theme';
import { localIsoDate } from '../utils/planEngine';
import { canUseProgressPhotos } from '../utils/photos';
import {
  buildMonthRows,
  GOAL_OPTIONS,
  groupHistoryByWeek,
  LEVEL_ROADMAP,
  MONTH_NAMES,
  WEEKDAYS,
} from '../utils/progressHelpers';
import { getData, STORAGE_KEYS } from '../utils/storage';
import {
  ActivityLog,
  fetchStreaks,
  getActivity,
  setStreakGoal,
  StreakResult,
} from '../utils/streaks';
import { useUser } from '../utils/UserContext';
import { Level, LEVEL_NAMES, LEVELS } from '../utils/weeklyProgression';

type ProgressTab = 'streak' | 'path' | 'history' | 'points' | 'photos';

const TABS: { id: ProgressTab; label: string }[] = [
  { id: 'streak', label: 'Streak' },
  { id: 'path', label: 'Path' },
  { id: 'history', label: 'History' },
  { id: 'points', label: 'Points' },
];

export default function ProgressScreen({ navigation }: any) {
  const t = useTokens();
  const insets = useSafeAreaInsets();
  const { plan, answers } = useUser();

  const [activeTab, setActiveTab] = useState<ProgressTab>('streak');
  const [log, setLog] = useState<ActivityLog | null>(null);
  const [streak, setStreak] = useState<StreakResult | null>(null);
  const [avatarLook, setAvatarLook] = useState<AvatarLook>(DEFAULT_LOOK);
  const [refreshKey, setRefreshKey] = useState(0);
  const [savingGoal, setSavingGoal] = useState(false);
  const photosAllowed = canUseProgressPhotos(answers);
  const tabs = photosAllowed ? [...TABS, { id: 'photos' as const, label: 'Photos' }] : TABS;

  const now = new Date();
  const todayIso = localIsoDate(now);
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => setRefreshKey((k) => k + 1));
    return unsubscribe;
  }, [navigation]);

  useEffect(() => {
    if (!photosAllowed && activeTab === 'photos') setActiveTab('streak');
  }, [photosAllowed, activeTab]);

  const schedule = plan?.status === 'plan' ? plan.schedule || [] : [];
  const trainingDays = schedule.map((d) => d.weekday);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [activity, savedAvatar] = await Promise.all([
          getActivity(),
          getData<AvatarLook>(STORAGE_KEYS.AVATAR).catch(() => null),
        ]);
        if (!active) return;
        setLog(activity);
        if (savedAvatar) setAvatarLook({ ...DEFAULT_LOOK, ...savedAvatar });
        if (plan?.status === 'plan') {
          const result = await fetchStreaks(trainingDays);
          if (active) setStreak(result);
        }
      } catch {
        if (active) setLog(null);
      }
    })();
    return () => { active = false; };
  }, [refreshKey, plan?.status, trainingDays.join(',')]);

  const doneSet = useMemo(() => new Set(log?.done ?? []), [log?.done]);
  const protectedSet = useMemo(() => new Set(log?.protected ?? []), [log?.protected]);
  const plannedSet = useMemo(() => new Set(trainingDays), [trainingDays.join(',')]);

  const monthRows = useMemo(() => buildMonthRows(viewYear, viewMonth), [viewYear, viewMonth]);
  const isCurrentMonth = viewYear === now.getFullYear() && viewMonth === now.getMonth();

  const handleStepMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    if (
      next.getFullYear() > now.getFullYear() ||
      (next.getFullYear() === now.getFullYear() && next.getMonth() > now.getMonth())
    ) {
      return;
    }
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const handleSelectGoal = async (weeks: number | null) => {
    if (savingGoal) return;
    setSavingGoal(true);
    try {
      const updated = await setStreakGoal(weeks);
      setLog(updated);
      setRefreshKey((k) => k + 1);
    } finally {
      setSavingGoal(false);
    }
  };

  const levelCode: Level = plan?.status === 'plan' && plan.level ? plan.level : 'g';
  const levelName = LEVEL_NAMES[levelCode];
  const currentStep =
    plan?.status === 'plan' && typeof plan.raw?.step === 'number' ? plan.raw.step : 1;
  const currentLevelIdx = LEVELS.indexOf(levelCode);
  const sessionMinutes = plan?.status === 'plan' ? Math.round(plan.minutes ?? 20) : 20;

  const totalSessions = log?.done.length ?? 0;
  const currentSessionStreak = streak?.session_streak ?? 0;
  const bestSessionStreak = streak?.best_session_streak ?? 0;
  const currentWeekStreak = streak?.week_streak ?? 0;
  const bestWeekStreak = streak?.best_week_streak ?? 0;
  const selectedGoalWeeks = log?.goalWeeks ?? null;

  const historyGroups = useMemo(
    () => groupHistoryByWeek(log, schedule, levelName, currentStep, todayIso),
    [log, schedule, levelName, currentStep, todayIso]
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Page padTop={insets.top + 18}>
        <View style={styles.header}>
          <Text style={[type.title, { color: t.text }]}>Progress</Text>
          {plan?.status === 'plan' ? (
            <Pill tone="soft" label={`${levelName} · Step ${currentStep}`} />
          ) : null}
        </View>

        {plan?.status === 'plan' ? (
          <>
            {/* Summary stats */}
            <View style={styles.statsRow}>
              <View style={[styles.statCard, { backgroundColor: t.surface, borderColor: t.line }]}>
                <Eyebrow>Workouts</Eyebrow>
                <Text style={[type.heading, { color: t.text, fontSize: 22, fontVariant: ['tabular-nums'] }]}>
                  {totalSessions}
                </Text>
                <Text style={[type.note, { color: t.text3 }]}>completed</Text>
              </View>

              <View style={[styles.statCard, { backgroundColor: t.surface, borderColor: t.line }]}>
                <Eyebrow>Session streak</Eyebrow>
                <Text style={[type.heading, { color: t.text, fontSize: 22, fontVariant: ['tabular-nums'] }]}>
                  {currentSessionStreak}
                </Text>
                <Text style={[type.note, { color: t.text3 }]}>best {bestSessionStreak}</Text>
              </View>

              <View style={[styles.statCard, { backgroundColor: t.surface, borderColor: t.line }]}>
                <Eyebrow>Full weeks</Eyebrow>
                <Text style={[type.heading, { color: t.text, fontSize: 22, fontVariant: ['tabular-nums'] }]}>
                  {currentWeekStreak}
                </Text>
                <Text style={[type.note, { color: t.text3 }]}>best {bestWeekStreak}</Text>
              </View>
            </View>

            {/* Filter pills */}
            <View style={styles.tabRow} accessibilityRole="tablist">
              {tabs.map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <Pressable
                    key={tab.id}
                    onPress={() => setActiveTab(tab.id)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected }}
                    style={[
                      styles.tabPill,
                      {
                        backgroundColor: selected ? t.primarySoft : t.surface,
                        borderColor: selected ? t.primary : t.line,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        type.bodySmall,
                        {
                          color: selected ? t.primaryText : t.text2,
                          fontWeight: selected ? '700' : '600',
                          fontSize: 14,
                        },
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {activeTab === 'streak' && (
              <>
                <StreakCard trainingDays={trainingDays} refreshKey={refreshKey} />

                {/* Streak goal picker */}
                <Card>
                  <View style={styles.rowBetween}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[type.subheading, { color: t.text }]}>Streak goal</Text>
                      <Text style={[type.note, { color: t.text3 }]}>
                        Pick a target of full weeks in a row, or train without one.
                      </Text>
                    </View>
                    {selectedGoalWeeks ? (
                      <Pill
                        tone="soft"
                        label={
                          currentWeekStreak >= selectedGoalWeeks
                            ? 'Reached'
                            : `${Math.min(currentWeekStreak, selectedGoalWeeks)} / ${selectedGoalWeeks} wks`
                        }
                      />
                    ) : null}
                  </View>

                  <View style={styles.goalRow}>
                    {GOAL_OPTIONS.map((opt) => {
                      const active = selectedGoalWeeks === opt.weeks;
                      return (
                        <Pressable
                          key={opt.label}
                          onPress={() => handleSelectGoal(opt.weeks)}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                          style={[
                            styles.goalChip,
                            {
                              backgroundColor: active ? t.primarySoft : t.bg,
                              borderColor: active ? t.primary : t.lineStrong,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              type.bodySmall,
                              {
                                color: active ? t.primaryText : t.text,
                                fontWeight: active ? '700' : '500',
                                fontSize: 14,
                              },
                            ]}
                          >
                            {opt.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </Card>

                {/* Month streak calendar (G3) */}
                <Card>
                  <View style={styles.rowBetween}>
                    <View>
                      <Eyebrow>Streak calendar</Eyebrow>
                      <Text style={[type.heading, { color: t.text, marginTop: 2 }]}>
                        {MONTH_NAMES[viewMonth]} {viewYear}
                      </Text>
                    </View>

                    <View style={styles.monthNav}>
                      <Pressable
                        onPress={() => handleStepMonth(-1)}
                        accessibilityRole="button"
                        accessibilityLabel="Previous month"
                        style={[styles.navBtn, { backgroundColor: t.fill }]}
                      >
                        <Icon name="back" color={t.text} size={16} stroke={2.4} />
                      </Pressable>
                      <Pressable
                        onPress={() => handleStepMonth(1)}
                        disabled={isCurrentMonth}
                        accessibilityRole="button"
                        accessibilityLabel="Next month"
                        accessibilityState={{ disabled: isCurrentMonth }}
                        style={[styles.navBtn, { backgroundColor: t.fill, opacity: isCurrentMonth ? 0.4 : 1 }]}
                      >
                        <Icon name="chevron" color={t.text} size={16} stroke={2.4} />
                      </Pressable>
                    </View>
                  </View>

                  <View style={styles.calRow}>
                    {WEEKDAYS.map((day) => (
                      <View key={day} style={styles.calHeaderCell}>
                        <Text style={[type.label, { color: t.text3, fontSize: 11 }]}>{day}</Text>
                      </View>
                    ))}
                  </View>

                  <View style={{ gap: 8 }}>
                    {monthRows.map((row, rIdx) => (
                      <View key={`row-${rIdx}`} style={styles.calRow}>
                        {row.map((cell) => {
                          if (!cell.iso || cell.dayNumber === null || !cell.weekday) {
                            return <View key={cell.key} style={styles.calCellSpacer} />;
                          }

                          const isDone = doneSet.has(cell.iso);
                          const isProtected = protectedSet.has(cell.iso) && !isDone;
                          const isToday = cell.iso === todayIso;
                          const isPlanned = plannedSet.has(cell.weekday);

                          let bg = t.fill;
                          let borderColor = 'transparent';
                          let borderWidth = 0;
                          let borderStyle: 'solid' | 'dashed' = 'solid';
                          let textColor = t.text2;
                          let stateDesc = 'rest day';

                          if (isDone) {
                            bg = t.primary;
                            textColor = t.onPrimary;
                            stateDesc = 'workout done';
                          } else if (isProtected) {
                            bg = t.accentSoft;
                            textColor = t.accentInk;
                            stateDesc = 'protected rest day, streak safe';
                          } else if (isToday) {
                            bg = t.primarySoft;
                            borderColor = t.primary;
                            borderWidth = 2;
                            textColor = t.primaryText;
                            stateDesc = isPlanned ? 'today, planned session' : 'today';
                          } else if (isPlanned) {
                            bg = t.surface;
                            borderColor = t.lineStrong;
                            borderWidth = 1.5;
                            borderStyle = 'dashed';
                            textColor = t.text;
                            stateDesc = 'planned day';
                          }

                          return (
                            <View
                              key={cell.key}
                              accessible
                              accessibilityLabel={`${cell.dayNumber} ${MONTH_NAMES[viewMonth]}: ${stateDesc}`}
                              style={[
                                styles.calCell,
                                {
                                  backgroundColor: bg,
                                  borderColor,
                                  borderWidth,
                                  borderStyle,
                                },
                              ]}
                            >
                              {isDone ? (
                                <Icon name="check" color={t.onPrimary} size={15} stroke={3} />
                              ) : isProtected ? (
                                <Icon name="shield" color={t.accent} size={15} stroke={2.2} />
                              ) : (
                                <Text
                                  style={[
                                    type.note,
                                    {
                                      color: textColor,
                                      fontWeight: isToday ? '700' : '500',
                                      fontVariant: ['tabular-nums'],
                                    },
                                  ]}
                                >
                                  {cell.dayNumber}
                                </Text>
                              )}
                            </View>
                          );
                        })}
                      </View>
                    ))}
                  </View>

                  <View style={[styles.legendRow, { borderTopColor: t.line }]}>
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: t.primary }]}>
                        <Icon name="check" color={t.onPrimary} size={10} stroke={3} />
                      </View>
                      <Text style={[type.note, { color: t.text2 }]}>Done</Text>
                    </View>

                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: t.accentSoft }]}>
                        <Icon name="shield" color={t.accent} size={10} stroke={2.4} />
                      </View>
                      <Text style={[type.note, { color: t.text2 }]}>Protected</Text>
                    </View>

                    <View style={styles.legendItem}>
                      <View
                        style={[
                          styles.legendDot,
                          { backgroundColor: t.primarySoft, borderWidth: 1.5, borderColor: t.primary },
                        ]}
                      />
                      <Text style={[type.note, { color: t.text2 }]}>Today</Text>
                    </View>

                    <View style={styles.legendItem}>
                      <View
                        style={[
                          styles.legendDot,
                          {
                            backgroundColor: t.surface,
                            borderWidth: 1.5,
                            borderColor: t.lineStrong,
                            borderStyle: 'dashed',
                          },
                        ]}
                      />
                      <Text style={[type.note, { color: t.text2 }]}>Planned</Text>
                    </View>
                  </View>

                  <Note tone="protect">
                    Missed days are never marked in red. Rest days and protected health days never break your streak.
                  </Note>
                </Card>
              </>
            )}

            {activeTab === 'path' && (
              <>
                <Adire style={styles.forestHero}>
                  <View style={styles.rowBetween}>
                    <View style={{ flex: 1, gap: 6 }}>
                      <Pill tone="glass" label="Current stage" />
                      <Text style={[type.title, { color: t.onForest }]}>
                        {levelName} · Step {currentStep}
                      </Text>
                      <Text style={[type.bodySmall, { color: t.mint }]}>
                        {plan.days} planned days a week · {sessionMinutes} min per session
                      </Text>
                    </View>
                    <Avatar look={avatarLook} size={64} />
                  </View>
                </Adire>

                <Card>
                  <Eyebrow>Level roadmap</Eyebrow>
                  <Text style={[type.heading, { color: t.text }]}>Three levels, steady steps</Text>
                  <Text style={[type.note, { color: t.text2 }]}>
                    Your plan moves up one set at a time after 4-week holds when your weekly reviews feel just right or too easy. Every 4th week is an easier recovery week.
                  </Text>

                  <View style={{ gap: 10, marginTop: 4 }}>
                    {LEVEL_ROADMAP.map((stage, idx) => {
                      const isCurrent = idx === currentLevelIdx;
                      const isCompleted = idx < currentLevelIdx;
                      const isLocked = idx > currentLevelIdx;

                      return (
                        <View
                          key={stage.level}
                          style={[
                            styles.stageCard,
                            {
                              backgroundColor: isCurrent ? t.primarySoft : t.surface,
                              borderColor: isCurrent ? t.primary : t.line,
                              borderWidth: isCurrent ? 2 : 1,
                              opacity: isLocked ? 0.72 : 1,
                            },
                          ]}
                        >
                          <View style={styles.rowBetween}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                              {isCurrent ? (
                                <Avatar look={avatarLook} size={42} />
                              ) : (
                                <View
                                  style={[
                                    styles.stageBadge,
                                    { backgroundColor: isCompleted ? t.primary : t.fill },
                                  ]}
                                >
                                  <Icon
                                    name={isCompleted ? 'check' : 'lock'}
                                    color={isCompleted ? t.onPrimary : t.text3}
                                    size={17}
                                  />
                                </View>
                              )}
                              <View style={{ flex: 1, gap: 2 }}>
                                <Text style={[type.subheading, { color: t.text }]}>
                                  {stage.title} ({stage.stepsRange})
                                </Text>
                                <Text style={[type.note, { color: isCurrent ? t.primaryText : t.text3, fontWeight: '600' }]}>
                                  {isCurrent
                                    ? `You are here · Step ${currentStep}`
                                    : isCompleted
                                    ? 'Completed'
                                    : stage.setsSummary}
                                </Text>
                              </View>
                            </View>
                            {isCurrent ? <Pill tone="soft" label="Active" /> : null}
                          </View>

                          <Text style={[type.note, { color: t.text2 }]}>{stage.detail}</Text>
                        </View>
                      );
                    })}
                  </View>
                </Card>
              </>
            )}

            {activeTab === 'history' && (
              <>
                {historyGroups.length === 0 ? (
                  <Card>
                    <Text style={[type.heading, { color: t.text }]}>No sessions logged yet</Text>
                    <Text style={[type.bodySmall, { color: t.text2 }]}>
                      Finish your first planned session on the Today tab and your week-by-week history will appear here.
                    </Text>
                    <Button label="Go to Today" onPress={() => navigation.navigate('Today')} />
                  </Card>
                ) : (
                  historyGroups.map((group) => (
                    <Card key={group.weekStartIso}>
                      <View style={styles.rowBetween}>
                        <Text style={[type.subheading, { color: t.text }]}>{group.weekLabel}</Text>
                        <Text style={[type.note, { color: t.text3 }]}>
                          {group.entries.filter((e) => e.kind === 'done').length} done
                        </Text>
                      </View>

                      {group.entries.map((entry, idx) => (
                        <View
                          key={`${entry.iso}-${entry.kind}`}
                          style={[
                            styles.historyRow,
                            { borderTopColor: t.line },
                            idx === 0 && { borderTopWidth: 0, paddingTop: 0 },
                          ]}
                        >
                          <View
                            style={[
                              styles.historyIconBox,
                              {
                                backgroundColor:
                                  entry.kind === 'done' ? t.primarySoft : t.accentSoft,
                              },
                            ]}
                          >
                            <Icon
                              name={entry.kind === 'done' ? 'check' : 'shield'}
                              color={entry.kind === 'done' ? t.primaryText : t.accentInk}
                              size={16}
                            />
                          </View>
                          <View style={{ flex: 1, gap: 2 }}>
                            <Text style={[type.bodySmall, { color: t.text, fontWeight: '600' }]}>
                              {entry.sessionTitle}
                            </Text>
                            <Text style={[type.note, { color: t.text2 }]}>
                              {entry.dateLabel} · {entry.subtitle}
                            </Text>
                          </View>
                        </View>
                      ))}
                    </Card>
                  ))
                )}

                <Note tone="info">
                  Your history records completed sessions and protected rest days only. Health check answers are never stored in session history.
                </Note>
              </>
            )}

            {activeTab === 'photos' && photosAllowed && (
              <PhotosPanel
                navigation={navigation}
                refreshKey={refreshKey}
                sessionsDone={totalSessions}
                bestStreak={bestSessionStreak}
                levelName={levelName}
                currentStep={currentStep}
                onDismiss={() => setActiveTab('streak')}
              />
            )}

            {activeTab === 'points' && (
              <>
                <Card>
                  <View style={styles.rowBetween}>
                    <Eyebrow>Weekly points</Eyebrow>
                    <Pill tone="soft" label="Resets Mon 00:00 WAT" />
                  </View>
                  <Text style={[type.title, { color: t.text }]}>60 base · 117 max</Text>
                  <Text style={[type.bodySmall, { color: t.text2 }]}>
                    Every level earns the exact same points so beginners at Gentle and advanced movers at Challenging compete on equal terms.
                  </Text>

                  <View style={{ gap: 10, marginTop: 4 }}>
                    <View
                      style={[
                        styles.pointsRow,
                        { backgroundColor: t.primarySoft, borderColor: t.primary, borderWidth: 1.5 },
                      ]}
                    >
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={[type.subheading, { color: t.text }]}>Full planned week</Text>
                        <Text style={[type.note, { color: t.text2 }]}>
                          Complete all your scheduled sessions for the week (same 60 pts at every level).
                        </Text>
                      </View>
                      <Text style={[type.heading, { color: t.primaryText, fontVariant: ['tabular-nums'] }]}>
                        60 pts
                      </Text>
                    </View>

                    <View style={[styles.pointsRow, { backgroundColor: t.surface, borderColor: t.line, borderWidth: 1 }]}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={[type.subheading, { color: t.text }]}>Healthy habit extras</Text>
                        <Text style={[type.note, { color: t.text2 }]}>
                          Daily check-ins, walks, weekly reviews, lessons, quizzes, and a daily sign-in each add a small bonus.
                        </Text>
                      </View>
                      <Text style={[type.subheading, { color: t.text2 }]}>up to +57</Text>
                    </View>

                    <View style={[styles.pointsRow, { backgroundColor: t.fill, borderColor: t.line, borderWidth: 1 }]}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={[type.subheading, { color: t.text }]}>Weekly cap</Text>
                        <Text style={[type.note, { color: t.text2 }]}>
                          Maximum possible points in any single Monday–Sunday week.
                        </Text>
                      </View>
                      <Text style={[type.heading, { color: t.text, fontVariant: ['tabular-nums'] }]}>
                        117 pts
                      </Text>
                    </View>
                  </View>

                  <Note tone="protect">
                    Extra focus workouts, pushing through pain, and community posts earn 0 points so nobody is pressured to overtrain.
                  </Note>
                </Card>
              </>
            )}
          </>
        ) : (
          <Card>
            <Text style={[type.heading, { color: t.text }]}>No workout plan yet</Text>
            <Text style={[type.bodySmall, { color: t.text2 }]}>
              Answer a few quick questions with Ayo to get your safe home plan and start tracking your streak.
            </Text>
            <Button label="Start setup" onPress={() => navigation.navigate('Onboarding')} />
          </Card>
        )}
      </Page>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  forestHero: { borderRadius: radius.xl, padding: 20, gap: 12 },
  statsRow: { flexDirection: 'row', gap: 10 },
  statCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingVertical: 12,
    paddingHorizontal: 12,
    gap: 2,
  },
  tabRow: { flexDirection: 'row', gap: 8 },
  tabPill: {
    flex: 1,
    minHeight: 42,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  goalRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  goalChip: {
    flex: 1,
    minWidth: 68,
    minHeight: 44,
    borderRadius: radius.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  monthNav: { flexDirection: 'row', gap: 8 },
  navBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calRow: { flexDirection: 'row', gap: 6 },
  calHeaderCell: { flex: 1, alignItems: 'center', paddingBottom: 2 },
  calCellSpacer: { flex: 1, aspectRatio: 1, maxHeight: 44 },
  calCell: {
    flex: 1,
    aspectRatio: 1,
    maxHeight: 44,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageCard: {
    borderRadius: radius.lg,
    padding: 14,
    gap: 8,
  },
  stageBadge: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  historyIconBox: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 14,
    borderRadius: radius.lg,
  },
});