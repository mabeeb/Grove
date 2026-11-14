import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView } from 'react-native';
import { saveData, getData, STORAGE_KEYS } from '../utils/storage';

const YesNoQuestion = ({ label, value, onChange }: any) => (
  <View style={styles.questionBlock}>
    <Text style={styles.label}>{label}</Text>
    <View style={styles.buttonRow}>
      <TouchableOpacity 
        style={[styles.choice, value === 'yes' && styles.selected]} 
        onPress={() => onChange('yes')}>
        <Text style={value === 'yes' ? styles.selectedText : styles.text}>Yes</Text>
      </TouchableOpacity>
      <TouchableOpacity 
        style={[styles.choice, value === 'no' && styles.selected]} 
        onPress={() => onChange('no')}>
        <Text style={value === 'no' ? styles.selectedText : styles.text}>No</Text>
      </TouchableOpacity>
    </View>
  </View>
);

export default function HealthCheckScreen({ navigation }: any) {
  const [chestPain, setChestPain] = useState('');
  const [dizziness, setDizziness] = useState('');
  const [heartOrBp, setHeartOrBp] = useState('');
  const [doctorLimits, setDoctorLimits] = useState('');

  const handleNext = async () => {
    // Get the answers from the first screen
    const existingAnswers = await getData(STORAGE_KEYS.USER_ANSWERS) || {};
    
    // Add the new red flag answers
    const updatedAnswers = {
      ...existingAnswers,
      red_flags: {
        chest_pain: chestPain === 'yes',
        dizziness: dizziness === 'yes',
        heart_or_bp: heartOrBp === 'yes',
        doctor_limits: doctorLimits === 'yes'
      }
    };
    
    await saveData(STORAGE_KEYS.USER_ANSWERS, updatedAnswers);
    
    // Send back to Home for now until we build the next screens
    navigation.navigate('StartingPoint');
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Health check</Text>
      <Text style={styles.subtitle}>Your safety comes first. These answers stay on your device.</Text>

      <YesNoQuestion 
        label="Do you ever feel chest pain, at rest or when you're active?" 
        value={chestPain} onChange={setChestPain} 
      />
      <YesNoQuestion 
        label="In the last year, have you fainted, or felt dizzy enough to lose your balance?" 
        value={dizziness} onChange={setDizziness} 
      />
      <YesNoQuestion 
        label="Has a doctor ever told you that you have a heart problem or high blood pressure?" 
        value={heartOrBp} onChange={setHeartOrBp} 
      />
      <YesNoQuestion 
        label="Has a doctor ever told you to limit exercise, or to exercise only with supervision?" 
        value={doctorLimits} onChange={setDoctorLimits} 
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
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 5 },
  subtitle: { fontSize: 14, color: '#666666', marginBottom: 20 },
  questionBlock: { marginBottom: 20 },
  label: { fontSize: 16, marginBottom: 10, fontWeight: '500' },
  buttonRow: { flexDirection: 'row', gap: 10 },
  choice: { padding: 12, borderWidth: 1, borderColor: '#cccccc', borderRadius: 8, flex: 1, alignItems: 'center' },
  selected: { backgroundColor: '#006400', borderColor: '#006400' },
  text: { color: '#000000' },
  selectedText: { color: '#ffffff', fontWeight: 'bold' },
  nextButton: { backgroundColor: '#000000', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  nextButtonText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
});