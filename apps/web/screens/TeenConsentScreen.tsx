import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Alert, Platform } from 'react-native';
import { saveData, getData, STORAGE_KEYS } from '../utils/storage';

export default function TeenConsentScreen({ navigation }: any) {
  const [consentGiven, setConsentGiven] = useState(false);
  const [guardianName, setGuardianName] = useState('');
  const [guardianEmail, setGuardianEmail] = useState('');
  const [error, setError] = useState('');

  const handleContinue = async () => {
    if (!consentGiven) {
      setError('Parent or guardian consent is required to create an account for ages 13–17.');
      return;
    }
    if (!guardianName.trim()) {
      setError('Please enter the guardian\'s name.');
      return;
    }
    if (!guardianEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guardianEmail)) {
      setError('Please enter a valid guardian email address.');
      return;
    }

    setError('');

    const existing = (await getData(STORAGE_KEYS.USER_ANSWERS)) || {};
    const answers = {
      ...existing,
      teen_consent: {
        given: true,
        guardian_name: guardianName.trim(),
        guardian_email: guardianEmail.trim(),
        consent_date: new Date().toISOString().split('T')[0],
      },
    };
    await saveData(STORAGE_KEYS.USER_ANSWERS, answers);
    navigation.navigate('HealthCheck');
  };

  const handleSkipSync = async () => {
    // Allow the user to use the app without syncing data to the server
    const existing = (await getData(STORAGE_KEYS.USER_ANSWERS)) || {};
    const answers = {
      ...existing,
      teen_consent: {
        given: false,
        sync_allowed: false,
      },
    };
    await saveData(STORAGE_KEYS.USER_ANSWERS, answers);
    navigation.navigate('HealthCheck');
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Parent or Guardian Consent</Text>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <View style={styles.infoBox}>
        <Text style={styles.infoText}>
          You are under 18. Under Nigerian data protection law, we need permission from a parent
          or guardian before we can sync your account data to our servers.
        </Text>
      </View>

      <View style={styles.infoBox}>
        <Text style={styles.infoText}>
          <Text style={styles.bold}>What this means:</Text> Your workout plans, check-ins, and progress
          will stay on this device unless you and your guardian agree to let us store a copy
          on our secure servers. The app works fully offline either way.
        </Text>
      </View>

      <Text style={styles.label}>I am a parent or guardian, and I consent to my teen\'s data being synced</Text>
      <TouchableOpacity
        style={[styles.consentButton, consentGiven && styles.consentSelected]}
        onPress={() => setConsentGiven(!consentGiven)}>
        <Text style={consentGiven ? styles.consentSelectedText : styles.consentText}>
          {consentGiven ? '✓ Consent given' : 'Tap to give consent'}
        </Text>
      </TouchableOpacity>

      {consentGiven && (
        <View style={styles.guardianFields}>
          <Text style={styles.label}>Guardian\'s full name</Text>
          <TextInput
            style={styles.input}
            value={guardianName}
            onChangeText={setGuardianName}
            placeholder="e.g. Jane Doe"
          />

          <Text style={styles.label}>Guardian\'s email (for consent record)</Text>
          <TextInput
            style={styles.input}
            value={guardianEmail}
            onChangeText={setGuardianEmail}
            placeholder="e.g. guardian@email.com"
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>
      )}

      <TouchableOpacity style={styles.nextButton} onPress={handleContinue}>
        <Text style={styles.nextButtonText}>Continue</Text>
      </TouchableOpacity>

      <Text style={styles.skipText}>Don't want to sync data?</Text>
      <TouchableOpacity style={styles.skipButton} onPress={handleSkipSync}>
        <Text style={styles.skipButtonText}>Use app offline only</Text>
      </TouchableOpacity>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

// Need to import TextInput
import { TextInput } from 'react-native';

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#ffffff' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 15 },
  errorText: { color: '#c93b2b', fontSize: 14, marginBottom: 10, fontWeight: '600' },
  infoBox: {
    backgroundColor: '#f5f5f5',
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
  },
  infoText: { fontSize: 15, lineHeight: 22, color: '#333333' },
  bold: { fontWeight: 'bold' },
  label: { fontSize: 16, marginTop: 15, marginBottom: 8, fontWeight: '500' },
  consentButton: {
    padding: 15,
    borderWidth: 2,
    borderColor: '#cccccc',
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  consentSelected: {
    backgroundColor: '#e8f5e9',
    borderColor: '#006400',
  },
  consentText: { color: '#000000', fontSize: 16 },
  consentSelectedText: { color: '#006400', fontSize: 16, fontWeight: 'bold' },
  guardianFields: { marginTop: 15 },
  input: { borderWidth: 1, borderColor: '#cccccc', padding: 12, borderRadius: 8, fontSize: 16 },
  nextButton: { backgroundColor: '#000000', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 20 },
  nextButtonText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
  skipText: { textAlign: 'center', marginTop: 20, color: '#666666' },
  skipButton: { padding: 10 },
  skipButtonText: { color: '#006400', fontSize: 15, fontWeight: '500', textDecorationLine: 'underline' },
});