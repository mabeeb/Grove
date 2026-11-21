import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, Platform, Alert } from 'react-native';
import { saveData, getData, STORAGE_KEYS } from '../utils/storage';

const MONTHS = [
  { val: '01', label: 'Jan' },
  { val: '02', label: 'Feb' },
  { val: '03', label: 'Mar' },
  { val: '04', label: 'Apr' },
  { val: '05', label: 'May' },
  { val: '06', label: 'Jun' },
  { val: '07', label: 'Jul' },
  { val: '08', label: 'Aug' },
  { val: '09', label: 'Sep' },
  { val: '10', label: 'Oct' },
  { val: '11', label: 'Nov' },
  { val: '12', label: 'Dec' },
];

function calculateAge(dob: string): number {
  const [y, m, d] = dob.split('-').map(Number);
  const today = new Date();
  const birthDate = new Date(Date.UTC(y, m - 1, d));
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
}

export default function OnboardingScreen({ navigation }: any) {
  const [nickname, setNickname] = useState('');
  // Date of birth starts empty: a pre-filled date would quietly set someone's age
  // (it decides the under-13, teen and 65+ rules), so the person must enter their own.
  const [dob, setDob] = useState('');
  const [year, setYear] = useState('');
  const [month, setMonth] = useState('');
  const [day, setDay] = useState('');
  const [gender, setGender] = useState('');
  const [error, setError] = useState('');

  const getSelectedIsoDate = () => {
    if (Platform.OS === 'web') return dob;
    return `${year}-${month}-${day.padStart(2, '0')}`;
  };

  const isValidCalendarDate = (iso: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  };

  const handleNext = async () => {
    const finalDob = getSelectedIsoDate();
    if (!isValidCalendarDate(finalDob)) {
      setError('Please enter your full date of birth: day, month and year.');
      return;
    }
    if (!gender) {
      setError('Please select a gender option.');
      return;
    }

    const age = calculateAge(finalDob);
    if (age < 13) {
      setError('This app is for ages 13 and over. We can\'t make an account or a personal plan for anyone under 13. Entered the wrong date? Go back and change it.');
      return;
    }

    setError('');

    const existing = (await getData(STORAGE_KEYS.USER_ANSWERS)) || {};
    const answers = {
      ...existing,
      nickname: nickname.trim(),
      date_of_birth: finalDob,
      gender,
    };
    await saveData(STORAGE_KEYS.USER_ANSWERS, answers);

    // Navigate to TeenConsentScreen for ages 13-17
    if (age >= 13 && age < 18) {
      navigation.navigate('TeenConsent');
    } else {
      navigation.navigate('HealthCheck');
    }
  };

  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>About you</Text>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <Text style={styles.label}>What should we call you? (optional)</Text>
      <TextInput
        style={styles.input}
        value={nickname}
        onChangeText={setNickname}
        placeholder="Nickname"
      />

      <Text style={styles.label}>What's your date of birth?</Text>
      {Platform.OS === 'web' ? (
        <View style={styles.webDateWrapper}>
          <input
            type="date"
            value={dob}
            max={todayIso}
            min="1920-01-01"
            onChange={(e) => setDob(e.target.value)}
            style={{
              width: '100%',
              padding: '12px',
              fontSize: '16px',
              borderRadius: '8px',
              border: '1px solid #cccccc',
              backgroundColor: '#ffffff',
              color: '#000000',
              fontFamily: 'inherit',
              boxSizing: 'border-box',
            }}
          />
        </View>
      ) : (
        <View style={styles.mobileDateRow}>
          <TextInput
            style={[styles.input, { flex: 1 }]}
            value={day}
            onChangeText={setDay}
            keyboardType="numeric"
            maxLength={2}
            placeholder="DD"
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 2 }}>
            {MONTHS.map((m) => (
              <TouchableOpacity
                key={m.val}
                style={[styles.monthChip, month === m.val && styles.selected]}
                onPress={() => setMonth(m.val)}>
                <Text style={month === m.val ? styles.selectedText : styles.text}>{m.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <TextInput
            style={[styles.input, { flex: 1.4 }]}
            value={year}
            onChangeText={setYear}
            keyboardType="numeric"
            maxLength={4}
            placeholder="YYYY"
          />
        </View>
      )}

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
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#ffffff' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 15 },
  errorText: { color: '#c93b2b', fontSize: 14, marginBottom: 10, fontWeight: '600' },
  label: { fontSize: 16, marginTop: 15, marginBottom: 8, fontWeight: '500' },
  input: { borderWidth: 1, borderColor: '#cccccc', padding: 12, borderRadius: 8, fontSize: 16 },
  webDateWrapper: { marginBottom: 10 },
  mobileDateRow: { flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 10 },
  monthChip: { padding: 10, borderWidth: 1, borderColor: '#cccccc', borderRadius: 8, marginRight: 6 },
  buttonRow: { flexDirection: 'row', gap: 10, marginTop: 5, marginBottom: 30 },
  choice: { padding: 12, borderWidth: 1, borderColor: '#cccccc', borderRadius: 8, flex: 1, alignItems: 'center' },
  selected: { backgroundColor: '#006400', borderColor: '#006400' },
  text: { color: '#000000' },
  selectedText: { color: '#ffffff', fontWeight: 'bold' },
  nextButton: { backgroundColor: '#000000', padding: 15, borderRadius: 8, alignItems: 'center' },
  nextButtonText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
});