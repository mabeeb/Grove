import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Alert, Platform } from 'react-native';
import { saveData, getData, STORAGE_KEYS } from '../utils/storage';
import { light, radius, type } from '../theme';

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

// UI 2.0 colours and shapes only: the wording here waits for the legal review, so it is unchanged.
const c = light;
const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: c.bg },
  title: { ...type.title, color: c.text, marginBottom: 15 },
  errorText: { ...type.bodySmall, color: c.danger, marginBottom: 10, fontWeight: '600' },
  infoBox: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, padding: 16, borderRadius: radius.lg, marginBottom: 12 },
  infoText: { ...type.bodySmall, color: c.text },
  bold: { fontWeight: '700' },
  label: { ...type.subheading, color: c.text, marginTop: 15, marginBottom: 8 },
  consentButton: { minHeight: 56, padding: 15, borderWidth: 2, borderColor: c.line, borderRadius: radius.lg, alignItems: 'center',
    justifyContent: 'center', backgroundColor: c.surface },
  consentSelected: { backgroundColor: c.primarySoft, borderColor: c.primary },
  consentText: { ...type.body, color: c.text },
  consentSelectedText: { ...type.body, color: c.primaryText, fontWeight: '700' },
  guardianFields: { marginTop: 15 },
  input: { ...type.body, borderWidth: 1.5, borderColor: c.lineStrong, backgroundColor: c.surface, paddingHorizontal: 14, height: 52,
    borderRadius: radius.sm, color: c.text },
  nextButton: { backgroundColor: c.primary, minHeight: 56, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', marginTop: 20 },
  nextButtonText: { ...type.subheading, color: c.onPrimary },
  skipText: { ...type.note, textAlign: 'center', marginTop: 20, color: c.text3 },
  skipButton: { minHeight: 44, justifyContent: 'center', padding: 10 },
  skipButtonText: { ...type.bodySmall, color: c.primaryText, fontWeight: '600', textDecorationLine: 'underline', textAlign: 'center' },
});
