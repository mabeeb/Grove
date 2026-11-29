import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ayo } from '../components/Guide';
import { Button, Chip, OptionCard } from '../components/Guided';
import { Adire, Card, Eyebrow, Note, Page } from '../components/ui';
import { radius, type, useTokens } from '../theme';
import { buildFocusWorkout, logFocusWorkout } from '../utils/focusWorkouts';
import { EMERGENCY_LINE, FEELING_FINE, ILL_ANSWER, ILL_REST_MESSAGE } from '../utils/illnessWording';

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
  const t = useTokens();
  const { workoutId, name, blurb } = route.params || {};
  const [minutes, setMinutes] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');
  const [hurts, setHurts] = useState(false);
  const [done, setDone] = useState(false);
  // Asked before every focus workout (owner decision, 29 Nov 2026): focus workouts start without the daily
  // check-in, so this is the one question about illness, in the check-in's approved words.
  const [feel, setFeel] = useState<'' | 'fine' | 'ill'>('');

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
      <Adire style={{ flex: 1 }}>
        <Page bg="transparent" style={{ alignItems: 'center', paddingTop: 40 }} gap={16}>
          <Ayo mood="cheer" size={160} />
          <Text style={[type.display, { color: t.onForest, textAlign: 'center' }]}>Done!</Text>
          <Text style={[type.body, { color: t.onForestMuted, textAlign: 'center' }]}>
            Nice work. This was an extra workout: your weekly plan, level and points stay as they were.
          </Text>
          <View style={{ alignSelf: 'stretch', marginTop: 6 }}>
            <Button variant="mint" label="Back to Today" onPress={() => navigation.navigate('Home')} />
          </View>
        </Page>
      </Adire>
    );
  }

  if (feel === 'ill') {
    return (
      <Page style={{ alignItems: 'center', paddingTop: 32 }} gap={16}>
        <Ayo mood="care" size={140} />
        <Text style={[type.display, { color: t.text, textAlign: 'center' }]}>Let's rest today</Text>
        <Text style={[type.body, { color: t.text2, textAlign: 'center' }]}>{ILL_REST_MESSAGE}</Text>
        <View style={{ alignSelf: 'stretch' }}><Note tone="danger">{EMERGENCY_LINE}</Note></View>
        <View style={{ alignSelf: 'stretch', marginTop: 4 }}>
          <Button label="Back to Today" onPress={() => navigation.navigate('Home')} />
        </View>
      </Page>
    );
  }

  const workout = result?.status === 'focus_workout' ? result : null;

  return (
    <Page>
      <View style={[styles.hero, { backgroundColor: t.mint }]}>
        <View style={styles.heroAyo} pointerEvents="none"><Ayo mood="cheer" size={104} /></View>
        <Eyebrow color={t.onMint}>Focus workout</Eyebrow>
        <Text style={[type.hero, { color: t.onMint, maxWidth: 220 }]}>{name}</Text>
        {blurb ? <Text style={[type.bodySmall, { color: t.onMint, maxWidth: 220 }]}>{blurb}</Text> : null}
      </View>

      {feel === '' ? (
        <View style={{ gap: 10 }}>
          <Text style={[type.subheading, { color: t.text }]}>How are you feeling before your session?</Text>
          <OptionCard title={FEELING_FINE} onPress={() => setFeel('fine')} />
          <OptionCard title={ILL_ANSWER} onPress={() => setFeel('ill')} />
        </View>
      ) : (
        <>
          <Text style={[type.subheading, { color: t.text }]}>How long?</Text>
          <View style={styles.row}>
            {MINUTES.map((m) => (
              <Chip key={m} label={`${m} min`} selected={minutes === m} onPress={() => choose(m)} />
            ))}
          </View>
        </>
      )}

      {loading && <ActivityIndicator size="large" color={t.primary} style={{ marginTop: 30 }} />}
      {error ? <Note tone="danger">{error}</Note> : null}

      {!loading && result && !workout && (
        <View style={{ gap: 10 }}>
          <Note tone="info">{messageFor(result)}</Note>
          {result.status === 'no_answers' || result.status === 'incomplete_answers' ? (
            <Button label="Go to the questionnaire" onPress={() => navigation.navigate('Onboarding')} />
          ) : null}
        </View>
      )}

      {!loading && workout && (
        <View style={{ gap: 12 }}>
          {workout.draft && <Note tone="warn" title="Draft:">waiting for the trainer's review. For testing only.</Note>}
          <Text style={[type.note, { color: t.text3 }]}>
            {workout.level_name} level · about {Math.round(workout.minutes)} min{workout.circuit ? ' · circuit' : ''}
          </Text>
          {workout.circuit && (
            <Note tone="info" title="Circuit:">
              do one set of each move in a row (15 s between moves), rest 30 s, then go round again until you've done the sets shown.
            </Note>
          )}

          <Card style={{ gap: 6 }}>
            <Text style={[type.label, { color: t.text3 }]}>Warm-up</Text>
            {workout.warmup.map((w: any) => (
              <Text key={`w-${w.id}`} style={[type.bodySmall, { color: t.text2 }]}>{w.name} · {w.dose_text}</Text>
            ))}
          </Card>

          <Card style={{ gap: 0, paddingVertical: 6 }}>
            <Text style={[type.label, { color: t.text3, paddingVertical: 8 }]}>Workout</Text>
            {workout.items.map((item: any, idx: number) => (
              <View key={`${item.id}-${idx}`} style={[styles.move, { borderTopColor: t.line }]}>
                <View style={[styles.num, { backgroundColor: t.fill }]}>
                  <Text style={[type.note, { color: t.text2, fontWeight: '700' }]}>{idx + 1}</Text>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[type.bodySmall, { color: t.text, fontWeight: '600' }]}>{item.name}</Text>
                  <Text style={[type.note, { color: t.primaryText, fontWeight: '600' }]}>{item.dose_text}</Text>
                </View>
                <Pressable onPress={() => navigation.navigate('ExerciseDetail', { exerciseId: item.id })} accessibilityRole="button"
                  accessibilityLabel={`How to do ${item.name}`} style={[styles.form, { backgroundColor: t.primarySoft }]}>
                  <Text style={[type.note, { color: t.primaryText, fontWeight: '700' }]}>Form</Text>
                </Pressable>
              </View>
            ))}
          </Card>

          <Card style={{ gap: 6 }}>
            <Text style={[type.label, { color: t.text3 }]}>Cool-down</Text>
            {workout.cooldown.length === 0 ? (
              <Text style={[type.bodySmall, { color: t.text2 }]}>Walk around slowly for a minute.</Text>
            ) : (
              workout.cooldown.map((w: any) => (
                <Text key={`c-${w.id}`} style={[type.bodySmall, { color: t.text2 }]}>{w.name} · {w.dose_text}</Text>
              ))
            )}
          </Card>

          {workout.notes.map((n: string, i: number) => (
            <Text key={i} style={[type.note, { color: t.text3 }]}>{n}</Text>
          ))}
          <Note tone="info">An extra workout: it won't change your plan or your streak.</Note>

          <View style={{ gap: 10, marginTop: 4 }}>
            <Button variant="danger" label="Something hurts" onPress={() => {
              setHurts(true);
              alert('Stop any move that causes sharp pain. You can skip that move or end the workout now.');
            }} />
            <Button icon="check" label="Finish workout" onPress={finish} />
          </View>
        </View>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: radius.xl, padding: 20, gap: 8, minHeight: 150, overflow: 'hidden', position: 'relative' },
  heroAyo: { position: 'absolute', right: -6, bottom: -10 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  move: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: 1 },
  num: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  form: { minHeight: 44, minWidth: 56, paddingHorizontal: 12, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
});
