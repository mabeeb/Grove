import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { loadExerciseLibrary, Exercise } from '../data/exercisesData';

export default function LibraryScreen({ navigation }: any) {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    let active = true;
    loadExerciseLibrary().then((list) => {
      if (active) {
        setExercises(list);
        setLoading(false);
      }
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