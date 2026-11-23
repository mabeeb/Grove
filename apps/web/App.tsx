import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import OnboardingScreen from './screens/OnboardingScreen';
import TeenConsentScreen from './screens/TeenConsentScreen';
import HealthCheckScreen from './screens/HealthCheckScreen';
import StartingPointScreen from './screens/StartingPointScreen';
import YourGoalScreen from './screens/YourGoalScreen';
import WhereAndWhenScreen from './screens/WhereAndWhenScreen';
import DailyHabitsScreen from './screens/DailyHabitsScreen';
import CheckinScreen from './screens/CheckinScreen';
import WorkoutScreen from './screens/WorkoutScreen';
import LibraryScreen from './screens/LibraryScreen';
import ExerciseDetailScreen from './screens/ExerciseDetailScreen';
import FocusWorkoutScreen from './screens/FocusWorkoutScreen';
import CommitScreen from './screens/CommitScreen';
import { StreakCard } from './components/StreakCard';
import { UserProvider, useUser } from './utils/UserContext';
import type { UserAnswers } from './utils/planEngine';

function HomeScreen({ navigation }: any) {
  const { plan, loading, answers, saveAnswers, regeneratePlan, clearError } = useUser();
  const planResult = plan;

  const handleDoctorClearance = async () => {
    if (!answers) return;
    const updated: UserAnswers = { ...answers, cleared_by_doctor: true };
    await saveAnswers(updated);
    await regeneratePlan(updated);
  };

  const handleSwitchFocusAlternative = async (nextMode?: 'general' | 'balanced' | 'focused', nextArea?: string[]) => {
    if (!answers) return;
    const updated: UserAnswers = { ...answers };
    if (nextMode) updated.focus_mode = nextMode;
    if (nextArea) updated.focus_area = nextArea;
    await saveAnswers(updated);
    await regeneratePlan(updated);
  };

  // Refresh the streak each time Home comes back into view (after a workout or a check-in).
  const [refreshKey, setRefreshKey] = useState(0);
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => setRefreshKey((k) => k + 1));
    return unsubscribe;
  }, [navigation]);
  const trainingDays = (planResult?.schedule || []).map((d: any) => d.weekday);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.headerTitle}>Workout App (Nigeria)</Text>

      {loading ? (
        <ActivityIndicator size="large" color="#006400" style={{ marginTop: 80 }} />
      ) : planResult && planResult.status === 'plan' ? (
        <>
        <StreakCard name={answers?.nickname} trainingDays={trainingDays} refreshKey={refreshKey} />
        <View style={styles.planCard}>
          <Text style={styles.welcome}>Welcome back, {answers?.nickname || 'Friend'}!</Text>
          <Text style={styles.planHeader}>Your Personalized Weekly Plan</Text>

          <View style={styles.badgeRow}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{planResult.family}</Text>
            </View>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{({ g: 'Gentle', m: 'Moderate', c: 'Challenging' } as Record<string, string>)[String(planResult.level)] || planResult.level} level</Text>
            </View>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{planResult.days} Days / wk</Text>
            </View>
            {planResult.focus_mode && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>Mode: {planResult.focus_mode.replace('_', ' ')}</Text>
              </View>
            )}
          </View>

          <Text style={styles.summaryText}>
            {planResult.why?.join(' · ') || planResult.notes?.[0] || 'Your personalized plan is ready.'}
          </Text>

          <TouchableOpacity
            style={styles.startButton}
            onPress={() => navigation.navigate('Checkin')}>
            <Text style={styles.startButtonText}>Start Today's Check-in & Workout</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.libraryButton}
            onPress={() => navigation.navigate('Library')}>
            <Text style={styles.libraryButtonText}>Browse Exercise Library (58)</Text>
          </TouchableOpacity>

          <Text style={styles.sectionTitle}>This Week's Sessions:</Text>
          {planResult.schedule?.map((day: any, index: number) => (
            <View key={index} style={styles.sessionBlock}>
              <View style={styles.sessionRow}>
                <Text style={styles.sessionText}>
                  {day.weekday}: {day.name} {day.circuit ? '(Circuit)' : ''}
                </Text>
                <Text style={styles.sessionTime}>({day.minutes} mins)</Text>
              </View>
              {day.items && day.items.length > 0 && (
                <Text style={styles.sessionItems}>
                  {day.items.map((i: any) => `${i.name} (${i.dose_text})`).join(' • ')}
                </Text>
              )}
            </View>
          ))}

          {planResult.notes && planResult.notes.length > 0 && (
            <View style={styles.notesBox}>
              <Text style={styles.notesTitle}>Plan & Safety Notes:</Text>
              {planResult.notes.map((n: string, idx: number) => (
                <Text key={idx} style={styles.noteItem}>
                  • {n}
                </Text>
              ))}
            </View>
          )}

          <TouchableOpacity
            style={styles.retakeButton}
            onPress={() => navigation.navigate('Onboarding')}>
            <Text style={styles.retakeButtonText}>Retake Questionnaire</Text>
          </TouchableOpacity>
        </View>
        </>
      ) : planResult && planResult.status === 'focus_unavailable' ? (
        <View style={styles.planCard}>
          <Text style={styles.welcome}>Hello, {answers?.nickname || 'Friend'}</Text>
          <View style={styles.focusBox}>
            <Text style={styles.focusTitle}>Focused-Only Plan Unavailable</Text>
            <Text style={styles.gateMessage}>{planResult.message}</Text>

            {planResult.reasons && planResult.reasons.length > 0 && (
              <View style={{ marginTop: 10 }}>
                <Text style={styles.subLabel}>Why:</Text>
                {planResult.reasons.map((r: string, i: number) => (
                  <Text key={i} style={styles.noteItem}>• {r}</Text>
                ))}
              </View>
            )}

            {planResult.alternatives && planResult.alternatives.length > 0 && (
              <View style={{ marginTop: 12 }}>
                <Text style={styles.subLabel}>Safe alternatives:</Text>
                {planResult.alternatives.map((alt: any, i: number) => (
                  <TouchableOpacity
                    key={i}
                    style={styles.altButton}
                    onPress={() => handleSwitchFocusAlternative(alt.focus_mode, alt.focus_area)}>
                    <Text style={styles.altButtonText}>{alt.label || String(alt)}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          <TouchableOpacity
            style={styles.retakeButton}
            onPress={() => navigation.navigate('YourGoal')}>
            <Text style={styles.retakeButtonText}>Change Goal or Focus Areas</Text>
          </TouchableOpacity>
        </View>
      ) : planResult ? (
        <View style={styles.planCard}>
          <Text style={styles.welcome}>Hello, {answers?.nickname || 'Friend'}</Text>
          <View style={styles.gateBox}>
            <Text style={styles.gateTitle}>Plan Locked ({planResult.status.replace(/_/g, ' ')})</Text>
            <Text style={styles.gateMessage}>{planResult.message}</Text>

            {planResult.status === 'see_doctor' && (
              <TouchableOpacity
                style={[styles.startButton, { marginTop: 14, marginBottom: 0 }]}
                onPress={handleDoctorClearance}>
                <Text style={styles.startButtonText}>My doctor has cleared me</Text>
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={styles.libraryButton}
            onPress={() => navigation.navigate('Library')}>
            <Text style={styles.libraryButtonText}>Browse Exercise Library (58)</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.retakeButton}
            onPress={() => navigation.navigate('Onboarding')}>
            <Text style={styles.retakeButtonText}>Update Questionnaire Answers</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.centerBox}>
          <Text style={styles.text}>No active plan found.</Text>
          <TouchableOpacity
            style={styles.startButton}
            onPress={() => navigation.navigate('Onboarding')}>
            <Text style={styles.startButtonText}>Start Onboarding Questionnaire</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.libraryButton, { marginTop: 10 }]}
            onPress={() => navigation.navigate('Library')}>
            <Text style={styles.libraryButtonText}>Browse Exercise Library (58)</Text>
          </TouchableOpacity>
        </View>
      )}

      <StatusBar style="auto" />
    </ScrollView>
  );
}

const Stack = createNativeStackNavigator();

export default function App() {
  // Every screen that calls useUser() (Home, Check-in, the offline queue) must sit inside
  // UserProvider, or it throws "useUser must be used within a UserProvider" and the page is blank.
  return (
    <UserProvider>
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Home">
        <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'Today' }} />
        {/* The guided screens draw their own top bar (back arrow and progress), so no header. */}
        <Stack.Screen name="Onboarding" component={OnboardingScreen} options={{ title: 'About You', headerShown: false }} />
        <Stack.Screen name="TeenConsent" component={TeenConsentScreen} options={{ title: 'Parent/Guardian Consent' }} />
        <Stack.Screen name="HealthCheck" component={HealthCheckScreen} options={{ title: 'Health Check', headerShown: false }} />
        <Stack.Screen name="StartingPoint" component={StartingPointScreen} options={{ title: 'Starting Point', headerShown: false }} />
        <Stack.Screen name="YourGoal" component={YourGoalScreen} options={{ title: 'Your Goal', headerShown: false }} />
        <Stack.Screen name="WhereAndWhen" component={WhereAndWhenScreen} options={{ title: 'Where & When', headerShown: false }} />
        <Stack.Screen name="DailyHabits" component={DailyHabitsScreen} options={{ title: 'Daily Habits', headerShown: false }} />
        <Stack.Screen name="Commit" component={CommitScreen} options={{ title: 'Your Plan', headerShown: false }} />
        <Stack.Screen name="Checkin" component={CheckinScreen} options={{ title: 'Daily Check-in' }} />
        <Stack.Screen name="Workout" component={WorkoutScreen} options={{ title: 'Workout Session' }} />
        <Stack.Screen name="Library" component={LibraryScreen} options={{ title: 'Exercise Library' }} />
        <Stack.Screen name="ExerciseDetail" component={ExerciseDetailScreen} options={{ title: 'Exercise Details' }} />
        <Stack.Screen name="FocusWorkout" component={FocusWorkoutScreen} options={{ title: 'Focus Workout' }} />
      </Stack.Navigator>
    </NavigationContainer>
    </UserProvider>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: '#f5f5f5', padding: 20, alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#006400', marginBottom: 15 },
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 100 },
  text: { fontSize: 16, marginBottom: 20, color: '#666' },
  planCard: {
    width: '100%',
    maxWidth: 600,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
  },
  welcome: { fontSize: 22, fontWeight: 'bold', marginBottom: 5 },
  planHeader: { fontSize: 18, color: '#444', marginBottom: 15 },
  badgeRow: { flexDirection: 'row', gap: 8, marginBottom: 15, flexWrap: 'wrap' },
  badge: { backgroundColor: '#e6f4ea', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20 },
  badgeText: { color: '#137333', fontWeight: '600', fontSize: 12 },
  summaryText: { fontSize: 15, color: '#333', marginBottom: 20, lineHeight: 22 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', marginTop: 10, marginBottom: 10 },
  sessionBlock: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#eee' },
  sessionRow: { flexDirection: 'row', justifyContent: 'space-between' },
  sessionText: { fontSize: 15, fontWeight: '600', color: '#222' },
  sessionTime: { fontSize: 15, color: '#666' },
  sessionItems: { fontSize: 13, color: '#555', marginTop: 4, lineHeight: 18 },
  notesBox: { backgroundColor: '#f8faf8', padding: 12, borderRadius: 8, marginTop: 15 },
  notesTitle: { fontSize: 14, fontWeight: 'bold', color: '#006400', marginBottom: 6 },
  noteItem: { fontSize: 13, color: '#333', lineHeight: 19, marginBottom: 4 },
  gateBox: {
    backgroundColor: '#fdf2f2',
    borderWidth: 1,
    borderColor: '#f5c2c2',
    borderRadius: 8,
    padding: 15,
    marginVertical: 15,
  },
  gateTitle: { fontSize: 16, fontWeight: 'bold', color: '#c93b2b', marginBottom: 6 },
  focusBox: {
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#fcd34d',
    borderRadius: 8,
    padding: 15,
    marginVertical: 15,
  },
  focusTitle: { fontSize: 16, fontWeight: 'bold', color: '#92400e', marginBottom: 6 },
  subLabel: { fontSize: 13, fontWeight: 'bold', color: '#333', marginBottom: 4 },
  altButton: {
    backgroundColor: '#006400',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 6,
    marginTop: 8,
  },
  altButtonText: { color: '#ffffff', fontWeight: '600', fontSize: 13 },
  gateMessage: { fontSize: 14, color: '#444', lineHeight: 20 },
  startButton: {
    backgroundColor: '#006400',
    paddingVertical: 15,
    paddingHorizontal: 25,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  startButtonText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
  libraryButton: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#006400',
    paddingVertical: 14,
    paddingHorizontal: 25,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 20,
  },
  libraryButtonText: { color: '#006400', fontSize: 16, fontWeight: 'bold' },
  retakeButton: {
    marginTop: 20,
    borderWidth: 1,
    borderColor: '#006400',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  retakeButtonText: { color: '#006400', fontWeight: 'bold', fontSize: 14 },
});