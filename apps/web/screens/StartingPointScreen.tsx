import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView } from 'react-native';
import { saveData, getData, STORAGE_KEYS } from '../utils/storage';

// Helper to make buttons easier to read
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

export default function StartingPointScreen({ navigation }: any) {
  const [activity, setActivity] = useState('');
  const [floorOk, setFloorOk] = useState('');
  const [intensity, setIntensity] = useState('');

 const handleNext = async () => {
    const existingAnswers = await getData(STORAGE_KEYS.USER_ANSWERS) || {};
    const updatedAnswers = {
      ...existingAnswers,
      activity,
      floor_ok: floorOk === 'yes',
      start_intensity: intensity
    };
    
    await saveData(STORAGE_KEYS.USER_ANSWERS, updatedAnswers);
    
    navigation.navigate('YourGoal'); 
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Your starting point</Text>

      <OptionRow 
        label="In a normal week, how active are you?" 
        options={[
          { id: 'barely', label: 'Barely' },
          { id: 'light', label: 'Light' },
          { id: 'moderate', label: 'Moderate' },
          { id: 'regular', label: 'Regular' }
        ]}
        selected={activity} onSelect={setActivity} 
      />

      <OptionRow 
        label="Can you get down to the floor and back up without help?" 
        options={[
          { id: 'yes', label: 'Yes' },
          { id: 'no', label: 'No' }
        ]}
        selected={floorOk} onSelect={setFloorOk} 
      />

      <OptionRow 
        label="How hard do you want to start?" 
        options={[
          { id: 'very_gentle', label: 'Very gentle' },
          { id: 'moderate', label: 'Moderate' },
          { id: 'challenging', label: 'Challenging' }
        ]}
        selected={intensity} onSelect={setIntensity} 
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
  choice: { padding: 12, borderWidth: 1, borderColor: '#cccccc', borderRadius: 8, flexGrow: 1, alignItems: 'center', minWidth: '30%' },
  selected: { backgroundColor: '#006400', borderColor: '#006400' },
  text: { color: '#000000' },
  selectedText: { color: '#ffffff', fontWeight: 'bold' },
  nextButton: { backgroundColor: '#000000', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  nextButtonText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
});