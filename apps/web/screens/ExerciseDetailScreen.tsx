import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, ScrollView, ActivityIndicator, TouchableOpacity } from 'react-native';
import { loadExerciseLibrary, Exercise, formatAreaList } from '../data/exercisesData';

export default function ExerciseDetailScreen({ route, navigation }: any) {
  const { exerciseId } = route.params;
  const [library, setLibrary] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    loadExerciseLibrary().then((list) => {
      if (active) {
        setLibrary(list);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#006400" />
      </View>
    );
  }

  const exercise = library.find((ex) => ex.id === exerciseId);

  if (!exercise) {
    return (
      <View style={styles.center}>
        <Text style={styles.bodyText}>Exercise not found.</Text>
      </View>
    );
  }

  const secondaryAreas = Object.keys(exercise.secondary || {});
  const equipmentText =
    exercise.equipment && exercise.equipment.length > 0
      ? exercise.equipment.map((e) => e.replace(/_/g, ' ')).join(', ')
      : 'None (bodyweight only)';

  const seatedAlt = exercise.seated_version
    ? library.find((ex) => ex.id === exercise.seated_version)
    : null;

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>{exercise.name}</Text>
      <View style={styles.badge}>
        <Text style={styles.badgeText}>
          {exercise.primaryArea} • {exercise.level}
        </Text>
      </View>

      <Text style={styles.sectionHeader}>Details & Setup</Text>
      <Text style={styles.bodyText}>• Category: {exercise.category}</Text>
      <Text style={styles.bodyText}>• Position: {exercise.position.replace(/_/g, ' ')}</Text>
      <Text style={styles.bodyText}>• Equipment needed: {equipmentText}</Text>
      <Text style={styles.bodyText}>• Tracking format: {exercise.format.replace(/_/g, ' ')}</Text>
      {secondaryAreas.length > 0 && (
        <Text style={styles.bodyText}>• Supporting muscles: {formatAreaList(secondaryAreas)}</Text>
      )}

      {exercise.cautions && exercise.cautions.length > 0 && (
        <>
          <Text style={styles.sectionHeader}>Trainer Guidance & Cautions</Text>
          {exercise.cautions.map((note, idx) => (
            <Text key={idx} style={styles.cautionText}>
              • {note}
            </Text>
          ))}
        </>
      )}

      {seatedAlt && (
        <>
          <Text style={styles.sectionHeader}>Seated Alternative</Text>
          <TouchableOpacity
            style={styles.altButton}
            onPress={() => navigation.push('ExerciseDetail', { exerciseId: seatedAlt.id })}>
            <Text style={styles.altButtonText}>View {seatedAlt.name} →</Text>
          </TouchableOpacity>
        </>
      )}

      <View style={{ height: 50 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#ffffff' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#ffffff' },
  title: { fontSize: 26, fontWeight: 'bold', marginBottom: 8 },
  badge: {
    backgroundColor: '#e6f4ea',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    alignSelf: 'flex-start',
    marginBottom: 20,
  },
  badgeText: { color: '#137333', fontWeight: '600', fontSize: 13 },
  sectionHeader: { fontSize: 18, fontWeight: 'bold', marginTop: 20, marginBottom: 8, color: '#333' },
  bodyText: { fontSize: 15, color: '#444', lineHeight: 24 },
  cautionText: { fontSize: 15, color: '#137333', marginBottom: 8, lineHeight: 22 },
  altButton: {
    backgroundColor: '#f0f7f2',
    borderWidth: 1,
    borderColor: '#006400',
    padding: 12,
    borderRadius: 8,
    marginTop: 4,
  },
  altButtonText: { color: '#006400', fontWeight: 'bold', fontSize: 15 },
});