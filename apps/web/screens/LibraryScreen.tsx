import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { loadExerciseLibrary, Exercise } from '../data/exercisesData';
import { loadFocusList, FocusList } from '../utils/focusWorkouts';

export default function LibraryScreen({ navigation }: any) {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [focus, setFocus] = useState<FocusList | null>(null);

  useEffect(() => {
    let active = true;
    loadExerciseLibrary().then((list) => {
      if (active) {
        setExercises(list);
        setLoading(false);
      }
    });
    loadFocusList().then((list) => {
      if (active) setFocus(list);
    });
    return () => {
      active = false;
    };
  }, []);

  const filteredExercises = exercises.filter(
    (ex) =>
      ex.name.toLowerCase().includes(search.toLowerCase()) ||
      ex.primaryArea.toLowerCase().includes(search.toLowerCase()) ||
      ex.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Exercise Library</Text>
      <Text style={styles.subtitle}>
        {loading
          ? 'Loading approved exercises...'
          : `${filteredExercises.length} of ${exercises.length} trainer-approved movements`}
      </Text>

      {focus && focus.workouts.length > 0 && (
        <View style={styles.focusSection}>
          <Text style={styles.focusTitle}>Focus workouts</Text>
          <Text style={styles.focusSub}>
            {focus.available
              ? "A short extra workout for one area. It doesn't change your weekly plan."
              : "Coming soon: waiting for the trainer's review."}
          </Text>
          {focus.available && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {focus.workouts.map((w) => (
                <TouchableOpacity
                  key={w.id}
                  style={styles.focusCard}
                  onPress={() => navigation.navigate('FocusWorkout', { workoutId: w.id, name: w.name, blurb: w.blurb })}>
                  <Text style={styles.focusCardText}>{w.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>
      )}

      <TextInput
        style={styles.searchBar}
        placeholder="Search by name, muscle area, or category..."
        value={search}
        onChangeText={setSearch}
      />

      {loading ? (
        <ActivityIndicator size="large" color="#006400" style={{ marginTop: 40 }} />
      ) : exercises.length === 0 ? (
        <Text style={styles.emptyText}>
          Could not load exercises. Ensure the FastAPI server is running on port 8000.
        </Text>
      ) : (
        <ScrollView contentContainerStyle={styles.listContainer}>
          {filteredExercises.map((ex: Exercise) => (
            <TouchableOpacity
              key={ex.id}
              style={styles.card}
              onPress={() => navigation.navigate('ExerciseDetail', { exerciseId: ex.id })}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={styles.exerciseName}>{ex.name}</Text>
                <Text style={styles.exerciseArea}>
                  {ex.primaryArea} • {ex.level} ({ex.category})
                </Text>
              </View>
              <Text style={styles.chevron}>→</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#ffffff' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 5 },
  subtitle: { fontSize: 14, color: '#666666', marginBottom: 15 },
  searchBar: {
    borderWidth: 1,
    borderColor: '#cccccc',
    padding: 12,
    borderRadius: 8,
    fontSize: 16,
    marginBottom: 20,
    backgroundColor: '#f9f9f9',
  },
  focusSection: { marginBottom: 16 },
  focusTitle: { fontSize: 17, fontWeight: '600', color: '#17201B', marginBottom: 2 },
  focusSub: { fontSize: 13, color: '#58645D', marginBottom: 8 },
  focusCard: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1E6B4A',
    backgroundColor: '#E2F1E8',
  },
  focusCardText: { color: '#1E6B4A', fontWeight: '600', fontSize: 15 },
  listContainer: { paddingBottom: 40 },
  emptyText: { fontSize: 15, color: '#c93b2b', textAlign: 'center', marginTop: 30 },
  card: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fcfcfc',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#eee',
    marginBottom: 12,
  },
  exerciseName: { fontSize: 16, fontWeight: 'bold', color: '#222', marginBottom: 4 },
  exerciseArea: { fontSize: 13, color: '#006400', fontWeight: '500' },
  chevron: { fontSize: 18, color: '#999', fontWeight: 'bold' },
});