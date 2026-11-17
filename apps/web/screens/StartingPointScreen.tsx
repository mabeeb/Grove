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
  const [activity, setActivity] = useState('light');
  const [stairsOk, setStairsOk] = useState('yes');
  const [floorOk, setFloorOk] = useState('yes');
  const [oneLegOk, setOneLegOk] = useState('yes');
  const [triedBefore, setTriedBefore] = useState('never');
  const [quitReasons, setQuitReasons] = useState<string[]>([]);
  const [intensity, setIntensity] = useState('very_gentle');

  const toggleQuitReason = (id: string) => {
    setQuitReasons((prev) => (prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id]));
  };

  const handleNext = async () => {
    const existingAnswers = (await getData(STORAGE_KEYS.USER_ANSWERS)) || {};
    const needsQuitReasons = triedBefore === 'tried_and_stopped' || triedBefore === 'on_and_off';

    const updatedAnswers = {
      ...existingAnswers,
      activity,
      stairs_ok: stairsOk === 'yes',
      floor_ok: floorOk === 'yes',
      one_leg_ok: oneLegOk === 'yes',
      tried_before: triedBefore,
      ...(needsQuitReasons ? { quit_reasons: quitReasons } : { quit_reasons: null }),
      start_intensity: intensity,
    };

    await saveData(STORAGE_KEYS.USER_ANSWERS, updatedAnswers);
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

      <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
        <Text style={styles.nextButtonText}>Next</Text>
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
  nextButton: { backgroundColor: '#000000', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  nextButtonText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
});