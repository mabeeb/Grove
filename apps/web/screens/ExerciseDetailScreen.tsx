import React from 'react';
import { StyleSheet, Text, View, ScrollView } from 'react-native';
import { EXERCISE_LIBRARY } from '../data/exercisesData';

export default function ExerciseDetailScreen({ route }: any) {
  const { exerciseId } = route.params;
  const exercise = EXERCISE_LIBRARY.find(ex => ex.id === exerciseId) || EXERCISE_LIBRARY[0];

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>{exercise.name}</Text>
      <View style={styles.badge}><Text style={styles.badgeText}>{exercise.primaryArea} • {exercise.level}</Text></View>

      <Text style={styles.sectionHeader}>About</Text>
      <Text style={styles.bodyText}>{exercise.description}</Text>

      <Text style={styles.sectionHeader}>Step-by-Step Form</Text>
      {exercise.steps.map((step, idx) => (
        <View key={idx} style={styles.stepRow}>
          <Text style={styles.stepNumber}>{idx + 1}.</Text>
          <Text style={styles.stepText}>{step}</Text>
        </View>
      ))}

      <Text style={styles.sectionHeader}>Breathing</Text>
      <Text style={styles.bodyText}>{exercise.breathing}</Text>

      <Text style={styles.sectionHeader}>Common Mistakes to Avoid</Text>
      {exercise.commonMistakes.map((mistake, idx) => (
        <Text key={idx} style={styles.bulletText}>• {mistake}</Text>
      ))}

      {exercise.easierOption && (
        <>
          <Text style={styles.sectionHeader}>Easier Variation</Text>
          <Text style={styles.bodyText}>{exercise.easierOption}</Text>
        </>
      )}

      {exercise.harderOption && (
        <>
          <Text style={styles.sectionHeader}>Harder Variation</Text>
          <Text style={styles.bodyText}>{exercise.harderOption}</Text>
        </>
      )}

      <View style={{ height: 50 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#ffffff' },
  title: { fontSize: 26, fontWeight: 'bold', marginBottom: 8 },
  badge: { backgroundColor: '#e6f4ea', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20, alignSelf: 'flex-start', marginBottom: 20 },
  badgeText: { color: '#137333', fontWeight: '600', fontSize: 13 },
  sectionHeader: { fontSize: 18, fontWeight: 'bold', marginTop: 20, marginBottom: 8, color: '#333' },
  bodyText: { fontSize: 15, color: '#444', lineHeight: 22 },
  stepRow: { flexDirection: 'row', marginBottom: 8 },
  stepNumber: { fontSize: 15, fontWeight: 'bold', color: '#006400', marginRight: 8 },
  stepText: { fontSize: 15, color: '#444', flex: 1, lineHeight: 22 },
  bulletText: { fontSize: 15, color: '#c93b2b', marginBottom: 6, lineHeight: 22 }
});