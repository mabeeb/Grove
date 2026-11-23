import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { getData, saveData, STORAGE_KEYS } from '../utils/storage';
import { queueCheckIn, useOfflineQueue } from '../utils/offlineQueue';
import {
  CheckIn,
  DailyAdjustmentResult,
  FormattedScheduleDay,
  UserAnswers,
  buildVerifiedUserProfile,
  evaluate,
  selectTodaySession,
  toEvaluatorPlanItems,
} from '../utils/planEngine';
import { Exercise, buildApprovedLibraryMap, loadExerciseLibrary, validateSessionLibrary } from '../data/exercisesData';
import { useUser } from '../utils/UserContext';
import { recordProtectedDay } from '../utils/streaks';

import {
  BodyChoice,
  EnergyChoice,
  SoreSeverity,
  EvaluatedCheckinWorkout,
  normalizeCheckInInput,
  applyEvaluationToSession,
  buildAdjustmentModalSummary,
} from '../utils/checkinHelpers';
import { Exercise as LibraryExercise } from '../utils/libraryTools';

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

const SEVERITIES: Array<{ id: SoreSeverity; label: string }> = [
  { id: 'mild', label: 'Mild' },
  { id: 'moderate', label: 'Moderate' },
  { id: 'strong', label: 'Strong' },
];

export default function CheckinScreen({ navigation }: any) {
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
    navigation.replace('Workout', { checkinWorkout: workoutPayload });
  };

  const handleStartWorkout = async () => {
    setStatusMessage(null);

    if (bodyStatus === 'unwell') {
      // A rest day for health never breaks a streak.
      await recordProtectedDay().catch(() => {});
      Alert.alert('Rest Today', 'When you have a fever or feel unwell, skip exercise until you recover.', [
        { text: 'OK', onPress: () => navigation.navigate('Home') },
      ]);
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

    const todaySel = selectTodaySession(plan);
    if (todaySel.status === 'rest_day') {
      setStatusMessage(`Today (${todaySel.weekday}) is a scheduled rest day.`);
      return;
    }
    if (todaySel.status === 'no_session') {
      setStatusMessage(todaySel.reason);
      return;
    }

    setEvaluating(true);
    try {
      const exercises = await loadExerciseLibrary();
      const libCheck = validateSessionLibrary(toEvaluatorPlanItems(todaySel.session), exercises);
      if (!libCheck.ok) {
        setStatusMessage(libCheck.error);
        return;
      }

      const sessionItems = toEvaluatorPlanItems(todaySel.session);
      const approvedLibrary = buildApprovedLibraryMap(exercises);
      const evaluatorLibrary = toEvaluatorLibraryMap(exercises, approvedLibrary);
      const effectiveAnswers =
        answers || (await getData<UserAnswers>(STORAGE_KEYS.USER_ANSWERS));

      const evalResult = evaluate(norm.checkin, sessionItems, evaluatorLibrary, {
        require_approved: true,
      });

      if (evalResult.status === 'rest_recommended') {
        await recordProtectedDay().catch(() => {});
        setStatusMessage('Rest is recommended today before starting a workout.');
        return;
      }
      if (evalResult.status === 'safety_stop') {
        await recordProtectedDay().catch(() => {});
        setStatusMessage(
          evalResult.seek_medical_help
            ? 'Stop exercising today and seek medical advice.'
            : 'Workout stopped for your safety today.'
        );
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
      const derivedProfile = verifiedProf && verifiedProf.ok ? verifiedProf.profile : plan?.profile;

      const prepared = applyEvaluationToSession({
        session: todaySel.session,
        weekday: todaySel.weekday,
        result: evalResult,
        checkin: norm.checkin,
        byId: libCheck.byId,
        fullLibrary: evaluatorLibrary,
        answers: effectiveAnswers,
        profile: derivedProfile,
        level: derivedLevel,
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
      <View style={styles.modalOverlay}>
        <View style={styles.modal}>
          <Text style={styles.modalTitle}>Check-in Adjustments</Text>

          {summary.replacements.length > 0 && (
            <View style={styles.modalSection}>
              <Text style={styles.modalLabel}>Safely Replaced</Text>
              {summary.replacements.map((rep, idx) => (
                <Text key={idx} style={styles.modalItem}>
                  • {rep.fromName} → {rep.toName}
                </Text>
              ))}
            </View>
          )}

          {summary.dropped.length > 0 && (
            <View style={styles.modalSection}>
              <Text style={styles.modalLabel}>Removed (No Safe Replacement)</Text>
              {summary.dropped.map((name, idx) => (
                <Text key={idx} style={styles.modalItem}>
                  • {name}
                </Text>
              ))}
            </View>
          )}

          {summary.goLighter && (
            <View style={styles.modalSection}>
              <Text style={styles.modalText}>Go Lighter Today is active for your session.</Text>
            </View>
          )}

          {summary.goalAreaNote && (
            <View style={styles.modalSection}>
              <Text style={styles.modalText}>{summary.goalAreaNote}</Text>
            </View>
          )}

          {summary.guidance && (
            <View style={styles.modalSection}>
              <Text style={styles.modalLabel}>Rest & Medical Guidance</Text>
              <Text style={styles.modalText}>{summary.guidance}</Text>
            </View>
          )}

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={styles.modalCancelButton}
              onPress={() => setShowAdjustmentModal(false)}>
              <Text style={styles.modalCancelText}>Back</Text>
            </TouchableOpacity>
            {summary.canContinue && (
              <TouchableOpacity style={styles.modalConfirmButton} onPress={handleConfirmAdjustments}>
                <Text style={styles.modalConfirmButtonText}>Continue</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={styles.container}>
        {pendingCounts.checkins > 0 && (
          <View style={styles.offlineBanner}>
            <Text style={styles.offlineText}>
              {pendingCounts.checkins} check-in{pendingCounts.checkins > 1 ? 's' : ''} queued for sync
            </Text>
          </View>
        )}

        <Text style={styles.title}>Daily Check-in</Text>
        <Text style={styles.subtitle}>How are you feeling today before your session?</Text>

        <Text style={styles.label}>Energy Level (1 to 5)</Text>
        <View style={styles.row}>
          {([1, 2, 3, 4, 5] as EnergyChoice[]).map((lvl) => (
            <TouchableOpacity
              key={lvl}
              style={[styles.subChoice, energy === lvl && styles.selected]}
              onPress={() => handleSelectEnergy(lvl)}>
              <Text style={energy === lvl ? styles.selectedText : styles.text}>{lvl}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {energy <= 2 && (
          <TouchableOpacity
            style={[styles.choice, goLighterSelected && styles.selected, { marginTop: 10 }]}
            onPress={() => setGoLighterSelected((v) => !v)}>
            <Text style={goLighterSelected ? styles.selectedText : styles.text}>
              {goLighterSelected ? 'Go Lighter Today selected' : 'Select "Go Lighter Today"'}
            </Text>
          </TouchableOpacity>
        )}

        <Text style={styles.label}>How did you sleep? (For personal history only)</Text>
        <View style={styles.row}>
          {(['poor', 'ok', 'good'] as const).map((s) => (
            <TouchableOpacity
              key={s}
              style={[styles.subChoice, sleep === s && styles.selected]}
              onPress={() => setSleep(s)}>
              <Text style={sleep === s ? styles.selectedText : styles.text}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>How does your body feel?</Text>
        <View style={styles.col}>
          {(
            [
              { id: 'fine', label: 'Feeling fine and ready' },
              { id: 'sore', label: 'Muscle soreness' },
              { id: 'pain', label: 'Something hurts or feels wrong' },
              { id: 'unwell', label: 'Feeling unwell / fever (Rest today)' },
            ] as Array<{ id: BodyChoice; label: string }>
          ).map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[styles.choice, bodyStatus === item.id && styles.selected]}
              onPress={() => handleSelectBody(item.id)}>
              <Text style={bodyStatus === item.id ? styles.selectedText : styles.text}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {bodyStatus === 'sore' && (
          <View style={{ marginTop: 15 }}>
            <Text style={styles.label}>Soreness severity</Text>
            <View style={styles.row}>
              {SEVERITIES.map((sev) => (
                <TouchableOpacity
                  key={sev.id}
                  style={[styles.subChoice, severity === sev.id && styles.selected]}
                  onPress={() => setSeverity(sev.id)}>
                  <Text style={severity === sev.id ? styles.selectedText : styles.text}>{sev.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {(bodyStatus === 'pain' || bodyStatus === 'sore') && (
          <View style={{ marginTop: 15 }}>
            <Text style={styles.label}>Which body area?</Text>
            <View style={styles.chipWrap}>
              {BODY_AREAS.map((area) => {
                const active = selectedAreas.includes(area.id);
                return (
                  <TouchableOpacity
                    key={area.id}
                    style={[styles.chip, active && styles.selected]}
                    onPress={() => toggleArea(area.id)}>
                    <Text style={active ? styles.selectedText : styles.text}>{area.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {statusMessage && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{statusMessage}</Text>
          </View>
        )}

        <TouchableOpacity style={styles.nextButton} onPress={handleStartWorkout} disabled={evaluating}>
          <Text style={styles.nextButtonText}>
            {bodyStatus === 'unwell' ? 'Take a Rest Day' : evaluating ? 'Evaluating...' : "Start Today's Workout"}
          </Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
      {renderAdjustmentModal()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#ffffff' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 5 },
  subtitle: { fontSize: 14, color: '#666666', marginBottom: 20 },
  label: { fontSize: 16, marginTop: 20, marginBottom: 10, fontWeight: '500' },
  row: { flexDirection: 'row', gap: 10 },
  col: { gap: 10 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 12, borderWidth: 1, borderColor: '#cccccc', borderRadius: 20 },
  subChoice: { padding: 12, borderWidth: 1, borderColor: '#cccccc', borderRadius: 8, flex: 1, alignItems: 'center' },
  choice: { padding: 12, borderWidth: 1, borderColor: '#cccccc', borderRadius: 8, alignItems: 'center' },
  selected: { backgroundColor: '#006400', borderColor: '#006400' },
  text: { color: '#000000' },
  selectedText: { color: '#ffffff', fontWeight: 'bold' },
  nextButton: { backgroundColor: '#000000', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 24 },
  nextButtonText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
  offlineBanner: {
    backgroundColor: '#fff3e0',
    padding: 10,
    borderRadius: 8,
    marginBottom: 15,
    borderLeftWidth: 4,
    borderLeftColor: '#ff9800',
  },
  offlineText: { color: '#e65100', fontSize: 13, fontWeight: '500' },
  errorBox: {
    backgroundColor: '#fdecea',
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#c93b2b',
  },
  errorText: { color: '#b3261e', fontSize: 13, fontWeight: '500' },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modal: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    maxWidth: 420,
    width: '100%',
    maxHeight: '85%',
  },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 14, color: '#006400' },
  modalSection: { marginBottom: 14 },
  modalLabel: { fontSize: 15, fontWeight: 'bold', marginBottom: 6, color: '#222' },
  modalText: { fontSize: 14, color: '#444', lineHeight: 20 },
  modalItem: { fontSize: 13, color: '#333', marginTop: 4 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  modalCancelButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#666',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalCancelText: { color: '#333', fontWeight: 'bold' },
  modalConfirmButton: {
    flex: 1,
    backgroundColor: '#006400',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalConfirmButtonText: { color: '#ffffff', fontSize: 15, fontWeight: 'bold' },
});
