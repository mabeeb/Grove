import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { OrchidBoard } from '../components/OrchidBoard';
import { Button } from '../components/Guided';
import { Card, IconWell, Note, Page, Pill, RowLink } from '../components/ui';
import { radius, type, useTokens } from '../theme';
import { loadExerciseLibrary, Exercise, formatAreaList } from '../data/exercisesData';
import { getPendingHarder, hasHarderGate, PendingHarderRequest, requestHarder } from '../utils/lessonProgress';
import { getProgressionState } from '../utils/progressionSync';

export default function ExerciseDetailScreen({ route, navigation }: any) {
  const t = useTokens();
  const { exerciseId } = route.params;
  const [library, setLibrary] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [weeksOnStep, setWeeksOnStep] = useState(0);
  const [gateUnlocked, setGateUnlocked] = useState(false);
  const [pending, setPending] = useState<PendingHarderRequest | null>(null);

  useEffect(() => {
    let active = true;
    loadExerciseLibrary().then((list) => {
      if (active) {
        setLibrary(list);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([getProgressionState(), hasHarderGate(), getPendingHarder()])
      .then(([state, gate, request]) => {
        if (!active) return;
        setWeeksOnStep(state?.weeks_on_step ?? 0);
        setGateUnlocked(gate);
        setPending(request);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: t.bg }]}>
        <OrchidBoard />
        <ActivityIndicator size="large" color={t.primary} />
      </View>
    );
  }

  const exercise = library.find((ex) => ex.id === exerciseId);

  if (!exercise) {
    return (
      <Page>
        <Note tone="warn">We couldn't find this exercise.</Note>
      </Page>
    );
  }

  const secondaryAreas = Object.keys(exercise.secondary || {});
  const equipmentText =
    exercise.equipment && exercise.equipment.length > 0
      ? exercise.equipment.map((e) => e.replace(/_/g, ' ')).join(', ')
      : 'None (bodyweight only)';

  const seatedAlt = exercise.seated_version
    ? library.find((ex) => ex.id === exercise.seated_version)
    : null;
  const harderEligible = weeksOnStep >= 3 && gateUnlocked;
  const handleRequestHarder = async () => {
    const request = await requestHarder();
    setPending(request);
  };

  const facts: Array<[string, string]> = [
    ['Type', exercise.category],
    ['Position', exercise.position.replace(/_/g, ' ')],
    ['Equipment', equipmentText],
    ['Counted in', exercise.format.replace(/_/g, ' ')],
  ];
  if (secondaryAreas.length > 0) facts.push(['Also works', formatAreaList(secondaryAreas)]);

  return (
    <Page>
      <View style={[styles.hero, { backgroundColor: t.primarySoft }]}>
        <IconWell name="person" bg={t.surface} color={t.primary} size={56} />
        <Text style={[type.title, { color: t.text }]}>{exercise.name}</Text>
        <View style={styles.pills}>
          <Pill tone="plain" label={exercise.primaryArea} />
          <Pill tone="plain" label={exercise.level} />
          {!exercise.equipment || exercise.equipment.length === 0 ? <Pill tone="plain" label="No equipment" /> : null}
        </View>
      </View>

      <Card style={{ gap: 0, paddingVertical: 6 }}>
        <Text style={[type.label, { color: t.text3, paddingVertical: 8 }]}>Details and setup</Text>
        {facts.map(([k, v], i) => (
          <View key={k} style={[styles.fact, { borderTopColor: t.line }, i === 0 && { borderTopWidth: 0 }]}>
            <Text style={[type.bodySmall, { color: t.text2 }]}>{k}</Text>
            <Text style={[type.bodySmall, { color: t.text, fontWeight: '600', flex: 1, textAlign: 'right' }]}>{v}</Text>
          </View>
        ))}
      </Card>

      {exercise.cautions && exercise.cautions.length > 0 && (
        <View style={{ gap: 8 }}>
          <Text style={[type.label, { color: t.text3 }]}>Trainer guidance and cautions</Text>
          {exercise.cautions.map((note, idx) => (
            <Note key={idx} tone="warn" icon="shield">{note}</Note>
          ))}
        </View>
      )}

      {seatedAlt && (
        <RowLink icon="person" title={`Seated version: ${seatedAlt.name}`} sub="The same idea, done sitting down"
          onPress={() => navigation.push('ExerciseDetail', { exerciseId: seatedAlt.id })} />
      )}

      <Card>
        <Text style={[type.label, { color: t.text3 }]}>Make it harder</Text>
        {pending ? (
          <Note tone="info">
            Your request is saved. The weekly review will check whether the plan engine allows a harder step.
          </Note>
        ) : (
          <>
            <Button label="Request a harder step" disabled={!harderEligible} onPress={handleRequestHarder} />
            <Text style={[type.note, { color: t.text3 }]}>
              {gateUnlocked
                ? 'Available from week 4. Your request is checked at the weekly review.'
                : 'Read lessons 1 and 3 to unlock this from week 4.'}
            </Text>
            {!gateUnlocked ? (
              <RowLink icon="book" title="Lesson 1: How your plan was built" sub="Required before a harder step"
                onPress={() => navigation.navigate('Lesson', { lessonId: 'l01-how-your-plan-was-built' })} />
            ) : null}
          </>
        )}
      </Card>
    </Page>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  hero: { borderRadius: radius.xl, padding: 20, gap: 12 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  fact: { flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 11, borderTopWidth: 1 },
});
