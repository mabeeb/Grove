import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { getData, saveData, STORAGE_KEYS } from '../utils/storage';
import { PLAN_CACHE_KEY } from '../utils/planEngine';
import { loadExerciseLibrary, Exercise } from '../data/exercisesData';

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
  const [restDay, setRestDay] = useState(false);
  const [nextSession, setNextSession] = useState<any>(null);
  const [mostlySitting, setMostlySitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sessionTitle, setSessionTitle] = useState("Today's Session");
  const [sessionMinutes, setSessionMinutes] = useState<number>(20);
  const [exercises, setExercises] = useState<any[]>([]);
  const [skippedNames, setSkippedNames] = useState<string[]>([]);
  const [wentLighter, setWentLighter] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [hurtsReported, setHurtsReported] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadSession() {
      const [cachedPlan, checkin, library, answers] = await Promise.all([
        getData(PLAN_CACHE_KEY),
        getData('@workout_app_last_checkin'),
        loadExerciseLibrary(),
        getData(STORAGE_KEYS.USER_ANSWERS),
      ]);

      if (!active) return;
      setMostlySitting(Boolean(answers?.mostly_sitting));

      const libMap = new Map<string, Exercise>(library.map((ex) => [ex.id, ex]));
      const painAreas: string[] = Array.isArray(checkin?.pain_areas) ? checkin.pain_areas : [];
      const lighter = Boolean(checkin?.went_lighter);
      setWentLighter(lighter);

      // planEngine.ts saves the API's formatted_schedule as `schedule` (the raw reply is kept in `raw`).
      const schedule: any[] = cachedPlan?.schedule || cachedPlan?.raw?.formatted_schedule || [];
      const todaySession = schedule.find((d: any) => d.weekday === todayWeekday());
      if (schedule.length > 0 && !todaySession) {
        // Not a training day: never fall back to another day's session (no two sessions in one day).
        setRestDay(true);
        setNextSession(nextSessionAfterToday(schedule));
      }
      if (todaySession) {
        setSessionTitle(`${todaySession.weekday}: ${todaySession.name}`);
        setSessionMinutes(todaySession.minutes || 20);

        const activeItems: any[] = [];
        const skipped: string[] = [];

        for (const item of todaySession.items || []) {
          const meta = libMap.get(item.id);
          const loadedAreas = meta
            ? [...(meta.primary || []), ...Object.keys(meta.secondary || {})]
            : [];

          const hitsPain = painAreas.some((area) => loadedAreas.includes(area));
          if (hitsPain) {
            skipped.push(item.name);
            continue;
          }

          let doseDisplay = item.dose_text || '';
          if (lighter && doseDisplay) {
            // Reduce multi-set doses (e.g. "2 × 8" -> "1 × 8 (lighter)")
            doseDisplay = doseDisplay.replace(/^([2-9])\s*×/, '1 ×') + ' (lighter)';
          }

          activeItems.push({
            id: item.id,
            name: item.name,
            dose: doseDisplay,
            caution: item.cautions?.[0] || meta?.cautions?.[0] || '',
          });
        }

        setExercises(activeItems);
        setSkippedNames(skipped);
      }

      setLoading(false);
    }

    loadSession();
    return () => {
      active = false;
    };
  }, []);

  const handleFinish = async () => {
    const log = {
      date: new Date().toISOString().split('T')[0],
      session: sessionTitle,
      finished_at: new Date().toISOString(),
      ended_early: hurtsReported,
      went_lighter: wentLighter,
    };
    await saveData('@workout_app_last_log', log);
    setCompleted(true);
  };

  const handleSomethingHurts = () => {
    setHurtsReported(true);
    alert('Safety note recorded: Stop any movement that causes sharp pain. You can end early or skip that move.');
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#006400" />
      </View>
    );
  }

  if (restDay) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.successTitle}>Rest day</Text>
        <Text style={styles.successSub}>
          There's no session planned for today. Rest helps your body get stronger.
          {nextSession ? `\n\nNext session: ${nextSession.weekday}, ${nextSession.name}.` : ''}
          {'\n\n'}A relaxed walk is fine if you feel like it.
          {mostlySitting ? '\nYou sit most of the day, so short movement breaks still help today.' : ''}
        </Text>
        <TouchableOpacity style={styles.nextButton} onPress={() => navigation.navigate('Home')}>
          <Text style={styles.nextButtonText}>Back to Today</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (completed) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.successTitle}>Workout Complete!</Text>
        <Text style={styles.successSub}>Great job staying consistent today.</Text>
        <TouchableOpacity style={styles.nextButton} onPress={() => navigation.navigate('Home')}>
          <Text style={styles.nextButtonText}>Back to Today</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>{sessionTitle}</Text>
      <Text style={styles.subtitle}>
        Estimated {sessionMinutes} mins {wentLighter ? '• Lighter pace active today' : ''}
      </Text>

      {skippedNames.length > 0 && (
        <View style={styles.skipBox}>
          <Text style={styles.skipText}>
            Skipped to protect sore areas: {skippedNames.join(', ')}
          </Text>
        </View>
      )}

      {exercises.length === 0 ? (
        <Text style={styles.subtitle}>
          {skippedNames.length > 0
            ? 'Every move in today\'s session works an area you said hurts, so none are left for today. If the pain lasts about a week or gets worse, see a doctor or physiotherapist.'
            : 'No plan found yet. Finish the questionnaire on the Today screen to get your weekly plan.'}
        </Text>
      ) : (
        exercises.map((ex, idx) => (
          <View key={`${ex.id}-${idx}`} style={styles.exerciseCard}>
            <View style={styles.cardTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.exerciseName}>
                  {idx + 1}. {ex.name}
                </Text>
                <Text style={styles.exerciseSets}>{ex.dose}</Text>
              </View>
              <TouchableOpacity
                style={styles.detailLink}
                onPress={() => navigation.navigate('ExerciseDetail', { exerciseId: ex.id })}>
                <Text style={styles.detailLinkText}>Form →</Text>
              </TouchableOpacity>
            </View>
            {ex.caution ? <Text style={styles.cautionText}>Tip: {ex.caution}</Text> : null}
          </View>
        ))
      )}

      <TouchableOpacity style={styles.hurtsButton} onPress={handleSomethingHurts}>
        <Text style={styles.hurtsButtonText}>Something hurts</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.nextButton} onPress={handleFinish}>
        <Text style={styles.nextButtonText}>Finish Workout</Text>
      </TouchableOpacity>
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#ffffff' },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: '#ffffff' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 5 },
  subtitle: { fontSize: 14, color: '#666666', marginBottom: 20 },
  skipBox: { backgroundColor: '#fdf2f2', padding: 12, borderRadius: 8, marginBottom: 15 },
  skipText: { color: '#c93b2b', fontSize: 13, fontWeight: '600' },
  successTitle: { fontSize: 28, fontWeight: 'bold', color: '#006400', marginBottom: 10, textAlign: 'center' },
  successSub: { fontSize: 16, color: '#333', marginBottom: 30, textAlign: 'center' },
  exerciseCard: {
    backgroundColor: '#f9f9f9',
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#eee',
    marginBottom: 12,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  exerciseName: { fontSize: 16, fontWeight: '600', marginBottom: 4, color: '#222' },
  exerciseSets: { fontSize: 14, color: '#006400', fontWeight: '500' },
  cautionText: { fontSize: 13, color: '#555', marginTop: 6 },
  detailLink: { paddingVertical: 6, paddingHorizontal: 10, backgroundColor: '#e6f4ea', borderRadius: 6 },
  detailLinkText: { color: '#137333', fontWeight: 'bold', fontSize: 12 },
  hurtsButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#c93b2b',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 15,
  },
  hurtsButtonText: { color: '#c93b2b', fontSize: 16, fontWeight: 'bold' },
  nextButton: {
    backgroundColor: '#006400',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 15,
  },
  nextButtonText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
});