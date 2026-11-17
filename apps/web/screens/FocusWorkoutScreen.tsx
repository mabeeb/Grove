import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { buildFocusWorkout, logFocusWorkout } from '../utils/focusWorkouts';

// Colours from "Look and feel.md" (Fresh green). Kept in one place so the later theming pass
// can swap them for the shared tokens.
const C = {
  bg: '#F7F8F6', surface: '#FFFFFF', fill: '#EEF2EF', line: '#E1E6E2', lineStrong: '#7F8B84',
  text: '#17201B', text2: '#45514A', text3: '#58645D', primary: '#1E6B4A', onPrimary: '#FFFFFF',
  primarySoft: '#E2F1E8', warning: '#8A5A00', danger: '#B3261E',
};
const MINUTES = [10, 20, 30];

// Plain words for every status the API can send back instead of a workout.
function messageFor(result: any): string {
  switch (result?.status) {
    case 'no_answers':
      return 'Finish the questionnaire first. We use your answers to keep this workout safe for you.';
    case 'incomplete_answers':
      return "Some questions aren't answered yet, so we can't build a safe workout. Finish them in the questionnaire.";
    case 'content_not_approved':
      return "Focus workouts are waiting for the trainer's review. They'll appear here once they're approved.";
    default:
      return result?.message || "This workout isn't available right now.";
  }
}

export default function FocusWorkoutScreen({ route, navigation }: any) {
  const { workoutId, name, blurb } = route.params || {};
  const [minutes, setMinutes] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');
  const [hurts, setHurts] = useState(false);
  const [done, setDone] = useState(false);

  const choose = async (m: number) => {
    setMinutes(m);
    setLoading(true);
    setError('');
    try {
      setResult(await buildFocusWorkout(workoutId, m));
    } catch {
      setError("Couldn't reach the server. Check that the API is running, then try again.");
      setResult(null);
    }
    setLoading(false);
  };

  const finish = async () => {
    await logFocusWorkout({
      date: new Date().toISOString().split('T')[0],
      workout_id: workoutId,
      minutes,
      finished_at: new Date().toISOString(),
      ended_early: hurts,
    });
    setDone(true);
  };

  if (done) {
    return (
      <View style={styles.center}>
        <Text style={styles.doneTitle}>Done!</Text>
        <Text style={styles.doneText}>
          Nice work. This was an extra workout: your weekly plan, level and points stay as they were.
        </Text>
        <TouchableOpacity style={styles.primaryButton} onPress={() => navigation.navigate('Home')}>
          <Text style={styles.primaryButtonText}>Back to Today</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const workout = result?.status === 'focus_workout' ? result : null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <Text style={styles.title}>{name} workout</Text>
      {blurb ? <Text style={styles.blurb}>{blurb}</Text> : null}

      <Text style={styles.label}>How long?</Text>
      <View style={styles.row}>
        {MINUTES.map((m) => (
          <TouchableOpacity key={m} style={[styles.choice, minutes === m && styles.selected]} onPress={() => choose(m)}>
            <Text style={minutes === m ? styles.selectedText : styles.choiceText}>{m} min</Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading && <ActivityIndicator size="large" color={C.primary} style={{ marginTop: 30 }} />}
      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      {!loading && result && !workout && (
        <View style={styles.infoBox}>
          <Text style={styles.infoText}>{messageFor(result)}</Text>
          {result.status === 'no_answers' || result.status === 'incomplete_answers' ? (
            <TouchableOpacity style={[styles.primaryButton, { marginTop: 12 }]} onPress={() => navigation.navigate('Onboarding')}>
              <Text style={styles.primaryButtonText}>Go to the questionnaire</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      )}

      {!loading && workout && (
        <View>
          {workout.draft && (
            <View style={styles.draftBox}>
              <Text style={styles.draftText}>Draft: waiting for the trainer's review. For testing only.</Text>
            </View>
          )}
          <Text style={styles.meta}>
            {workout.level_name} level • about {Math.round(workout.minutes)} min
            {workout.circuit ? ' • circuit' : ''}
          </Text>
          {workout.circuit && (
            <Text style={styles.hint}>
              Circuit: do one set of each move in a row (15 s between moves), rest 30 s, then go round again
              until you've done the sets shown.
            </Text>
          )}

          <Text style={styles.section}>Warm-up</Text>
          {workout.warmup.map((w: any) => (
            <Text key={`w-${w.id}`} style={styles.blockItem}>• {w.name}, {w.dose_text}</Text>
          ))}

          <Text style={styles.section}>Workout</Text>
          {workout.items.map((item: any, idx: number) => (
            <View key={`${item.id}-${idx}`} style={styles.card}>
              <View style={styles.cardTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.moveName}>{idx + 1}. {item.name}</Text>
                  <Text style={styles.dose}>{item.dose_text}</Text>
                </View>
                <TouchableOpacity
                  style={styles.formLink}
                  onPress={() => navigation.navigate('ExerciseDetail', { exerciseId: item.id })}>
                  <Text style={styles.formLinkText}>Form →</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}

          <Text style={styles.section}>Cool-down</Text>
          {workout.cooldown.length === 0 ? (
            <Text style={styles.blockItem}>• Walk around slowly for a minute.</Text>
          ) : (
            workout.cooldown.map((w: any) => (
              <Text key={`c-${w.id}`} style={styles.blockItem}>• {w.name}, {w.dose_text}</Text>
            ))
          )}

          {workout.notes.map((n: string, i: number) => (
            <Text key={i} style={styles.note}>{n}</Text>
          ))}

          <TouchableOpacity
            style={styles.hurtsButton}
            onPress={() => {
              setHurts(true);
              alert('Stop any move that causes sharp pain. You can skip that move or end the workout now.');
            }}>
            <Text style={styles.hurtsText}>Something hurts</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.primaryButton} onPress={finish}>
            <Text style={styles.primaryButtonText}>Finish workout</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: C.surface },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: C.surface },
  title: { fontSize: 26, fontWeight: '600', color: C.text, marginBottom: 6 },
  blurb: { fontSize: 15, color: C.text2, lineHeight: 22, marginBottom: 16 },
  label: { fontSize: 16, fontWeight: '600', color: C.text, marginBottom: 8 },
  row: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  choice: { flex: 1, minHeight: 44, borderWidth: 1, borderColor: C.lineStrong, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  choiceText: { color: C.text, fontSize: 16 },
  selected: { borderWidth: 2, borderColor: C.primary, backgroundColor: C.primarySoft },
  selectedText: { color: C.text, fontSize: 16, fontWeight: '600' },
  errorText: { color: C.danger, fontSize: 14, marginTop: 10 },
  infoBox: { backgroundColor: C.fill, borderRadius: 12, padding: 14, marginTop: 6 },
  infoText: { fontSize: 15, color: C.text, lineHeight: 22 },
  draftBox: { borderWidth: 1, borderColor: C.warning, borderRadius: 12, padding: 10, marginBottom: 10 },
  draftText: { color: C.warning, fontSize: 13, fontWeight: '600' },
  meta: { fontSize: 14, color: C.text3, marginBottom: 6 },
  hint: { fontSize: 13, color: C.text2, lineHeight: 19, marginBottom: 6 },
  section: { fontSize: 17, fontWeight: '600', color: C.text, marginTop: 16, marginBottom: 8 },
  blockItem: { fontSize: 15, color: C.text2, marginBottom: 4 },
  card: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 16, padding: 14, marginBottom: 10 },
  cardTop: { flexDirection: 'row', alignItems: 'center' },
  moveName: { fontSize: 16, fontWeight: '600', color: C.text, marginBottom: 4 },
  dose: { fontSize: 15, color: C.primary, fontWeight: '600' },
  formLink: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 12, backgroundColor: C.primarySoft },
  formLinkText: { color: C.primary, fontWeight: '600', fontSize: 13 },
  note: { fontSize: 13, color: C.text3, lineHeight: 19, marginTop: 10 },
  hurtsButton: { minHeight: 52, borderWidth: 1, borderColor: C.danger, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 20 },
  hurtsText: { color: C.danger, fontSize: 16, fontWeight: '600' },
  primaryButton: { minHeight: 52, backgroundColor: C.primary, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 12, paddingHorizontal: 20 },
  primaryButtonText: { color: C.onPrimary, fontSize: 16, fontWeight: '600' },
  doneTitle: { fontSize: 32, fontWeight: '600', color: C.primary, marginBottom: 10 },
  doneText: { fontSize: 16, color: C.text2, textAlign: 'center', lineHeight: 24, marginBottom: 24 },
});
