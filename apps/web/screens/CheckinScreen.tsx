import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView } from 'react-native';
import { saveData, getData, STORAGE_KEYS } from '../utils/storage';

export default function CheckinScreen({ navigation }: any) {
  const [energy, setEnergy] = useState<number>(4);
  const [sleep, setSleep] = useState('good');
  const [bodyStatus, setBodyStatus] = useState('fine');

  const handleStartWorkout = async () => {
    const checkinData = {
      date: new Date().toISOString().split('T')[0],
      energy,
      sleep,
      body: bodyStatus,
      went_lighter: energy <= 2 || bodyStatus === 'sore'
    };

    // Save today's check-in locally
    await saveData('@workout_app_last_checkin', checkinData);

    // Navigate to the Workout session screen
    navigation.replace('Workout');
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Daily Check-in</Text>
      <Text style={styles.subtitle}>How are you feeling today before your session?</Text>

      {/* Energy Level */}
      <Text style={styles.label}>Energy Level (1 to 5)</Text>
      <View style={styles.row}>
        {[1, 2, 3, 4, 5].map((lvl) => (
          <TouchableOpacity 
            key={lvl} 
            style={[styles.subChoice, energy === lvl && styles.selected]} 
            onPress={() => setEnergy(lvl)}>
            <Text style={energy === lvl ? styles.selectedText : styles.text}>{lvl}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {energy <= 2 && (
        <Text style={styles.noticeText}>Low energy detected: A "Go lighter" option will be applied for today only.</Text>
      )}

      {/* Sleep Quality */}
      <Text style={styles.label}>How did you sleep? (For personal history)</Text>
      <View style={styles.row}>
        {['poor', 'ok', 'good'].map((s) => (
          <TouchableOpacity 
            key={s} 
            style={[styles.subChoice, sleep === s && styles.selected]} 
            onPress={() => setSleep(s)}>
            <Text style={sleep === s ? styles.selectedText : styles.text} suppressHighlighting={true}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Body Status */}
      <Text style={styles.label}>How does your body feel?</Text>
      <View style={styles.col}>
        {[
          { id: 'fine', label: 'Feeling fine and ready' },
          { id: 'sore', label: 'Mild muscle soreness' },
          { id: 'pain', label: 'Something hurts or feels wrong' },
          { id: 'unwell', label: 'Feeling unwell / fever' }
        ].map((item) => (
          <TouchableOpacity 
            key={item.id} 
            style={[styles.choice, bodyStatus === item.id && styles.selected]} 
            onPress={() => setBodyStatus(item.id)}>
            <Text style={bodyStatus === item.id ? styles.selectedText : styles.text}>{item.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.nextButton} onPress={handleStartWorkout}>
        <Text style={styles.nextButtonText}>Start Today's Workout</Text>
      </TouchableOpacity>
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#ffffff' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 5 },
  subtitle: { fontSize: 14, color: '#666666', marginBottom: 20 },
  label: { fontSize: 16, marginTop: 20, marginBottom: 10, fontWeight: '500' },
  row: { flexDirection: 'row', gap: 10 },
  col: { gap: 10 },
  subChoice: { padding: 12, borderWidth: 1, borderColor: '#cccccc', borderRadius: 8, flex: 1, alignItems: 'center' },
  choice: { padding: 12, borderWidth: 1, borderColor: '#cccccc', borderRadius: 8, alignItems: 'center' },
  selected: { backgroundColor: '#006400', borderColor: '#006400' },
  text: { color: '#000000' },
  selectedText: { color: '#ffffff', fontWeight: 'bold' },
  noticeText: { color: '#c93b2b', fontSize: 13, marginTop: 5 },
  nextButton: { backgroundColor: '#000000', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 30 },
  nextButtonText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
});