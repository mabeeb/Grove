import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView } from 'react-native';
import { saveData, getData, STORAGE_KEYS } from '../utils/storage';

export default function WhereAndWhenScreen({ navigation }: any) {
  const [where, setWhere] = useState('indoor_room');
  // Wall and Doorway start ticked by default per project rules
  const [equipment, setEquipment] = useState<string[]>(['wall', 'doorway']);
  const [quiet, setQuiet] = useState('no');
  const [days, setDays] = useState(3);
  const [minutes, setMinutes] = useState(20);
  const [preferredTime, setPreferredTime] = useState('morning');

  const WHERE_OPTIONS = [
    { id: 'small_indoor', label: 'Indoors in a small space' },
    { id: 'indoor_room', label: 'Indoors with room' },
    { id: 'outside', label: 'Backyard or outside' },
    { id: 'anywhere', label: 'Anywhere' }
  ];

  const EQUIPMENT_OPTIONS = [
    { id: 'sturdy_chair', label: 'Sturdy chair without wheels' },
    { id: 'wall', label: 'Wall' },
    { id: 'table_or_counter', label: 'Table or kitchen counter' },
    { id: 'doorway', label: 'Doorway' },
    { id: 'stable_step', label: 'A step or stairs' },
    { id: 'backpack', label: 'Backpack' }
  ];

  const toggleEquipment = (id: string) => {
    if (id === 'none') {
      setEquipment(['none']);
      return;
    }
    // Remove 'none' if selecting other items
    let updated = equipment.filter(e => e !== 'none');
    if (updated.includes(id)) {
      updated = updated.filter(e => e !== id);
    } else {
      updated.push(id);
    }
    setEquipment(updated);
  };

  const handleNext = async () => {
    const existingAnswers = await getData(STORAGE_KEYS.USER_ANSWERS) || {};
    const updatedAnswers = {
      ...existingAnswers,
      where,
      equipment: equipment.includes('none') ? [] : equipment,
      quiet: quiet === 'yes',
      days,
      minutes,
      preferred_time: preferredTime
    };
    
    await saveData(STORAGE_KEYS.USER_ANSWERS, updatedAnswers);
    
    // Route to Daily Habits
    navigation.navigate('DailyHabits'); 
  };
  
  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Where and when</Text>

      {/* Where can you train */}
      <Text style={styles.label}>Where can you train?</Text>
      <View style={styles.col}>
        {WHERE_OPTIONS.map(opt => (
          <TouchableOpacity 
            key={opt.id} 
            style={[styles.choice, where === opt.id && styles.selected]} 
            onPress={() => setWhere(opt.id)}>
            <Text style={where === opt.id ? styles.selectedText : styles.text}>{opt.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Equipment */}
      <Text style={styles.label}>Which of these do you have? (check all that apply)</Text>
      <View style={styles.col}>
        {EQUIPMENT_OPTIONS.map(opt => {
          const isChecked = equipment.includes(opt.id);
          return (
            <TouchableOpacity 
              key={opt.id} 
              style={[styles.choice, isChecked && styles.selected]} 
              onPress={() => toggleEquipment(opt.id)}>
              <Text style={isChecked ? styles.selectedText : styles.text}>{opt.label}</Text>
            </TouchableOpacity>
          );
        })}
        <TouchableOpacity 
          style={[styles.choice, equipment.includes('none') && styles.selected]} 
          onPress={() => toggleEquipment('none')}>
          <Text style={equipment.includes('none') ? styles.selectedText : styles.text}>None of these</Text>
        </TouchableOpacity>
      </View>

      {/* Quiet need */}
      <Text style={styles.label}>Do you need quiet, low-impact workouts?</Text>
      <View style={styles.row}>
        <TouchableOpacity style={[styles.subChoice, quiet === 'yes' && styles.selected]} onPress={() => setQuiet('yes')}>
          <Text style={quiet === 'yes' ? styles.selectedText : styles.text}>Yes</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.subChoice, quiet === 'no' && styles.selected]} onPress={() => setQuiet('no')}>
          <Text style={quiet === 'no' ? styles.selectedText : styles.text}>No</Text>
        </TouchableOpacity>
      </View>

      {/* Days a week */}
      <Text style={styles.label}>How many days a week can you train?</Text>
      <View style={styles.row}>
        {[1, 2, 3, 4, 5].map(d => (
          <TouchableOpacity key={d} style={[styles.subChoice, days === d && styles.selected]} onPress={() => setDays(d)}>
            <Text style={days === d ? styles.selectedText : styles.text}>{d}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Minutes */}
      <Text style={styles.label}>How long per session?</Text>
      <View style={styles.row}>
        {[10, 20, 30, 45].map(m => (
          <TouchableOpacity key={m} style={[styles.subChoice, minutes === m && styles.selected]} onPress={() => setMinutes(m)}>
            <Text style={minutes === m ? styles.selectedText : styles.text}>{m} min</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Preferred time */}
      <Text style={styles.label}>When do you prefer to train?</Text>
      <View style={styles.row}>
        {['morning', 'afternoon', 'evening'].map(t => (
          <TouchableOpacity key={t} style={[styles.subChoice, preferredTime === t && styles.selected]} onPress={() => setPreferredTime(t)}>
            <Text style={preferredTime === t ? styles.selectedText : styles.text} suppressHighlighting={true}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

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
  label: { fontSize: 16, marginTop: 20, marginBottom: 10, fontWeight: '500' },
  col: { gap: 10 },
  row: { flexDirection: 'row', gap: 10 },
  choice: { padding: 12, borderWidth: 1, borderColor: '#cccccc', borderRadius: 8, alignItems: 'center' },
  subChoice: { padding: 12, borderWidth: 1, borderColor: '#cccccc', borderRadius: 8, flex: 1, alignItems: 'center' },
  selected: { backgroundColor: '#006400', borderColor: '#006400' },
  text: { color: '#000000' },
  selectedText: { color: '#ffffff', fontWeight: 'bold' },
  nextButton: { backgroundColor: '#000000', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 30 },
  nextButtonText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
});