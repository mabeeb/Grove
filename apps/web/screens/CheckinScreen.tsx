import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getData, saveData, STORAGE_KEYS } from '../utils/storage';
import { queueCheckIn, useOfflineQueue } from '../utils/offlineQueue';
import {
  CheckIn,
  DailyAdjustmentResult,
  FormattedScheduleDay,
  UserAnswers,
  UserProfile,
  buildVerifiedUserProfile,
  localIsoDate,
  localWeekdayName,
  selectTodaySession,
  toEvaluatorPlanItems,
} from '../utils/planEngine';
import { Exercise, buildApprovedLibraryMap, loadExerciseLibrary, validateSessionLibrary } from '../data/exercisesData';
import { useUser } from '../utils/UserContext';
import { recordProtectedDay } from '../utils/streaks';
import { awardCheckin } from '../utils/points';
import { applyOverrideToSchedule, getTodayOverride } from '../utils/todaySession';
import { rescheduleReminders } from '../utils/reminders';
import { pausedExercises } from '../utils/appConfig';
import { dayWithoutPaused } from '../utils/pausedMoves';
import { Ayo, Speech } from '../components/Guide';
import { Button, Chip, OptionCard } from '../components/Guided';
import { Note, Page } from '../components/ui';
import { radius, type, useTokens } from '../theme';

import {
  BodyChoice,
  EnergyChoice,
  SoreSeverity,
  EvaluatedCheckinWorkout,
  normalizeCheckInInput,
  applyEvaluationToSession,
  buildAdjustmentModalSummary,
  evaluateCheckIn,
} from '../utils/checkinHelpers';
import { Exercise as LibraryExercise } from '../utils/libraryTools';
import { EMERGENCY_LINE, FEELING_FINE, ILL_ANSWER, ILL_REST_MESSAGE } from '../utils/illnessWording';

function toEvaluatorLibraryMap(
  exercises: Exercise[],
  libraryMap: Record<string, Exercise>
): Record<string, LibraryExercise> {
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const out: Record<string, LibraryExercise> = {};
  for (const [id, ex] of Object.entries(libraryMap)) {
    const raw = (byId.get(id) || ex) as unknown as LibraryExercise;
    const cat: LibraryExercise['category'] =
      ex.category === 'strength' || ex.category === 'cardio' || ex.category === 'balance' || ex.category === 'mobility'
        ? ex.category
        : 'strength';
    const diff: LibraryExercise['difficulty'] =
      ex.difficulty === 'beginner' || ex.difficulty === 'intermediate' || ex.difficulty === 'advanced'
        ? ex.difficulty
        : 'beginner';
    const fmt: LibraryExercise['format'] =
      ex.format === 'reps' || ex.format === 'per_side_reps' || ex.format === 'timed' || ex.format === 'per_side_timed' || ex.format === 'intervals'
        ? ex.format
        : 'reps';
    const rev: LibraryExercise['review'] =
      ex.review === 'draft' || ex.review === 'reviewed' || ex.review === 'approved'
        ? ex.review
        : 'approved';
    const sec: Record<string, 'light' | 'medium' | 'heavy'> = {};
    for (const [k, v] of Object.entries(ex.secondary || {})) {
      sec[k] = v === 'light' || v === 'medium' || v === 'heavy' ? v : 'light';
    }
    out[id] = {
      ...raw,
      id: ex.id,
      name: ex.name,
      category: cat,
      group: ex.group,
      difficulty: diff,
      primary: ex.primary || [],
      secondary: sec,
      position: ex.position || 'standing',
      floor_work: Boolean(ex.floor_work),
      equipment: ex.equipment || [],
      format: fmt,
      seated_ok: Boolean(ex.seated_ok),
      seated_version: ex.seated_version ?? null,
      cautions: ex.cautions || [],
      review: rev,
    };
  }
  return out;
}

const BODY_AREAS = [
  { id: 'shoulders', label: 'Shoulders' },
  { id: 'lower_back', label: 'Lower back' },
  { id: 'upper_back', label: 'Upper back' },
  { id: 'wrists', label: 'Wrists' },
  { id: 'knees', label: 'Knees' },
  { id: 'hips', label: 'Hips' },
  { id: 'glutes', label: 'Glutes' },
  { id: 'thighs', label: 'Thighs' },
  { id: 'core', label: 'Core' },
  { id: 'chest', label: 'Chest' },
  { id: 'arms_elbows', label: 'Arms & elbows' },
  { id: 'calves_shins', label: 'Calves & shins' },
  { id: 'ankles_feet', label: 'Ankles & feet' },
  { id: 'neck', label: 'Neck' },
];

const ENERGY_WORDS: Record<number, string> = { 1: 'Empty', 2: 'Low', 3: 'Okay', 4: 'Good', 5: 'Great' };

// Why the check-in turned today into a rest day. Each one protects the streak.
type RestReason = { kind: 'unwell' } | { kind: 'rest' } | { kind: 'stop'; medical: boolean };

const SEVERITIES: Array<{ id: SoreSeverity; label: string }> = [
  { id: 'mild', label: 'Mild' },
  { id: 'moderate', label: 'Moderate' },
  { id: 'strong', label: 'Strong' },
];

export default function CheckinScreen({ navigation }: any) {
  const t = useTokens();
  const { plan, answers } = useUser();
  const { pendingCounts } = useOfflineQueue();

  const [energy, setEnergy] = useState<EnergyChoice>(4);
  const [sleep, setSleep] = useState<'poor' | 'ok' | 'good'>('good');
  const [bodyStatus, setBodyStatus] = useState<BodyChoice>('fine');
  const [selectedAreas, setSelectedAreas] = useState<string[]>([]);
  const [severity, setSeverity] = useState<SoreSeverity>('mild');
  const [goLighterSelected, setGoLighterSelected] = useState<boolean>(false);
  const [evaluating, setEvaluating] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [restReason, setRestReason] = useState<RestReason | null>(null);
  const [typing, setTyping] = useState(false);

  const [pendingEval, setPendingEval] = useState<{
    checkin: CheckIn;
    planId: string;
    sessionItems: Array<{ id: string; dose: string }>;
    libraryMap: Record<string, Exercise>;
    queueOptions: { require_approved: boolean; level?: 'g' | 'm' | 'c'; profile?: any };
    result: DailyAdjustmentResult;
    prepared: ReturnType<typeof applyEvaluationToSession>;
  } | null>(null);
  const [showAdjustmentModal, setShowAdjustmentModal] = useState(false);

  const toggleArea = (id: string) => {
    setSelectedAreas((prev) => (prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]));
  };

  const saveRestCheckin = async (reason: RestReason) => {
    await saveData('@workout_app_last_checkin', {
      date: localIsoDate(),
      energy,
      sleep,
      body: bodyStatus,
      pain_areas: bodyStatus === 'pain' ? selectedAreas : [],
      sore_areas: bodyStatus === 'sore' ? selectedAreas : [],
      evaluated_for_today: true,
      rest_day: true,
      safety_stop: reason.kind === 'stop',
    });
    await awardCheckin(localIsoDate()).catch(() => null);
    await rescheduleReminders().catch(() => {});
  };

  const handleSelectEnergy = (lvl: EnergyChoice) => {
    setEnergy(lvl);
    if (lvl > 2) {
      setGoLighterSelected(false);
    }
  };

  const handleSelectBody = (next: BodyChoice) => {
    setBodyStatus(next);
    setStatusMessage(null);
    if (next === 'fine' || next === 'unwell') {
      setSelectedAreas([]);
    }
  };

  const persistAndNavigate = async (
    checkin: CheckIn,
    planId: string,
    sessionItems: Array<{ id: string; dose: string }>,
    libraryMap: Record<string, Exercise>,
    workoutPayload: EvaluatedCheckinWorkout,
    queueOptions?: {
      require_approved?: boolean;
      level?: 'g' | 'm' | 'c';
      profile?: any;
    }
  ) => {
    await queueCheckIn(
      checkin,
      planId,
      sessionItems,
      libraryMap,
      { require_approved: true, ...queueOptions },
      workoutPayload
    );
    await saveData('@workout_app_checkin_session', workoutPayload);
    await saveData('@workout_app_last_checkin', {
      date: workoutPayload.date,
      energy: checkin.energy ?? energy,
      sleep,
      body: bodyStatus,
      pain_areas: bodyStatus === 'pain' ? selectedAreas : [],
      sore_areas: bodyStatus === 'sore' ? selectedAreas : [],
      went_lighter: workoutPayload.goLighter,
      evaluated_for_today: true,
    });
    await awardCheckin(workoutPayload.date || localIsoDate()).catch(() => null);
    await rescheduleReminders().catch(() => {});
    navigation.replace('Workout', { checkinWorkout: workoutPayload });
  };

  const handleStartWorkout = async () => {
    setStatusMessage(null);

    if (bodyStatus === 'unwell') {
      await recordProtectedDay().catch(() => {});
      await saveRestCheckin({ kind: 'unwell' });
      setRestReason({ kind: 'unwell' });
      return;
    }

    const norm = normalizeCheckInInput({
      energy,
      bodyChoice: bodyStatus,
      areas: selectedAreas,
      severity,
      goLighterSelected,
    });
    if (!norm.ok) {
      setStatusMessage(norm.error);
      return;
    }

    const todayIso = localIsoDate();
    const todayWd = localWeekdayName();
    const todayOverride = await getTodayOverride(todayIso);
    const baseSchedule: FormattedScheduleDay[] = Array.isArray(plan?.schedule)
      ? plan!.schedule
      : Array.isArray(plan?.raw?.formatted_schedule)
        ? plan!.raw.formatted_schedule
        : [];
    const applied = applyOverrideToSchedule(baseSchedule, todayOverride, todayWd);

    if (applied.movedAwayTo) {
      setStatusMessage(`Today (${todayWd}) was moved to ${applied.movedAwayTo}.`);
      return;
    }

    let effectiveSession: FormattedScheduleDay;
    let effectiveWeekday: string;
    if (applied.todaySession && applied.todaySession.items.length > 0) {
      effectiveSession = applied.todaySession;
      effectiveWeekday = applied.todaySession.weekday;
    } else {
      const todaySel = selectTodaySession(plan);
      if (todaySel.status === 'rest_day') {
        setStatusMessage(`Today (${todaySel.weekday}) is a scheduled rest day.`);
        return;
      }
      if (todaySel.status === 'no_session') {
        setStatusMessage(todaySel.reason);
        return;
      }
      effectiveSession = todaySel.session;
      effectiveWeekday = todaySel.weekday;
    }

    setEvaluating(true);
    try {
      const [exercises, paused] = await Promise.all([loadExerciseLibrary(), pausedExercises().catch(() => [] as string[])]);
      const safe = dayWithoutPaused(
        effectiveSession, paused, buildApprovedLibraryMap(exercises) as any,
        answers || (await getData<UserAnswers>(STORAGE_KEYS.USER_ANSWERS)), (plan?.level as 'g' | 'm' | 'c') || 'g',
      );
      effectiveSession = safe.day;
      if (effectiveSession.items.length === 0) {
        setStatusMessage("Our team is checking today's moves, so there's no session right now. Open Grove online to get an updated plan.");
        return;
      }
      const libCheck = validateSessionLibrary(toEvaluatorPlanItems(effectiveSession), exercises);
      if (!libCheck.ok) {
        setStatusMessage(libCheck.error);
        return;
      }

      const sessionItems = toEvaluatorPlanItems(effectiveSession);
      const approvedLibrary = buildApprovedLibraryMap(exercises);
      const evaluatorLibrary = toEvaluatorLibraryMap(exercises, approvedLibrary);
      const effectiveAnswers =
        answers || (await getData<UserAnswers>(STORAGE_KEYS.USER_ANSWERS));

      const { result: evalResult } = await evaluateCheckIn({
        checkin: norm.checkin,
        planItems: sessionItems,
        library: evaluatorLibrary,
      });

      if (evalResult.status === 'rest_recommended') {
        await recordProtectedDay().catch(() => {});
        await saveRestCheckin({ kind: 'rest' });
        setRestReason({ kind: 'rest' });
        return;
      }
      if (evalResult.status === 'safety_stop') {
        await recordProtectedDay().catch(() => {});
        await saveRestCheckin({ kind: 'stop', medical: Boolean(evalResult.seek_medical_help) });
        setRestReason({ kind: 'stop', medical: Boolean(evalResult.seek_medical_help) });
        return;
      }
      if (
        evalResult.status === 'invalid_input' ||
        evalResult.status === 'invalid_plan' ||
        evalResult.status === 'content_not_approved' ||
        evalResult.status === 'invalid_exercise_tags'
      ) {
        setStatusMessage(evalResult.message || evalResult.error || 'Unable to safely start workout.');
        return;
      }

      const verifiedProf = effectiveAnswers ? buildVerifiedUserProfile(effectiveAnswers) : null;
      const derivedLevel = verifiedProf && verifiedProf.ok ? verifiedProf.derivedLevel : plan?.level;
      const baseProfile = verifiedProf && verifiedProf.ok ? verifiedProf.profile : plan?.profile;
      let derivedProfile: UserProfile | undefined = baseProfile ? { ...baseProfile } : undefined;

      if (derivedProfile && todayOverride?.conditions) {
        const cond = todayOverride.conditions;
        if (cond.where === 'small_indoor') {
          derivedProfile.small_space = true;
          derivedProfile.no_outdoor = true;
        } else if (cond.where === 'indoor_room') {
          derivedProfile.small_space = false;
          derivedProfile.no_outdoor = true;
        } else if (cond.where === 'outside' || cond.where === 'anywhere') {
          derivedProfile.small_space = false;
          derivedProfile.no_outdoor = false;
        }
        if (typeof cond.quiet === 'boolean') {
          derivedProfile.quiet = cond.quiet;
        }
        if (Array.isArray(cond.equipment)) {
          derivedProfile.equipment = new Set(cond.equipment);
        }
      }

      const prepared = applyEvaluationToSession({
        session: effectiveSession,
        weekday: effectiveWeekday,
        result: evalResult,
        checkin: norm.checkin,
        byId: libCheck.byId,
        fullLibrary: evaluatorLibrary,
        answers: effectiveAnswers,
        profile: derivedProfile,
        level: derivedLevel,
        todayNotes: safe.notes.length ? [...safe.notes, ...(todayOverride?.result?.notes ?? [])] : todayOverride?.result?.notes,
        splitPart: todayOverride?.split ? (todayOverride.selectedPart || 1) : undefined,
      });

      const planId = plan?.plan_id || 'unknown';
      const queueOptions = {
        require_approved: true,
        level: derivedLevel,
        profile: derivedProfile,
      };

      if (evalResult.status === 'adjustment_required' || !prepared.ok) {
        setPendingEval({
          checkin: norm.checkin,
          planId,
          sessionItems,
          libraryMap: approvedLibrary,
          queueOptions,
          result: evalResult,
          prepared,
        });
        setShowAdjustmentModal(true);
        return;
      }

      await persistAndNavigate(
        norm.checkin,
        planId,
        sessionItems,
        approvedLibrary,
        prepared.workoutPayload,
        queueOptions
      );
    } catch (error) {
      console.error('Check-in failed:', error);
      setStatusMessage('Could not evaluate or save your check-in. Please try again.');
    } finally {
      setEvaluating(false);
    }
  };

  const handleConfirmAdjustments = async () => {
    if (!pendingEval) return;
    if (!pendingEval.prepared.ok) {
      setShowAdjustmentModal(false);
      setStatusMessage(pendingEval.prepared.blockReason || 'No safe exercises remain for today.');
      return;
    }

    setShowAdjustmentModal(false);
    setEvaluating(true);
    try {
      await persistAndNavigate(
        pendingEval.checkin,
        pendingEval.planId,
        pendingEval.sessionItems,
        pendingEval.libraryMap,
        pendingEval.prepared.workoutPayload,
        pendingEval.queueOptions
      );
    } catch (error) {
      console.error('Failed to apply check-in adjustments:', error);
      setStatusMessage('Could not save your adjusted workout. Please try again.');
    } finally {
      setEvaluating(false);
    }
  };

  const renderAdjustmentModal = () => {
    if (!showAdjustmentModal || !pendingEval) return null;
    const { result, prepared } = pendingEval;
    const summary = buildAdjustmentModalSummary(result, prepared);

    return (
      <View style={[styles.overlay, { backgroundColor: 'rgba(14, 59, 44, 0.45)' }]}>
        <View style={[styles.sheet, { backgroundColor: t.surface }]} accessibilityViewIsModal>
          <View style={[styles.handle, { backgroundColor: t.line }]} />
          <View style={styles.guideRow}>
            <Ayo mood="nod" size={64} />
            <View style={{ flex: 1 }}>
              <Text style={[type.title, { color: t.text, fontSize: 24, lineHeight: 28 }]}>Today, adjusted</Text>
              <Text style={[type.note, { color: t.text3 }]}>Just for today. Your plan stays the same.</Text>
            </View>
          </View>

          {summary.replacements.length > 0 && (
            <View style={[styles.box, { borderColor: t.line }]}>
              <Text style={[type.label, { color: t.primaryText }]}>Swapped for a safer move</Text>
              {summary.replacements.map((rep, idx) => (
                <View key={idx} style={{ gap: 2 }}>
                  <Text style={[type.note, { color: t.text3, textDecorationLine: 'line-through' }]}>{rep.fromName}</Text>
                  <Text style={[type.bodySmall, { color: t.text, fontWeight: '600' }]}>{rep.toName}</Text>
                </View>
              ))}
            </View>
          )}

          {summary.dropped.length > 0 && (
            <View style={[styles.box, { borderColor: t.line }]}>
              <Text style={[type.label, { color: t.flameInk }]}>Taken out today</Text>
              {summary.dropped.map((name, idx) => (
                <Text key={idx} style={[type.bodySmall, { color: t.text }]}>
                  <Text style={{ fontWeight: '600' }}>{name}</Text>
                  <Text style={{ color: t.text3 }}> · no safe swap today</Text>
                </Text>
              ))}
            </View>
          )}

          {summary.goLighter && <Note tone="info" icon="down" title="Go lighter today">is on for your session.</Note>}
          {summary.goalAreaNote && <Note tone="info">{summary.goalAreaNote}</Note>}
          {summary.guidance && <Note tone="warn" title="Rest and medical advice:">{summary.guidance}</Note>}

          <View style={{ gap: 10, marginTop: 4 }}>
            {summary.canContinue && <Button label="Start the adjusted workout" onPress={handleConfirmAdjustments} />}
            <Button ghost label="Back" onPress={() => setShowAdjustmentModal(false)} />
          </View>
        </View>
      </View>
    );
  };

  if (restReason) {
    const title = restReason.kind === 'stop' ? "Let's stop for today" : "Let's rest today";
    // Approved wording, shared with the focus workouts: utils/illnessWording.ts.
    const text = restReason.kind === 'unwell'
      ? ILL_REST_MESSAGE
      : restReason.kind === 'rest'
        ? 'Your check-in says rest is the safer choice today. Your plan picks up again next time.'
        : restReason.medical
          ? 'Stop exercising today and get medical advice.'
          : "We've stopped today's workout to keep you safe.";
    return (
      <Page gap={18} padTop={28}>
        <View style={[styles.restCircle, { backgroundColor: t.fill }]}><Ayo mood="care" size={150} /></View>
        <Text style={[type.title, { color: t.text, textAlign: 'center' }]}>{title}</Text>
        <Text style={[type.body, { color: t.text2, textAlign: 'center' }]}>{text}</Text>
        <Note tone="protect" title="Your streak is protected.">A rest day from the check-in never breaks it.</Note>
        <Note tone="danger">{EMERGENCY_LINE}</Note>
        <Button label="Okay, rest today" onPress={() => navigation.navigate('Home')} />
      </Page>
    );
  }

  const bodyChoices: Array<{ id: BodyChoice; label: string; dot: string }> = [
    { id: 'fine', label: FEELING_FINE, dot: t.primary },
    { id: 'sore', label: 'Muscle soreness', dot: t.accent },
    { id: 'pain', label: 'Something hurts or feels wrong', dot: t.flame },
    { id: 'unwell', label: ILL_ANSWER, dot: t.danger }, // approved wording: utils/illnessWording.ts
  ];

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Page gap={12} padTop={8}>
        {pendingCounts.checkins > 0 && (
          <Note tone="info">
            {pendingCounts.checkins} check-in{pendingCounts.checkins > 1 ? 's' : ''} waiting to sync
          </Note>
        )}

        <View style={styles.guideRow}>
          <Ayo mood={typing ? 'talk' : 'idle'} size={64} />
          <Speech text="How are you feeling before your session?" onTyping={setTyping} />
        </View>

        <Text style={[type.subheading, styles.q, { color: t.text }]}>Energy</Text>
        <View style={styles.energy}>
          {([1, 2, 3, 4, 5] as EnergyChoice[]).map((lvl) => {
            const on = energy === lvl;
            return (
              <Pressable key={lvl} onPress={() => handleSelectEnergy(lvl)} accessibilityRole="button"
                accessibilityLabel={`Energy ${lvl}, ${ENERGY_WORDS[lvl]}`} accessibilityState={{ selected: on }}
                style={[styles.tile, { backgroundColor: on ? t.primarySoft : t.surface, borderColor: on ? t.primary : t.line }]}>
                <Text style={[type.heading, { color: t.text, fontSize: 22, lineHeight: 26 }]}>{lvl}</Text>
                <Text style={[type.label, { textTransform: 'none', letterSpacing: 0, color: on ? t.primaryText : t.text3 }]}>{ENERGY_WORDS[lvl]}</Text>
              </Pressable>
            );
          })}
        </View>

        {energy <= 2 && (
          <OptionCard title="Go lighter today" detail="Fewer sets, same moves. Just for today."
            selected={goLighterSelected} onPress={() => setGoLighterSelected((v) => !v)} />
        )}

        <Text style={[type.subheading, styles.q, { color: t.text }]}>
          Sleep <Text style={[type.note, { color: t.text3 }]}>· for your history only</Text>
        </Text>
        <View style={styles.wrap}>
          {(['poor', 'ok', 'good'] as const).map((sl) => (
            <Chip key={sl} label={sl === 'poor' ? 'Poor' : sl === 'ok' ? 'Okay' : 'Good'} selected={sleep === sl} onPress={() => setSleep(sl)} />
          ))}
        </View>

        <Text style={[type.subheading, styles.q, { color: t.text }]}>Your body</Text>
        <View style={{ gap: 8 }}>
          {bodyChoices.map((item) => (
            <OptionCard key={item.id} title={item.label} selected={bodyStatus === item.id} onPress={() => handleSelectBody(item.id)}
              icon={<View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: item.dot }} />} />
          ))}
        </View>

        {bodyStatus === 'sore' && (
          <>
            <Text style={[type.subheading, styles.q, { color: t.text }]}>How strong is it?</Text>
            <View style={styles.wrap}>
              {SEVERITIES.map((sev) => (
                <Chip key={sev.id} label={sev.label} selected={severity === sev.id} onPress={() => setSeverity(sev.id)} />
              ))}
            </View>
          </>
        )}

        {(bodyStatus === 'pain' || bodyStatus === 'sore') && (
          <>
            <Text style={[type.subheading, styles.q, { color: t.text }]}>Which area?</Text>
            <View style={styles.wrap}>
              {BODY_AREAS.map((area) => (
                <Chip key={area.id} label={area.label} selected={selectedAreas.includes(area.id)} onPress={() => toggleArea(area.id)} />
              ))}
            </View>
            {selectedAreas.length > 0 && (
              <Note tone="lighter">Moves that load {selectedAreas.length === 1 ? 'this area' : 'these areas'} will be swapped or taken out today.</Note>
            )}
          </>
        )}

        {statusMessage && <Note tone="warn">{statusMessage}</Note>}

        <View style={{ marginTop: 8 }}>
          <Button
            icon={bodyStatus === 'unwell' ? undefined : 'play'}
            label={bodyStatus === 'unwell' ? 'Take a rest day' : evaluating ? 'Checking today…' : "Start today's workout"}
            onPress={handleStartWorkout}
            disabled={evaluating}
          />
        </View>
      </Page>
      {renderAdjustmentModal()}
    </View>
  );
}

const styles = StyleSheet.create({
  guideRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  q: { marginTop: 8 },
  energy: { flexDirection: 'row', gap: 8 },
  tile: { flex: 1, height: 68, borderRadius: radius.md, borderWidth: 2, alignItems: 'center', justifyContent: 'center', gap: 2 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  restCircle: { width: 196, height: 196, borderRadius: 98, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'flex-end', alignItems: 'center' },
  sheet: { width: '100%', maxWidth: 600, maxHeight: '90%', borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 20, paddingBottom: 28, gap: 12 },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, marginBottom: 4 },
  box: { borderWidth: 1, borderRadius: radius.lg, padding: 14, gap: 10 },
});
