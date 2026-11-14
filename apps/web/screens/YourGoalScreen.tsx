import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { saveData, getData, STORAGE_KEYS } from '../utils/storage';

export default function YourGoalScreen({ navigation }: any) {
  const [goals, setGoals] = useState<string[]>([]);
  const [focusArea, setFocusArea] = useState('');

  const GOAL_OPTIONS = [
    { id: 'health', label: 'Feel healthier overall' },
    { id: 'strength', label: 'Build strength' },
    { id: 'shape_area', label: 'Shape a specific area' },
    { id: 'stamina', label: 'Improve stamina' },
    { id: 'body_fat', label: 'Lose body fat' },
    { id: 'stiffness', label: 'Loosen up stiffness' }
  ];

  const AREA_OPTIONS = [
    { id: 'arms', label: 'Arms' },
    { id: 'chest', label: 'Chest' },
    { id: 'core', label: 'Core' },
    { id: 'glutes', label: 'Glutes' },
    { id: 'legs', label: 'Legs' }
  ];

  const toggleGoal = (id: string) => {
    if (goals.includes(id)) {
      setGoals(goals.filter(g => g !== id));
      if (id === 'shape_area') setFocusArea('');
    } else {
      if (goals.length >= 2) {
        // Enforce the "pick up to 2" rule
        alert('You can only pick up to 2 goals.');
        return;
      }
      setGoals([...goals, id]);
    }
  };

  const handleNext = async () => {
    const existingAnswers = await getData(STORAGE_KEYS.USER_ANSWERS) || {};
    const updatedAnswers = {
      ...existingAnswers,
      goals,
      ...(goals.includes('shape_area') ? { focus_area: focusArea } : {})
    };
    
    await saveData(STORAGE_KEYS.USER_ANSWERS, updatedAnswers);
    
    // Change route to WhereAndWhen
    navigation.navigate('WhereAndWhen'); 
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Your goal</Text>

      <View style={styles.questionBlock}>
        <Text style={styles.label}>What do you want most? (pick up to 2)</Text>
        <View style={styles.buttonCol}>
          {GOAL_OPTIONS.map((opt) => (
            <TouchableOpacity 
              key={opt.id}
              style={[styles.choice, goals.includes(opt.id) && styles.selected]} 
              onPress={() => toggleGoal(opt.id)}>
              <Text style={goals.includes(opt.id) ? styles.selectedText : styles.text}>{opt.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {goals.includes('shape_area') && (
        <View style={styles.questionBlock}>
          <Text style={styles.label}>Which area?</Text>
          <View style={styles.buttonRow}>
            {AREA_OPTIONS.map((opt) => (
              <TouchableOpacity 
                key={opt.id}
                style={[styles.areaChoice, focusArea === opt.id && styles.selected]} 
                onPress={() => setFocusArea(opt.id)}>
                <Text style={focusArea === opt.id ? styles.selectedText : styles.text}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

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
  buttonCol: { gap: 10 },
  buttonRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  choice: { padding: 15, borderWidth: 1, borderColor: '#cccccc', borderRadius: 8, alignItems: 'center' },
  areaChoice: { padding: 12, borderWidth: 1, borderColor: '#cccccc', borderRadius: 8, flexGrow: 1, alignItems: 'center', minWidth: '30%' },
  selected: { backgroundColor: '#006400', borderColor: '#006400' },
  text: { color: '#000000' },
  selectedText: { color: '#ffffff', fontWeight: 'bold' },
  nextButton: { backgroundColor: '#000000', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  nextButtonText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
});