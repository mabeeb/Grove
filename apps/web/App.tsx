import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity } from 'react-native';
import OnboardingScreen from './screens/OnboardingScreen';
import HealthCheckScreen from './screens/HealthCheckScreen';
import StartingPointScreen from './screens/StartingPointScreen';
import YourGoalScreen from './screens/YourGoalScreen';
import WhereAndWhenScreen from './screens/WhereAndWhenScreen';
import DailyHabitsScreen from './screens/DailyHabitsScreen';
import CheckinScreen from './screens/CheckinScreen';
import WorkoutScreen from './screens/WorkoutScreen';
import LibraryScreen from './screens/LibraryScreen';
import ExerciseDetailScreen from './screens/ExerciseDetailScreen';
import { getData, STORAGE_KEYS } from './utils/storage';
import { generatePlan } from './utils/planEngine';

function HomeScreen({ navigation }: any) {
  const [plan, setPlan] = useState<any>(null);
  const [nickname, setNickname] = useState('');

  const loadUserPlan = async () => {
    const answers = await getData(STORAGE_KEYS.USER_ANSWERS);
    if (answers) {
      setNickname(answers.nickname || 'Friend');
      const generated = generatePlan(answers);
      setPlan(generated);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadUserPlan();
    });
    return unsubscribe;
  }, [navigation]);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.headerTitle}>Workout App (Nigeria)</Text>

      {plan ? (
        <View style={styles.planCard}>
          <Text style={styles.welcome}>Welcome back, {nickname}!</Text>
          <Text style={styles.planHeader}>Your Personalized Weekly Plan</Text>
          
          <View style={styles.badgeRow}>
            <View style={styles.badge}><Text style={styles.badgeText}>{plan.family}</Text></View>
            <View style={styles.badge}><Text style={styles.badgeText}>{plan.level} Level</Text></View>
            <View style={styles.badge}><Text style={styles.badgeText}>{plan.days} Days / wk</Text></View>
          </View>

          <Text style={styles.summaryText}>{plan.summary}</Text>

          {/* Start Daily Check-in & Workout Button */}
          <TouchableOpacity 
            style={styles.startButton} 
            onPress={() => navigation.navigate('Checkin')}>
            <Text style={styles.startButtonText}>Start Today's Check-in & Workout</Text>
          </TouchableOpacity>

          {/* Exercise Library Button */}
          <TouchableOpacity 
            style={styles.libraryButton} 
            onPress={() => navigation.navigate('Library')}>
            <Text style={styles.libraryButtonText}>Browse Exercise Library</Text>
          </TouchableOpacity>

          <Text style={styles.sectionTitle}>This Week's Sessions:</Text>
          {plan.sessions.map((session: string, index: number) => (
            <View key={index} style={styles.sessionRow}>
              <Text style={styles.sessionText}>Day {index + 1}: {session}</Text>
              <Text style={styles.sessionTime}>({plan.minutes} mins)</Text>
            </View>
          ))}

          <TouchableOpacity 
            style={styles.retakeButton} 
            onPress={() => navigation.navigate('Onboarding')}>
            <Text style={styles.retakeButtonText}>Retake Questionnaire</Text>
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
            <Text style={styles.libraryButtonText}>Browse Exercise Library</Text>
          </TouchableOpacity>
        </View>
      )}

      <StatusBar style="auto" />
    </ScrollView>
  );
}

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Home">
        <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'Today' }} />
        <Stack.Screen name="Onboarding" component={OnboardingScreen} options={{ title: 'About You' }} />
        <Stack.Screen name="HealthCheck" component={HealthCheckScreen} options={{ title: 'Health Check' }} />
        <Stack.Screen name="StartingPoint" component={StartingPointScreen} options={{ title: 'Starting Point' }} />
        <Stack.Screen name="YourGoal" component={YourGoalScreen} options={{ title: 'Your Goal' }} />
        <Stack.Screen name="WhereAndWhen" component={WhereAndWhenScreen} options={{ title: 'Where & When' }} />
        <Stack.Screen name="DailyHabits" component={DailyHabitsScreen} options={{ title: 'Daily Habits' }} />
        <Stack.Screen name="Checkin" component={CheckinScreen} options={{ title: 'Daily Check-in' }} />
        <Stack.Screen name="Workout" component={WorkoutScreen} options={{ title: 'Workout Session' }} />
        <Stack.Screen name="Library" component={LibraryScreen} options={{ title: 'Exercise Library' }} />
        <Stack.Screen name="ExerciseDetail" component={ExerciseDetailScreen} options={{ title: 'Exercise Details' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: '#f5f5f5', padding: 20, alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#006400', marginBottom: 15 },
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 100 },
  text: { fontSize: 16, marginBottom: 20, color: '#666' },
  planCard: { width: '100%', maxWidth: 600, backgroundColor: '#ffffff', borderRadius: 12, padding: 20, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 5, elevation: 3 },
  welcome: { fontSize: 22, fontWeight: 'bold', marginBottom: 5 },
  planHeader: { fontSize: 18, color: '#444', marginBottom: 15 },
  badgeRow: { flexDirection: 'row', gap: 8, marginBottom: 15, flexWrap: 'wrap' },
  badge: { backgroundColor: '#e6f4ea', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20 },
  badgeText: { color: '#137333', fontWeight: '600', fontSize: 12 },
  summaryText: { fontSize: 15, color: '#333', marginBottom: 20, lineHeight: 22 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', marginTop: 10, marginBottom: 10 },
  sessionRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#eee' },
  sessionText: { fontSize: 15, fontWeight: '500' },
  sessionTime: { fontSize: 15, color: '#666' },
  startButton: { backgroundColor: '#006400', paddingVertical: 15, paddingHorizontal: 25, borderRadius: 8, alignItems: 'center', marginBottom: 12 },
  startButtonText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
  libraryButton: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#006400', paddingVertical: 14, paddingHorizontal: 25, borderRadius: 8, alignItems: 'center', marginBottom: 20 },
  libraryButtonText: { color: '#006400', fontSize: 16, fontWeight: 'bold' },
  retakeButton: { marginTop: 25, borderWidth: 1, borderColor: '#006400', padding: 12, borderRadius: 8, alignItems: 'center' },
  retakeButtonText: { color: '#006400', fontWeight: 'bold', fontSize: 14 }
});