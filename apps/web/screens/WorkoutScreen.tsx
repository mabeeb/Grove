import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { saveData } from '../utils/storage';

export default function WorkoutScreen({ navigation }: any) {
  const [completed, setCompleted] = useState(false);
  const [hurtsReported, setHurtsReported] = useState(false);

  // Sample exercises for today's session
  const exercises = [
    { name: 'Warm-up: Gentle March in Place', sets: '1 min' },
    { name: 'Chair Squat', sets: '2 sets × 10 reps' },
    { name: 'Wall Push-up', sets: '2 sets × 8 reps' },
    { name: 'Glute Bridge', sets: '2 sets × 10 reps' },
    { name: 'Cool-down: Seated Torso Twist', sets: '1 min' }
  ];

  const handleFinish = async () => {
    const log = {
      date: new Date().toISOString().split('T')[0],
      finished_at: new Date().toISOString(),
      ended_early: hurtsReported
    };
    await saveData('@workout_app_last_log', log);
    setCompleted(true);
  };

  const handleSomethingHurts = () => {
    setHurtsReported(true);
    alert('Safety note recorded: Exercises loading the affected area have been skipped for today.');
  };

  if (completed) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.successTitle}>Workout Complete! 🎉</Text>
        <Text style={styles.successSub}>Great job staying consistent today.</Text>
        <TouchableOpacity style={styles.nextButton} onPress={() => navigation.navigate('Home')}>
          <Text style={styles.nextButtonText}>Back to Today</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Today's Session</Text>
      <Text style={styles.subtitle}>Follow along with your timed & repetition exercises.</Text>

      {exercises.map((ex, idx) => (
        <View key={idx} style={styles.exerciseCard}>
          <Text style={styles.exerciseName}>{ex.name}</Text>
          <Text style={styles.exerciseSets}>{ex.sets}</Text>
        </View>
      ))}

      <TouchableOpacity style={styles.hurtsButton} onPress={handleSomethingHurts}>
        <Text style={styles.hurtsButtonText}>Something hurts</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.nextButton} onPress={handleFinish}>
        <Text style={styles.nextButtonText}>Finish Workout</Text>
      </TouchableOpacity>
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#ffffff' },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: '#ffffff' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 5 },
  subtitle: { fontSize: 14, color: '#666666', marginBottom: 20 },
  successTitle: { fontSize: 28, fontWeight: 'bold', color: '#006400', marginBottom: 10, textAlign: 'center' },
  successSub: { fontSize: 16, color: '#333', marginBottom: 30, textAlign: 'center' },
  exerciseCard: { backgroundColor: '#f9f9f9', padding: 15, borderRadius: 8, borderWidth: 1, borderColor: '#eee', marginBottom: 12 },
  exerciseName: { fontSize: 16, fontWeight: '600', marginBottom: 4 },
  exerciseSets: { fontSize: 14, color: '#666' },
  hurtsButton: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#c93b2b', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 15 },
  hurtsButtonText: { color: '#c93b2b', fontSize: 16, fontWeight: 'bold' },
  nextButton: { backgroundColor: '#006400', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 15 },
  nextButtonText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
});