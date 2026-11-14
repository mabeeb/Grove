import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity } from 'react-native';
import { saveData, STORAGE_KEYS } from '../utils/storage';

export default function OnboardingScreen({ navigation }: any) {
  const [nickname, setNickname] = useState('');
  const [dob, setDob] = useState(''); // Format: YYYY-MM-DD for now
  const [gender, setGender] = useState('');

  const handleNext = async () => {
    // Save answers to local storage
    const answers = { 
      nickname, 
      date_of_birth: dob, 
      gender 
    };
    await saveData(STORAGE_KEYS.USER_ANSWERS, answers);
    
    // Send them to the Health Check screen
    navigation.navigate('HealthCheck');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>About you</Text>
      
      <Text style={styles.label}>What should we call you? (optional)</Text>
      <TextInput 
        style={styles.input} 
        value={nickname} 
        onChangeText={setNickname} 
        placeholder="Nickname" 
      />

      <Text style={styles.label}>What's your date of birth?</Text>
      <TextInput 
        style={styles.input} 
        value={dob} 
        onChangeText={setDob} 
        placeholder="YYYY-MM-DD" 
      />

      <Text style={styles.label}>What's your gender?</Text>
      <View style={styles.buttonRow}>
        <TouchableOpacity 
          style={[styles.choice, gender === 'male' && styles.selected]} 
          onPress={() => setGender('male')}>
          <Text style={gender === 'male' ? styles.selectedText : styles.text}>Male</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.choice, gender === 'female' && styles.selected]} 
          onPress={() => setGender('female')}>
          <Text style={gender === 'female' ? styles.selectedText : styles.text}>Female</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.choice, gender === 'prefer_not' && styles.selected]} 
          onPress={() => setGender('prefer_not')}>
          <Text style={gender === 'prefer_not' ? styles.selectedText : styles.text}>Prefer not to say</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
        <Text style={styles.nextButtonText}>Next</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#ffffff',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    marginTop: 15,
    marginBottom: 5,
    fontWeight: '500',
  },
  input: {
    borderWidth: 1,
    borderColor: '#cccccc',
    padding: 12,
    borderRadius: 8,
    fontSize: 16,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 5,
    marginBottom: 30,
  },
  choice: {
    padding: 10,
    borderWidth: 1,
    borderColor: '#cccccc',
    borderRadius: 8,
    flex: 1,
    alignItems: 'center',
  },
  selected: {
    backgroundColor: '#006400',
    borderColor: '#006400',
  },
  text: {
    color: '#000000',
  },
  selectedText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  nextButton: {
    backgroundColor: '#000000',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  nextButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});