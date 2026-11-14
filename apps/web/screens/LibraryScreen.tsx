import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView } from 'react-native';
import { EXERCISE_LIBRARY, Exercise } from '../data/exercisesData';

export default function LibraryScreen({ navigation }: any) {
  const [search, setSearch] = useState('');

  const filteredExercises = EXERCISE_LIBRARY.filter(ex => 
    ex.name.toLowerCase().includes(search.toLowerCase()) ||
    ex.primaryArea.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Exercise Library</Text>
      <Text style={styles.subtitle}>Browse approved home bodyweight movements.</Text>

      <TextInput 
        style={styles.searchBar}
        placeholder="Search by name or muscle area..."
        value={search}
        onChangeText={setSearch}
      />

      <ScrollView contentContainerStyle={styles.listContainer}>
        {filteredExercises.map((ex: Exercise) => (
          <TouchableOpacity 
            key={ex.id} 
            style={styles.card}
            onPress={() => navigation.navigate('ExerciseDetail', { exerciseId: ex.id })}>
            <View>
              <Text style={styles.exerciseName}>{ex.name}</Text>
              <Text style={styles.exerciseArea}>{ex.primaryArea} • {ex.level}</Text>
            </View>
            <Text style={styles.chevron}>→</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#ffffff' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 5 },
  subtitle: { fontSize: 14, color: '#666666', marginBottom: 15 },
  searchBar: { borderWidth: 1, borderColor: '#cccccc', padding: 12, borderRadius: 8, fontSize: 16, marginBottom: 20, backgroundColor: '#f9f9f9' },
  listContainer: { paddingBottom: 40 },
  card: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: '#fcfcfc', borderRadius: 8, borderWidth: 1, borderColor: '#eee', marginBottom: 12 },
  exerciseName: { fontSize: 16, fontWeight: 'bold', color: '#222', marginBottom: 4 },
  exerciseArea: { fontSize: 13, color: '#006400', fontWeight: '500' },
  chevron: { fontSize: 18, color: '#999', fontWeight: 'bold' }
});