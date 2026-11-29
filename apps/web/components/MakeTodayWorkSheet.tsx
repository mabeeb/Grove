import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ayo, Speech } from './Guide';
import { Button, Chip, OptionCard } from './Guided';
import { Icon, IconName, Note } from './ui';
import { radius, type, useTokens } from '../theme';
import { FormattedScheduleDay, localIsoDate, UserAnswers } from '../utils/planEngine';
import {
  availableMoveTargetDays,
  clearTodayOverride,
  feelingStrongBlockedReason,
  fetchTodaySession,
  fetchTodaySwapOptions,
  MovedSession,
  saveTodayOverride,
  SwapOption,
  TodayCheckin,
  TodayConditions,
  TodayOverride,
  TodayPlanResponse,
  TodaySwap,
  todayCheckinForApi,
} from '../utils/todaySession';
import { getData } from '../utils/storage';

type StepView = 'D1' | 'D2' | 'D3' | 'D4' | 'D5' | 'D6' | 'D7';

const FULL_DAY: Record<string, string> = {
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
  Sun: 'Sunday',
};

const WHERE_OPTIONS: Array<{ id: UserAnswers['where']; label: string; detail: string }> = [
  { id: 'small_indoor', label: 'Small indoor space', detail: 'About a mat of floor space' },
  { id: 'indoor_room', label: 'Indoor room', detail: 'Normal room space' },
  { id: 'outside', label: 'Outside', detail: 'Yard, park or open space' },
  { id: 'anywhere', label: 'Anywhere', detail: 'No space limit today' },
];

const EQUIPMENT_OPTIONS: Array<{ id: string; label: string }> = [
  { id: 'none', label: 'No equipment' },
  { id: 'sturdy_chair', label: 'Sturdy chair' },
  { id: 'wall', label: 'Wall' },
  { id: 'table_or_counter', label: 'Table or counter' },
  { id: 'doorway', label: 'Doorway' },
  { id: 'stable_step', label: 'Stable step' },
  { id: 'backpack', label: 'Backpack' },
];

interface Props {
  visible: boolean;
  onClose: () => void;
  answers: UserAnswers;
  accessToken?: string | null;
  baseSchedule: FormattedScheduleDay[];
  todayWeekday: string;
  currentSession: FormattedScheduleDay | null;
  activeOverride: TodayOverride | null;
  onApplied: (override: TodayOverride | null) => void;
}

export function MakeTodayWorkSheet({
  visible,
  onClose,
  answers,
  accessToken,
  baseSchedule,
  todayWeekday,
  currentSession,
  activeOverride,
  onApplied,
}: Props) {
  const t = useTokens();
  const [step, setStep] = useState<StepView>('D1');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [serverNotes, setServerNotes] = useState<string[]>([]);

  // D2: Short on time
  const baseMinutes = Math.max(10, Math.round(currentSession?.minutes || answers.minutes || 20));
  const maxShortMinutes = Math.max(10, baseMinutes - 1);
  const [shortMins, setShortMins] = useState<number>(Math.max(10, Math.min(maxShortMinutes, Math.round(baseMinutes / 2))));

  // D3: Swap a move
  const sessionItems = currentSession?.items || [];
  const [swapFromId, setSwapFromId] = useState<string>(sessionItems[0]?.id || '');
  const [swapOptions, setSwapOptions] = useState<SwapOption[]>([]);
  const [swapLoading, setSwapLoading] = useState(false);
  const [swapInfoMsg, setSwapInfoMsg] = useState<string | null>(null);
  const [selectedSwapToId, setSelectedSwapToId] = useState<string>('');

  // D4: Move a session
  const moveTargets = availableMoveTargetDays(baseSchedule, todayWeekday);
  const [moveTargetDay, setMoveTargetDay] = useState<string>(moveTargets[0] || '');

  // D5: Somewhere different
  const [condWhere, setCondWhere] = useState<UserAnswers['where']>(
    activeOverride?.conditions?.where || answers.where || 'indoor_room'
  );
  const [condQuiet, setCondQuiet] = useState<boolean>(
    activeOverride?.conditions?.quiet ?? Boolean(answers.quiet)
  );
  const [condEquip, setCondEquip] = useState<string[]>(
    activeOverride?.conditions?.equipment || answers.equipment || ['none']
  );

  // D6: Split in two
  const [splitPreview, setSplitPreview] = useState<TodayPlanResponse | null>(
    activeOverride?.result?.parts ? activeOverride.result : null
  );
  const [selectedPart, setSelectedPart] = useState<1 | 2>(activeOverride?.selectedPart || 1);

  // D7: Feeling strong is offered only after today's check-in says fine with good energy.
  // Until the check-in has loaded it stays hidden.
  const [todayCheckin, setTodayCheckin] = useState<TodayCheckin | null>(null);
  const [checkinLoaded, setCheckinLoaded] = useState(false);
  const [serverFeelingStrong, setServerFeelingStrong] = useState(false);
  const localFeelingStrongBlocked = checkinLoaded
    ? feelingStrongBlockedReason(answers, todayCheckin, Boolean(activeOverride?.minutes))
    : 'checking today’s check-in';
  const feelingStrongBlocked = checkinLoaded && !localFeelingStrongBlocked && !serverFeelingStrong
    ? 'the server keeps today’s session as planned'
    : localFeelingStrongBlocked;

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    setCheckinLoaded(false);
    setTodayCheckin(null);
    setServerFeelingStrong(false);
    getData('@workout_app_last_checkin')
      .catch(() => null)
      .then(async (stored) => {
        if (cancelled) return;
        const checkin = todayCheckinForApi(stored, localIsoDate());
        setTodayCheckin(checkin);
        setCheckinLoaded(true);
        if (feelingStrongBlockedReason(answers, checkin, Boolean(activeOverride?.minutes))) return;
        try {
          const res = await fetchTodaySession(
            {
              answers,
              local_date: todayIso,
              weekday: todayWeekday,
              moved_sessions: activeOverride?.movedSession ? [activeOverride.movedSession] : undefined,
              conditions: activeOverride?.conditions,
              swaps: activeOverride?.swaps,
              feeling_strong: true,
              checkin,
            },
            accessToken
          );
          if (!cancelled) setServerFeelingStrong(res.status === 'plan' && (res as TodayPlanResponse).feeling_strong_applied === true);
        } catch {
          if (!cancelled) setServerFeelingStrong(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [visible]);

  // Reset state whenever the sheet opens
  useEffect(() => {
    if (!visible) return;
    setStep('D1');
    setBusy(false);
    setErrorMsg(null);
    setServerNotes(activeOverride?.result?.notes || []);
    const bMins = Math.max(10, Math.round(currentSession?.minutes || answers.minutes || 20));
    const maxShort = Math.max(10, bMins - 1);
    setShortMins(activeOverride?.minutes ? Math.min(maxShort, activeOverride.minutes) : Math.max(10, Math.min(maxShort, 10)));
    setSwapFromId(currentSession?.items?.[0]?.id || '');
    setSelectedSwapToId('');
    setSwapOptions([]);
    setSwapInfoMsg(null);
    const targets = availableMoveTargetDays(baseSchedule, todayWeekday);
    setMoveTargetDay(activeOverride?.movedSession?.to || targets[0] || '');
    setCondWhere(activeOverride?.conditions?.where || answers.where || 'indoor_room');
    setCondQuiet(activeOverride?.conditions?.quiet ?? Boolean(answers.quiet));
    setCondEquip(activeOverride?.conditions?.equipment || answers.equipment || ['none']);
    setSplitPreview(activeOverride?.result?.parts ? activeOverride.result : null);
    setSelectedPart(activeOverride?.selectedPart || 1);
  }, [visible]);

  // Load swap options whenever D3 is active and swapFromId changes
  useEffect(() => {
    if (!visible || step !== 'D3' || !swapFromId) return;
    let active = true;
    setSwapLoading(true);
    setSwapInfoMsg(null);
    setSwapOptions([]);
    setSelectedSwapToId('');

    fetchTodaySwapOptions(
      {
        answers,
        exercise_id: swapFromId,
        local_date: localIsoDate(),
        weekday: todayWeekday,
        moved_sessions: activeOverride?.movedSession ? [activeOverride.movedSession] : undefined,
        conditions: activeOverride?.conditions,
      },
      accessToken
    )
      .then((res) => {
        if (!active) return;
        if (res.status === 'ok' && Array.isArray(res.options) && res.options.length > 0) {
          setSwapOptions(res.options);
          setSelectedSwapToId(res.options[0].id);
        } else {
          setSwapInfoMsg((('message' in res && typeof res.message === 'string' && res.message) || 'No other safe move trains the same muscles at your level yet.'));
        }
      })
      .catch(() => {
        if (active) setSwapInfoMsg('Could not load swap options right now. Check your connection and try again.');
      })
      .finally(() => {
        if (active) setSwapLoading(false);
      });

    return () => {
      active = false;
    };
  }, [visible, step, swapFromId]);

  // Preload split preview when entering D6
  useEffect(() => {
    if (!visible || step !== 'D6' || splitPreview) return;
    let active = true;
    setBusy(true);
    setErrorMsg(null);

    fetchTodaySession(
      {
        answers,
        local_date: localIsoDate(),
        weekday: todayWeekday,
        moved_sessions: activeOverride?.movedSession ? [activeOverride.movedSession] : undefined,
        conditions: activeOverride?.conditions,
        swaps: activeOverride?.swaps,
        split: true,
      },
      accessToken
    )
      .then((res) => {
        if (!active) return;
        if (res.status === 'plan') {
          setSplitPreview(res as TodayPlanResponse);
        } else {
          setErrorMsg((('message' in res && typeof res.message === 'string' && res.message) || 'Could not split today’s session.'));
        }
      })
      .catch(() => {
        if (active) setErrorMsg('Could not reach the server to split today’s session.');
      })
      .finally(() => {
        if (active) setBusy(false);
      });

    return () => {
      active = false;
    };
  }, [visible, step]);

  if (!visible) return null;

  const todayIso = localIsoDate();

  const applyAndSave = async (
    nextParams: {
      movedSession?: MovedSession;
      minutes?: number;
      conditions?: TodayConditions;
      swaps?: TodaySwap[];
      feelingStrong?: boolean;
      split?: boolean;
      selectedPart?: 1 | 2;
    },
    apiResult: TodayPlanResponse
  ) => {
    const override: TodayOverride = {
      date: todayIso,
      ...nextParams,
      result: apiResult,
    };
    await saveTodayOverride(override);
    onApplied(override);
    onClose();
  };

  const handleResetToday = async () => {
    setBusy(true);
    try {
      await clearTodayOverride();
      onApplied(null);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const handleApplyShortTime = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetchTodaySession(
        {
          answers,
          local_date: todayIso,
          weekday: todayWeekday,
          minutes: shortMins,
          moved_sessions: activeOverride?.movedSession ? [activeOverride.movedSession] : undefined,
          conditions: activeOverride?.conditions,
          swaps: activeOverride?.swaps,
        },
        accessToken
      );
      if (res.status !== 'plan') {
        setErrorMsg((('message' in res && typeof res.message === 'string' && res.message) || 'Could not shorten today’s session.'));
        return;
      }
      await applyAndSave(
        {
          movedSession: activeOverride?.movedSession,
          conditions: activeOverride?.conditions,
          swaps: activeOverride?.swaps,
          minutes: shortMins,
        },
        res as TodayPlanResponse
      );
    } catch {
      setErrorMsg('Could not update today’s session. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleApplySwap = async () => {
    if (!swapFromId || !selectedSwapToId) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const priorSwaps = (activeOverride?.swaps || []).filter((s) => s.from !== swapFromId);
      const nextSwaps: TodaySwap[] = [...priorSwaps, { from: swapFromId, to: selectedSwapToId }];
      const res = await fetchTodaySession(
        {
          answers,
          local_date: todayIso,
          weekday: todayWeekday,
          moved_sessions: activeOverride?.movedSession ? [activeOverride.movedSession] : undefined,
          conditions: activeOverride?.conditions,
          minutes: activeOverride?.minutes,
          swaps: nextSwaps,
        },
        accessToken
      );
      if (res.status !== 'plan') {
        setErrorMsg((('message' in res && typeof res.message === 'string' && res.message) || 'Could not swap that move today.'));
        return;
      }
      await applyAndSave(
        {
          movedSession: activeOverride?.movedSession,
          conditions: activeOverride?.conditions,
          minutes: activeOverride?.minutes,
          swaps: nextSwaps,
        },
        res as TodayPlanResponse
      );
    } catch {
      setErrorMsg('Could not swap that move right now. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleApplyMoveSession = async () => {
    if (!moveTargetDay) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const moved: MovedSession = { from: todayWeekday, to: moveTargetDay };
      const res = await fetchTodaySession(
        {
          answers,
          local_date: todayIso,
          weekday: moveTargetDay,
          moved_sessions: [moved],
        },
        accessToken
      );
      if (res.status !== 'plan') {
        setErrorMsg((('message' in res && typeof res.message === 'string' && res.message) || 'Could not move today’s session.'));
        return;
      }
      await applyAndSave({ movedSession: moved }, res as TodayPlanResponse);
    } catch {
      setErrorMsg('Could not move today’s session right now. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const toggleEquip = (id: string) => {
    if (id === 'none') {
      setCondEquip(['none']);
      return;
    }
    setCondEquip((prev) => {
      const withoutNone = prev.filter((x) => x !== 'none');
      const next = withoutNone.includes(id)
        ? withoutNone.filter((x) => x !== id)
        : [...withoutNone, id];
      return next.length > 0 ? next : ['none'];
    });
  };

  const handleApplyConditions = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const conditions: TodayConditions = {
        where: condWhere,
        quiet: condQuiet,
        equipment: condEquip,
      };
      const res = await fetchTodaySession(
        {
          answers,
          local_date: todayIso,
          weekday: todayWeekday,
          moved_sessions: activeOverride?.movedSession ? [activeOverride.movedSession] : undefined,
          conditions,
        },
        accessToken
      );
      if (res.status !== 'plan') {
        setErrorMsg((('message' in res && typeof res.message === 'string' && res.message) || 'Could not rebuild today’s session for those conditions.'));
        return;
      }
      await applyAndSave(
        {
          movedSession: activeOverride?.movedSession,
          conditions,
        },
        res as TodayPlanResponse
      );
    } catch {
      setErrorMsg('Could not rebuild today’s session right now. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleApplySplit = async () => {
    if (!splitPreview) return;
    await applyAndSave(
      {
        movedSession: activeOverride?.movedSession,
        conditions: activeOverride?.conditions,
        swaps: activeOverride?.swaps,
        split: true,
        selectedPart,
      },
      splitPreview
    );
  };

  const handleApplyFeelingStrong = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      // Send only today's real check-in. Without one, don't ask the server at all.
      const lastCheckin = await getData('@workout_app_last_checkin').catch(() => null);
      const checkinForStrong = todayCheckinForApi(lastCheckin, todayIso);
      if (feelingStrongBlockedReason(answers, checkinForStrong, Boolean(activeOverride?.minutes))) {
        setErrorMsg('Today’s session stays as planned for your safety.');
        return;
      }

      const res = await fetchTodaySession(
        {
          answers,
          local_date: todayIso,
          weekday: todayWeekday,
          moved_sessions: activeOverride?.movedSession ? [activeOverride.movedSession] : undefined,
          conditions: activeOverride?.conditions,
          swaps: activeOverride?.swaps,
          feeling_strong: true,
          checkin: checkinForStrong,
        },
        accessToken
      );
      if (res.status !== 'plan') {
        setErrorMsg((('message' in res && typeof res.message === 'string' && res.message) || 'Could not update today’s session.'));
        return;
      }
      const planRes = res as TodayPlanResponse;
      if (!planRes.feeling_strong_applied) {
        setServerNotes(planRes.notes || []);
        setErrorMsg(
          planRes.notes?.find((n) => n.toLowerCase().includes('feeling strong')) ||
            'Today’s session stays as planned for your safety.'
        );
        return;
      }
      await applyAndSave(
        {
          movedSession: activeOverride?.movedSession,
          conditions: activeOverride?.conditions,
          swaps: activeOverride?.swaps,
          feelingStrong: true,
        },
        planRes
      );
    } catch {
      setErrorMsg('Could not apply +1 set right now. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const allOptionsD1: Array<{ target: StepView; title: string; sub: string; icon: IconName }> = [
    { target: 'D2', title: 'Short on time', sub: 'Fit today into the time you have', icon: 'clock' },
    { target: 'D3', title: 'Swap a move', sub: 'Pick an easier or different move for today', icon: 'swap' },
    { target: 'D4', title: 'Move a session', sub: 'Shift today to another day this week', icon: 'calendar' },
    { target: 'D5', title: 'Somewhere different', sub: 'Adjust for small space, quiet room, or no kit', icon: 'home' },
    { target: 'D6', title: 'Split it in two', sub: 'Do half now and half before midnight', icon: 'redo' },
    { target: 'D7', title: 'Feeling strong', sub: 'Add +1 set on main moves within your level', icon: 'star' },
  ];
  // "Feeling strong" is hidden whenever today's check-in or a safety rule says no.
  const optionsD1 = allOptionsD1.filter((opt) => opt.target !== 'D7' || !feelingStrongBlocked);

  const shortPresets = [10, 15, 20, 25, 30].filter((m) => m <= maxShortMinutes);

  return (
    <View style={[styles.overlay, { backgroundColor: 'rgba(14, 59, 44, 0.48)' }]}>
      <View style={[styles.sheet, { backgroundColor: t.surface }]} accessibilityViewIsModal>
        <View style={[styles.handle, { backgroundColor: t.line }]} />

        <View style={styles.topRow}>
          {step !== 'D1' ? (
            <Pressable
              onPress={() => {
                setErrorMsg(null);
                setStep('D1');
              }}
              accessibilityRole="button"
              accessibilityLabel="Back to Make today work options"
              style={[styles.iconBtn, { backgroundColor: t.fill }]}
            >
              <Icon name="back" color={t.text} size={18} stroke={2.4} />
            </Pressable>
          ) : (
            <View style={{ width: 40 }} />
          )}

          <Text style={[type.subheading, { color: t.text, flex: 1, textAlign: 'center' }]}>
            Make today work
          </Text>

          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close"
            style={[styles.iconBtn, { backgroundColor: t.fill }]}
          >
            <Icon name="close" color={t.text} size={18} stroke={2.4} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          {errorMsg ? <Note tone="warn">{errorMsg}</Note> : null}

          {step === 'D1' && (
            <>
              <View style={styles.guideRow}>
                <Ayo mood="talk" size={64} />
                <Speech text="Life happens. How can we make today's session fit you?" />
              </View>

              {activeOverride ? (
                <Note tone="ok" title="Adjusted for today:">
                  {activeOverride.result.notes?.[0] || 'One-day change active. Your weekly plan stays the same.'}
                </Note>
              ) : null}

              <View style={{ gap: 10 }}>
                {optionsD1.map((opt) => (
                  <Pressable
                    key={opt.target}
                    onPress={() => {
                      setErrorMsg(null);
                      setStep(opt.target);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`${opt.title}. ${opt.sub}`}
                    style={({ pressed }) => [
                      styles.menuRow,
                      {
                        backgroundColor: t.surface,
                        borderColor: pressed ? t.primary : t.line,
                      },
                    ]}
                  >
                    <View style={[styles.menuIcon, { backgroundColor: t.primarySoft }]}>
                      <Icon name={opt.icon} color={t.primary} size={20} />
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[type.bodySmall, { color: t.text, fontWeight: '700' }]}>{opt.title}</Text>
                      <Text style={[type.note, { color: t.text3 }]}>{opt.sub}</Text>
                    </View>
                    <Icon name="chevron" color={t.text3} size={18} />
                  </Pressable>
                ))}
              </View>

              {activeOverride ? (
                <View style={{ marginTop: 4 }}>
                  <Button ghost label="Reset today to usual plan" onPress={handleResetToday} disabled={busy} />
                </View>
              ) : null}
            </>
          )}

          {step === 'D2' && (
            <>
              <Text style={[type.title, { color: t.text, fontSize: 24, lineHeight: 28 }]}>Short on time</Text>
              {baseMinutes <= 10 ? (
                <Note tone="info">
                  Today's session is already at the 10-minute minimum. Your weekly plan stays safe.
                </Note>
              ) : (
                <>
                  <View style={[styles.minsBox, { backgroundColor: t.fill }]}>
                    <Pressable
                      onPress={() => setShortMins((m) => Math.max(10, m - 1))}
                      accessibilityRole="button"
                      accessibilityLabel="One minute less"
                      style={[styles.stepBtn, { backgroundColor: t.surface, borderColor: t.lineStrong }]}
                    >
                      <Text style={[type.heading, { color: t.text }]}>−</Text>
                    </Pressable>
                    <View style={{ alignItems: 'center', minWidth: 120 }}>
                      <Text style={[type.display, { color: t.primaryText, fontSize: 44, lineHeight: 48 }]}>
                        {shortMins}
                      </Text>
                      <Text style={[type.note, { color: t.text3 }]}>
                        minutes, down from {baseMinutes}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => setShortMins((m) => Math.min(maxShortMinutes, m + 1))}
                      accessibilityRole="button"
                      accessibilityLabel="One minute more"
                      style={[styles.stepBtn, { backgroundColor: t.surface, borderColor: t.lineStrong }]}
                    >
                      <Text style={[type.heading, { color: t.text }]}>+</Text>
                    </Pressable>
                  </View>

                  {shortPresets.length > 1 ? (
                    <View style={styles.chipRow}>
                      {shortPresets.map((m) => (
                        <Chip key={m} label={`${m} min`} selected={shortMins === m} onPress={() => setShortMins(m)} />
                      ))}
                    </View>
                  ) : null}

                  <View style={[styles.infoBox, { borderColor: t.line }]}>
                    <Text style={[type.label, { color: t.text3 }]}>What fits</Text>
                    <Text style={[type.note, { color: t.text2 }]}>
                      {'• Warm-up and cool-down: the short version\n'
                        + '• Sets go first, then moves from the end\n'
                        + '• Balance work stays\n'
                        + '• Never below your level’s minimum sets'}
                    </Text>
                  </View>

                  <Button
                    label={busy ? 'Updating today…' : `Use the ${shortMins}-minute version`}
                    onPress={handleApplyShortTime}
                    disabled={busy}
                  />
                </>
              )}
            </>
          )}

          {step === 'D3' && (
            <>
              <Text style={[type.title, { color: t.text, fontSize: 24, lineHeight: 28 }]}>Swap a move</Text>
              <Text style={[type.label, { color: t.text3 }]}>1. Which move do you want to swap?</Text>
              <View style={styles.chipRow}>
                {sessionItems.map((it) => (
                  <Chip
                    key={it.id}
                    label={it.name}
                    selected={swapFromId === it.id}
                    onPress={() => setSwapFromId(it.id)}
                  />
                ))}
              </View>

              <Text style={[type.label, { color: t.text3, marginTop: 4 }]}>2. Safe alternatives for today</Text>
              {swapLoading ? (
                <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                  <ActivityIndicator size="small" color={t.primary} />
                </View>
              ) : swapOptions.length > 0 ? (
                <View style={{ gap: 8 }}>
                  {swapOptions.map((opt) => (
                    <OptionCard
                      key={opt.id}
                      title={opt.name}
                      detail={`${opt.dose_text} · ${opt.compared}`}
                      selected={selectedSwapToId === opt.id}
                      onPress={() => setSelectedSwapToId(opt.id)}
                    />
                  ))}
                  <View style={{ marginTop: 6 }}>
                    <Button
                      label={
                        busy
                          ? 'Swapping…'
                          : `Use ${swapOptions.find((o) => o.id === selectedSwapToId)?.name || 'selected move'} today`
                      }
                      onPress={handleApplySwap}
                      disabled={busy || !selectedSwapToId}
                    />
                  </View>
                </View>
              ) : (
                <Note tone="info">{swapInfoMsg || 'No safe swap available for this move today.'}</Note>
              )}
            </>
          )}

          {step === 'D4' && (
            <>
              <Text style={[type.title, { color: t.text, fontSize: 24, lineHeight: 28 }]}>Move a session</Text>
              <Text style={[type.bodySmall, { color: t.text2 }]}>
                Shift {FULL_DAY[todayWeekday] || todayWeekday}'s session to a rest day later this week. Your streak follows your updated schedule.
              </Text>

              {moveTargets.length === 0 ? (
                <Note tone="info">
                  There are no free rest days left this week to move today's session to.
                </Note>
              ) : (
                <>
                  <View style={{ gap: 8 }}>
                    {moveTargets.map((wd) => (
                      <OptionCard
                        key={wd}
                        title={FULL_DAY[wd] || wd}
                        detail="Rest day this week"
                        selected={moveTargetDay === wd}
                        onPress={() => setMoveTargetDay(wd)}
                      />
                    ))}
                  </View>

                  <Button
                    label={busy ? 'Moving session…' : `Move to ${FULL_DAY[moveTargetDay] || moveTargetDay}`}
                    onPress={handleApplyMoveSession}
                    disabled={busy || !moveTargetDay}
                  />
                </>
              )}
            </>
          )}

          {step === 'D5' && (
            <>
              <Text style={[type.title, { color: t.text, fontSize: 24, lineHeight: 28 }]}>Somewhere different</Text>
              <Text style={[type.bodySmall, { color: t.text2 }]}>
                Rebuild today's session for where you are right now. Your usual answers stay as they are.
              </Text>

              <Text style={[type.label, { color: t.text3 }]}>Today's space</Text>
              <View style={{ gap: 8 }}>
                {WHERE_OPTIONS.map((w) => (
                  <OptionCard
                    key={w.id}
                    title={w.label}
                    detail={w.detail}
                    selected={condWhere === w.id}
                    onPress={() => setCondWhere(w.id)}
                  />
                ))}
              </View>

              <Text style={[type.label, { color: t.text3, marginTop: 4 }]}>Noise</Text>
              <OptionCard
                title="Quiet room today"
                detail="No jumping or floor impact"
                selected={condQuiet}
                onPress={() => setCondQuiet((q) => !q)}
              />

              <Text style={[type.label, { color: t.text3, marginTop: 4 }]}>Equipment with you today</Text>
              <View style={styles.chipRow}>
                {EQUIPMENT_OPTIONS.map((eq) => (
                  <Chip
                    key={eq.id}
                    label={eq.label}
                    selected={condEquip.includes(eq.id)}
                    onPress={() => toggleEquip(eq.id)}
                  />
                ))}
              </View>

              <Button
                label={busy ? 'Rebuilding today…' : 'Use adjusted session today'}
                onPress={handleApplyConditions}
                disabled={busy}
              />
            </>
          )}

          {step === 'D6' && (
            <>
              <Text style={[type.title, { color: t.text, fontSize: 24, lineHeight: 28 }]}>Split it in two</Text>
              <Text style={[type.bodySmall, { color: t.text2 }]}>
                Do Part 1 now and Part 2 later today before midnight. Each part includes its own warm-up and cool-down.
              </Text>

              {busy && !splitPreview ? (
                <View style={{ paddingVertical: 24, alignItems: 'center' }}>
                  <ActivityIndicator size="small" color={t.primary} />
                </View>
              ) : splitPreview?.parts && splitPreview.parts.length >= 2 ? (
                <>
                  <View style={styles.chipRow}>
                    <Chip
                      label={`Part 1 · ${Math.round(splitPreview.parts[0].minutes)} min`}
                      selected={selectedPart === 1}
                      onPress={() => setSelectedPart(1)}
                    />
                    <Chip
                      label={`Part 2 · ${Math.round(splitPreview.parts[1].minutes)} min`}
                      selected={selectedPart === 2}
                      onPress={() => setSelectedPart(2)}
                    />
                  </View>

                  <View style={[styles.infoBox, { borderColor: t.line }]}>
                    <Text style={[type.label, { color: t.primaryText }]}>
                      {splitPreview.parts[selectedPart - 1].name} moves
                    </Text>
                    {splitPreview.parts[selectedPart - 1].items.map((it, idx) => (
                      <Text key={`${it.id}-${idx}`} style={[type.bodySmall, { color: t.text }]}>
                        • {it.name} <Text style={{ color: t.text3 }}>({it.dose_text})</Text>
                      </Text>
                    ))}
                  </View>

                  <Button label={`Start with Part ${selectedPart}`} onPress={handleApplySplit} />
                </>
              ) : (
                <Note tone="info">This session is already short enough to finish in one go.</Note>
              )}
            </>
          )}

          {step === 'D7' && (
            <>
              <Text style={[type.title, { color: t.text, fontSize: 24, lineHeight: 28 }]}>Feeling strong today</Text>
              <Text style={[type.bodySmall, { color: t.text2 }]}>
                Adds <Text style={{ fontWeight: '700' }}>+1 extra set</Text> to main strength moves within your current level's safe limit and time budget. Your weekly plan and level stay unchanged.
              </Text>

              {serverNotes.length > 0 ? (
                <View style={{ gap: 6 }}>
                  {serverNotes.map((n, i) => (
                    <Note key={i} tone="info">{n}</Note>
                  ))}
                </View>
              ) : null}

              <Button
                label={busy ? 'Checking safety…' : 'Apply +1 set for today'}
                onPress={handleApplyFeelingStrong}
                disabled={busy}
              />
            </>
          )}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'flex-end',
    alignItems: 'center',
    zIndex: 50,
  },
  sheet: {
    width: '100%',
    maxWidth: 600,
    maxHeight: '90%',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingTop: 12,
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 12,
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    borderRadius: 3,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    gap: 14,
    paddingBottom: 16,
  },
  guideRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: radius.lg,
    borderWidth: 1.5,
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  minsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: radius.lg,
  },
  stepBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  infoBox: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: 14,
    gap: 8,
  },
});
