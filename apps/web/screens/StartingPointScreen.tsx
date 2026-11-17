import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView } from 'react-native';
import { saveData, getData, STORAGE_KEYS } from '../utils/storage';

const OptionRow = ({ label, options, selected, onSelect }: any) => (
  <View style={styles.questionBlock}>
    <Text style={styles.label}>{label}</Text>
    <View style={styles.buttonRow}>
      {options.map((opt: any) => (
        <TouchableOpacity
          key={opt.id}
          style={[styles.choice, selected === opt.id && styles.selected]}
          onPress={() => onSelect(opt.id)}>
          <Text style={selected === opt.id ? styles.selectedText : styles.text}>{opt.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  </View>
);

const QUIT_OPTIONS = [
  { id: 'too_hard', label: 'Too hard or tiring' },
  { id: 'sore_or_hurt', label: 'Sore or hurt' },
  { id: 'boring', label: 'Boring' },
  { id: 'no_time', label: 'No time' },
  { id: 'no_equipment', label: 'No equipment' },
  { id: 'embarrassed', label: 'Felt embarrassed' },
  { id: 'lost_motivation', label: 'Lost motivation' },
  { id: 'too_easy', label: 'Too easy' },
];

export default function StartingPointScreen({ navigation }: any) {
  // Every answer starts empty (''). The ability questions (3.2 to 3.4) decide which
  // exercises are safe, so an unanswered one is left out, never saved as "Yes"; the
  // plan engine then reports it as missing instead of guessing.
  const [activity, setActivity] = useState('');
  const [stairsOk, setStairsOk] = useState('');
  const [floorOk, setFloorOk] = useState('');
  const [oneLegOk, setOneLegOk] = useState('');
  const [triedBefore, setTriedBefore] = useState('');
  const [quitReasons, setQuitReasons] = useState<string[]>([]);
  const [intensity, setIntensity] = useState('');
  const [askedToFinish, setAskedToFinish] = useState(false);

  const toggleQuitReason = (id: string) => {
    setQuitReasons((prev) => (prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id]));
  };

  const needsQuitReasons = triedBefore === 'tried_and_stopped' || triedBefore === 'on_and_off';
  const unanswered = [
    ['3.1', activity], ['3.2', stairsOk], ['3.3', floorOk], ['3.4', oneLegOk],
    ['3.5', triedBefore], ['3.7', intensity],
  ].filter(([, v]) => v === '').map(([n]) => n);

  const handleNext = async () => {
    if (unanswered.length > 0 && !askedToFinish) {
      setAskedToFinish(true);
      return;
    }

    const existingAnswers = (await getData(STORAGE_KEYS.USER_ANSWERS)) || {};
    const updated: Record<string, any> = { ...existingAnswers };
    for (const key of ['activity', 'stairs_ok', 'floor_ok', 'one_leg_ok', 'tried_before', 'quit_reasons', 'start_intensity']) {
      delete updated[key];
    }
    if (activity) updated.activity = activity;
    if (stairsOk) updated.stairs_ok = stairsOk === 'yes';
    if (floorOk) updated.floor_ok = floorOk === 'yes';
    if (oneLegOk) updated.one_leg_ok = oneLegOk === 'yes';
    if (triedBefore) updated.tried_before = triedBefore;
    updated.quit_reasons = needsQuitReasons ? quitReasons : null;
    if (intensity) updated.start_intensity = intensity;

    await saveData(STORAGE_KEYS.USER_ANSWERS, updated);
    navigation.navigate('YourGoal');
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Your starting point</Text>

      <OptionRow
        label="3.1 In a normal week, how active are you?"
        options={[
          { id: 'barely', label: 'Barely' },
          { id: 'light', label: 'Light' },
          { id: 'moderate', label: 'Moderate' },
          { id: 'regular', label: 'Regular' },
        ]}
        selected={activity}
        onSelect={setActivity}
      />

      <OptionRow
        label="3.2 Can you climb two flights of stairs without stopping to rest?"
        options={[
          { id: 'yes', label: 'Yes' },
          { id: 'no', label: 'No' },
        ]}
        selected={stairsOk}
        onSelect={setStairsOk}
      />

      <OptionRow
        label="3.3 Can you get down to the floor and back up without help?"
        options={[
          { id: 'yes', label: 'Yes' },
          { id: 'no', label: 'No' },
        ]}
        selected={floorOk}
        onSelect={setFloorOk}
      />

      <OptionRow
        label="3.4 Can you stand on one leg for about 10 seconds?"
        options={[
          { id: 'yes', label: 'Yes' },
          { id: 'no', label: 'No' },
        ]}
        selected={oneLegOk}
        onSelect={setOneLegOk}
      />

      <OptionRow
        label="3.5 Have you tried working out before?"
        options={[
          { id: 'never', label: 'Never' },
          { id: 'tried_and_stopped', label: 'Tried & stopped' },
          { id: 'on_and_off', label: 'On & off' },
          { id: 'consistent', label: 'Consistent' },
        ]}
        selected={triedBefore}
        onSelect={setTriedBefore}
      />

      {(triedBefore === 'tried_and_stopped' || triedBefore === 'on_and_off') && (
        <View style={styles.questionBlock}>
          <Text style={styles.label}>3.6 What made you stop? (pick any)</Text>
          <View style={styles.buttonRow}>
            {QUIT_OPTIONS.map((opt) => {
              const active = quitReasons.includes(opt.id);
              return (
                <TouchableOpacity
                  key={opt.id}
                  style={[styles.choice, active && styles.selected]}
                  onPress={() => toggleQuitReason(opt.id)}>
                  <Text style={active ? styles.selectedText : styles.text}>{opt.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      <OptionRow
        label="3.7 How hard do you want to start?"
        options={[
          { id: 'very_gentle', label: 'Very gentle' },
          { id: 'moderate', label: 'Moderate' },
          { id: 'challenging', label: 'Challenging' },
        ]}
        selected={intensity}
        onSelect={setIntensity}
      />

      {askedToFinish && unanswered.length > 0 && (
        <View style={styles.openBox}>
          <Text style={styles.openTitle}>Not answered yet: {unanswered.join(', ')}</Text>
          <Text style={styles.openText}>
            These answers decide which exercises are safe for you and where you start. Without them we
            can't make a personal plan, but the exercise library stays open.
          </Text>
        </View>
      )}

      <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
        <Text style={styles.nextButtonText}>
          {askedToFinish && unanswered.length > 0 ? 'Continue without a plan' : 'Next'}
        </Text>
      </TouchableOpacity>
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#ffffff' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20 },
  questionBlock: { marginBottom: 25 },
  label: { fontSize: 16, marginBottom: 10, fontWeight: '500' },
  buttonRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  choice: {
    padding: 12,
    borderWidth: 1,
    borderColor: '#cccccc',
    borderRadius: 8,
    flexGrow: 1,
    alignItems: 'center',
    minWidth: '30%',
  },
  selected: { backgroundColor: '#006400', borderColor: '#006400' },
  text: { color: '#000000' },
  selectedText: { color: '#ffffff', fontWeight: 'bold' },
  openBox: { backgroundColor: '#fffbeb', borderWidth: 1, borderColor: '#fcd34d', borderRadius: 8, padding: 12, marginBottom: 10 },
  openTitle: { fontSize: 14, fontWeight: 'bold', color: '#8A5A00', marginBottom: 4 },
  openText: { fontSize: 13, color: '#45514A', lineHeight: 19 },
  nextButton: { backgroundColor: '#000000', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  nextButtonText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
});