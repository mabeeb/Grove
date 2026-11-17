import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView } from 'react-native';
import { saveData, getData, STORAGE_KEYS } from '../utils/storage';
import { PLAN_CACHE_KEY } from '../utils/planEngine';

const OptionGroup = ({ label, options, selected, onSelect }: any) => (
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

export default function DailyHabitsScreen({ navigation }: any) {
  const [mostlySitting, setMostlySitting] = useState('mostly_sitting');
  const [sleepHours, setSleepHours] = useState('6-8');
  const [sleepQuality, setSleepQuality] = useState('ok');

  const handleFinishOnboarding = async () => {
    const existingAnswers = (await getData(STORAGE_KEYS.USER_ANSWERS)) || {};
    const updatedAnswers = {
      ...existingAnswers,
      mostly_sitting: mostlySitting === 'mostly_sitting',
      sleep_hours: sleepHours,
      sleep_quality: sleepQuality,
    };

    await saveData(STORAGE_KEYS.USER_ANSWERS, updatedAnswers);
    await saveData(PLAN_CACHE_KEY, null);

    navigation.reset({
      index: 0,
      routes: [{ name: 'Home' }],
    });
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Daily habits</Text>

      <OptionGroup 
        label="Is your day mostly sitting, or mostly on your feet?" 
        options={[
          { id: 'mostly_sitting', label: 'Mostly sitting' },
          { id: 'mostly_on_feet', label: 'Mostly on my feet' }
        ]}
        selected={mostlySitting} onSelect={setMostlySitting} 
      />

      <OptionGroup 
        label="How many hours do you usually sleep?" 
        options={[
          { id: '<6', label: 'Under 6' },
          { id: '6-8', label: '6 to 8' },
          { id: '>8', label: 'Over 8' }
        ]}
        selected={sleepHours} onSelect={setSleepHours} 
      />

      <OptionGroup 
        label="How well do you usually sleep? (For your personal history)" 
        options={[
          { id: 'poor', label: 'Poor' },
          { id: 'ok', label: 'OK' },
          { id: 'good', label: 'Good' }
        ]}
        selected={sleepQuality} onSelect={setSleepQuality} 
      />

      <TouchableOpacity style={styles.nextButton} onPress={handleFinishOnboarding}>
        <Text style={styles.nextButtonText}>Complete Questionnaire</Text>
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
  choice: { padding: 12, borderWidth: 1, borderColor: '#cccccc', borderRadius: 8, flexGrow: 1, alignItems: 'center', minWidth: '30%' },
  selected: { backgroundColor: '#006400', borderColor: '#006400' },
  text: { color: '#000000' },
  selectedText: { color: '#ffffff', fontWeight: 'bold' },
  nextButton: { backgroundColor: '#000000', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  nextButtonText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
});