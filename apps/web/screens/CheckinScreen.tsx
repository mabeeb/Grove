import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Alert, Platform } from 'react-native';
import { saveData } from '../utils/storage';
import { queueCheckIn, getCheckInQueue, triggerSync, isNetworkOnline, useOfflineQueue } from '../utils/offlineQueue';
import { generatePlan, CheckIn, DailyAdjustmentResult, DailyPlanItem, PlanItem as TemplatePlanItem } from '../utils/planEngine';
import { useUser } from '../utils/UserContext';

const PAIN_AREAS = [
  { id: 'shoulders', label: 'Shoulders' },
  { id: 'lower_back', label: 'Lower back' },
  { id: 'upper_back', label: 'Upper back' },
  { id: 'wrists', label: 'Wrists' },
  { id: 'knees', label: 'Knees' },
  { id: 'hips', label: 'Hips' },
  { id: 'ankles_feet', label: 'Ankles / Feet' },
  { id: 'neck', label: 'Neck' },
];

export default function CheckinScreen({ navigation }: any) {
  const { plan, answers, regeneratePlan } = useUser();
  const { pendingCounts, online } = useOfflineQueue();
  
  const [energy, setEnergy] = useState<number>(4);
  const [sleep, setSleep] = useState('good');
  const [bodyStatus, setBodyStatus] = useState('fine');
  const [painAreas, setPainAreas] = useState<string[]>([]);
  const [evaluating, setEvaluating] = useState(false);
  const [adjustmentResult, setAdjustmentResult] = useState<DailyAdjustmentResult | null>(null);
  const [showAdjustmentModal, setShowAdjustmentModal] = useState(false);

  const toggleArea = (id: string) => {
    setPainAreas((prev) => (prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]));
  };

  // Evaluate check-in locally using the offline engine
  const evaluateCheckIn = async (checkinData: CheckIn) => {
    if (!plan || !answers) return null;
    
    try {
      const { evaluate } = await import('../utils/planEngine');
      
      // Build planItems from current plan - using TemplatePlanItem which has option and note
      const planItems: TemplatePlanItem[] = plan.q?.days.flatMap(day => 
        day.items.map(item => ({ 
          id: item.id, 
          dose: item.dose,
          option: item.option,
          note: item.note
        }))
      ) || [];
      
      // Get library from planEngine (we need to import it)
      // For now, evaluate with what we have
      return evaluate(checkinData, planItems, {}); // library would be passed here
    } catch (error) {
      console.error('Check-in evaluation failed:', error);
      return null;
    }
  };

  const handleStartWorkout = async () => {
    if (bodyStatus === 'unwell') {
      Alert.alert('Rest Today', 'When you have a fever or feel unwell, skip exercise until you recover.', [
        { text: 'OK', onPress: () => navigation.navigate('Home') }
      ]);
      return;
    }

    setEvaluating(true);

    const checkinData: CheckIn = {
      skipped: false,
      body: bodyStatus as any,
      energy: energy as 1 | 2 | 3 | 4 | 5,
      go_lighter_selected: energy <= 2 || bodyStatus === 'sore' || bodyStatus === 'pain',
      areas: bodyStatus === 'pain' ? painAreas : [],
      severity: bodyStatus === 'sore' ? 'mild' : undefined,
      during_workout: false,
    };

    try {
      // For now, skip local evaluation since we don't have the library in the screen
      // In production, this would evaluate with the cached exercise library
      
      // Queue the check-in for sync
      await queueCheckIn(
        checkinData,
        plan?.plan_id || 'unknown',
        [], // planItems would come from plan
        {} // library would come from cached bundle
      );

      // Save locally (including sleep for personal history)
      await saveData('@workout_app_last_checkin', {
        date: new Date().toISOString().split('T')[0],
        energy,
        sleep,
        body: bodyStatus,
        pain_areas: bodyStatus === 'pain' ? painAreas : [],
        went_lighter: energy <= 2 || bodyStatus === 'sore' || bodyStatus === 'pain',
      });

      navigation.replace('Workout');
    } catch (error) {
      console.error('Check-in failed:', error);
      Alert.alert('Error', 'Failed to process check-in. Please try again.');
    } finally {
      setEvaluating(false);
    }
  };

  const handleConfirmAdjustments = async () => {
    setShowAdjustmentModal(false);
    setEvaluating(true);

    const checkinData: CheckIn = {
      skipped: false,
      body: bodyStatus as any,
      energy: energy as 1 | 2 | 3 | 4 | 5,
      go_lighter_selected: energy <= 2 || bodyStatus === 'sore' || bodyStatus === 'pain',
      areas: bodyStatus === 'pain' ? painAreas : [],
      severity: bodyStatus === 'sore' ? 'mild' : undefined,
      during_workout: false,
    };

    try {
      await queueCheckIn(
        checkinData,
        plan?.plan_id || 'unknown',
        [],
        {}
      );

      await saveData('@workout_app_last_checkin', {
        date: new Date().toISOString().split('T')[0],
        energy,
        sleep,
        body: bodyStatus,
        pain_areas: bodyStatus === 'pain' ? painAreas : [],
        went_lighter: energy <= 2 || bodyStatus === 'sore' || bodyStatus === 'pain',
      });

      navigation.replace('Workout');
    } catch (error) {
      console.error('Check-in failed:', error);
      Alert.alert('Error', 'Failed to process check-in. Please try again.');
    } finally {
      setEvaluating(false);
    }
  };

  const handleGoLighter = () => {
    setEnergy(prev => Math.max(1, prev - 1));
  };

  if (!online && pendingCounts.checkins > 0) {
    // Show offline indicator
  }

  return (
    <ScrollView style={styles.container}>
      {pendingCounts.checkins > 0 && (
        <View style={styles.offlineBanner}>
          <Text style={styles.offlineText}>
            📴 {pendingCounts.checkins} check-in{pendingCounts.checkins > 1 ? 's' : ''} queued for sync
          </Text>
        </View>
      )}

      <Text style={styles.title}>Daily Check-in</Text>
      <Text style={styles.subtitle}>How are you feeling today before your session?</Text>

      <Text style={styles.label}>Energy Level (1 to 5)</Text>
      <View style={styles.row}>
        {[1, 2, 3, 4, 5].map((lvl) => (
          <TouchableOpacity
            key={lvl}
            style={[styles.subChoice, energy === lvl && styles.selected]}
            onPress={() => setEnergy(lvl)}>
            <Text style={energy === lvl ? styles.selectedText : styles.text}>{lvl}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {energy <= 2 && (
        <Text style={styles.noticeText}>Low energy: Today's sets will be reduced ("Go lighter").</Text>
      )}

      <Text style={styles.label}>How did you sleep? (For personal history only)</Text>
      <View style={styles.row}>
        {['poor', 'ok', 'good'].map((s) => (
          <TouchableOpacity
            key={s}
            style={[styles.subChoice, sleep === s && styles.selected]}
            onPress={() => setSleep(s)}>
            <Text style={sleep === s ? styles.selectedText : styles.text} suppressHighlighting={true}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>How does your body feel?</Text>
      <View style={styles.col}>
        {[
          { id: 'fine', label: 'Feeling fine and ready' },
          { id: 'sore', label: 'Mild muscle soreness (Go lighter)' },
          { id: 'pain', label: 'Something hurts or feels wrong' },
          { id: 'unwell', label: 'Feeling unwell / fever (Rest today)' },
        ].map((item) => (
          <TouchableOpacity
            key={item.id}
            style={[styles.choice, bodyStatus === item.id && styles.selected]}
            onPress={() => setBodyStatus(item.id)}>
            <Text style={bodyStatus === item.id ? styles.selectedText : styles.text}>{item.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {bodyStatus === 'pain' && (
        <View style={{ marginTop: 15 }}>
          <Text style={styles.label}>Where does it hurt? (exercises loading these areas will be skipped)</Text>
          <View style={styles.chipWrap}>
            {PAIN_AREAS.map((area) => {
              const active = painAreas.includes(area.id);
              return (
                <TouchableOpacity
                  key={area.id}
                  style={[styles.chip, active && styles.selected]}
                  onPress={() => toggleArea(area.id)}>
                  <Text style={active ? styles.selectedText : styles.text}>{area.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      <TouchableOpacity style={styles.nextButton} onPress={handleStartWorkout} disabled={evaluating}>
        <Text style={styles.nextButtonText}>
          {bodyStatus === 'unwell' ? 'Take a Rest Day' : evaluating ? 'Processing...' : "Start Today's Workout"}
        </Text>
      </TouchableOpacity>

      <View style={{ height: 40 }} />
    </ScrollView>
  );

  // Adjustment modal
  const renderAdjustmentModal = () => {
    if (!showAdjustmentModal || !adjustmentResult) return null;

    const actions = adjustmentResult.actions;
    const needsReplacement = actions.some(a => a.action !== 'keep_as_planned');
    const goLighterOffered = adjustmentResult.offer_go_lighter;

    return (
      <View style={styles.modalOverlay}>
        <View style={styles.modal}>
          <Text style={styles.modalTitle}>Check-in Adjustments</Text>
          
          {goLighterOffered && !adjustmentResult.go_lighter_selected && (
            <View style={styles.modalSection}>
              <Text style={styles.modalLabel}>Low energy detected</Text>
              <Text style={styles.modalText}>
                You can reduce today's intensity with "Go lighter" - fewer sets, easier versions.
              </Text>
              <TouchableOpacity style={styles.modalButton} onPress={handleGoLighter}>
                <Text style={styles.modalButtonText}>Go Lighter Today</Text>
              </TouchableOpacity>
            </View>
          )}

          {needsReplacement && (
            <View style={styles.modalSection}>
              <Text style={styles.modalLabel}>Some exercises need changes</Text>
              <Text style={styles.modalText}>
                {actions.filter(a => a.action === 'replace_or_drop').length} exercise(s) will be replaced or removed based on your check-in.
              </Text>
              {actions
                .filter(a => a.action === 'replace_or_drop')
                .map((action, i) => (
                  <Text key={i} style={styles.modalItem}>
                    • {action.affected_areas?.join(', ')}: {action.replacement_requirements?.join(', ')}
                  </Text>
                ))}
            </View>
          )}

          {adjustmentResult.professional_advice && (
            <View style={styles.modalSection}>
              <Text style={styles.modalLabel}>Medical Advice</Text>
              <Text style={styles.modalText}>{adjustmentResult.professional_advice}</Text>
            </View>
          )}

          <TouchableOpacity style={styles.modalConfirmButton} onPress={handleConfirmAdjustments}>
            <Text style={styles.modalConfirmButtonText}>Continue with Adjustments</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // Return the modal alongside the main view
  return (
    <>
      <ScrollView style={styles.container}>
        {pendingCounts.checkins > 0 && (
          <View style={styles.offlineBanner}>
            <Text style={styles.offlineText}>
              📴 {pendingCounts.checkins} check-in{pendingCounts.checkins > 1 ? 's' : ''} queued for sync
            </Text>
          </View>
        )}

        <Text style={styles.title}>Daily Check-in</Text>
        <Text style={styles.subtitle}>How are you feeling today before your session?</Text>

        <Text style={styles.label}>Energy Level (1 to 5)</Text>
        <View style={styles.row}>
          {[1, 2, 3, 4, 5].map((lvl) => (
            <TouchableOpacity
              key={lvl}
              style={[styles.subChoice, energy === lvl && styles.selected]}
              onPress={() => setEnergy(lvl)}>
              <Text style={energy === lvl ? styles.selectedText : styles.text}>{lvl}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {energy <= 2 && (
          <Text style={styles.noticeText}>Low energy: Today's sets will be reduced ("Go lighter").</Text>
        )}

        <Text style={styles.label}>How did you sleep? (For personal history only)</Text>
        <View style={styles.row}>
          {['poor', 'ok', 'good'].map((s) => (
            <TouchableOpacity
              key={s}
              style={[styles.subChoice, sleep === s && styles.selected]}
              onPress={() => setSleep(s)}>
              <Text style={sleep === s ? styles.selectedText : styles.text} suppressHighlighting={true}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>How does your body feel?</Text>
        <View style={styles.col}>
          {[
            { id: 'fine', label: 'Feeling fine and ready' },
            { id: 'sore', label: 'Mild muscle soreness (Go lighter)' },
            { id: 'pain', label: 'Something hurts or feels wrong' },
            { id: 'unwell', label: 'Feeling unwell / fever (Rest today)' },
          ].map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[styles.choice, bodyStatus === item.id && styles.selected]}
              onPress={() => setBodyStatus(item.id)}>
              <Text style={bodyStatus === item.id ? styles.selectedText : styles.text}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {bodyStatus === 'pain' && (
          <View style={{ marginTop: 15 }}>
            <Text style={styles.label}>Where does it hurt? (exercises loading these areas will be skipped)</Text>
            <View style={styles.chipWrap}>
              {PAIN_AREAS.map((area) => {
                const active = painAreas.includes(area.id);
                return (
                  <TouchableOpacity
                    key={area.id}
                    style={[styles.chip, active && styles.selected]}
                    onPress={() => toggleArea(area.id)}>
                    <Text style={active ? styles.selectedText : styles.text}>{area.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        <TouchableOpacity style={styles.nextButton} onPress={handleStartWorkout} disabled={evaluating}>
          <Text style={styles.nextButtonText}>
            {bodyStatus === 'unwell' ? 'Take a Rest Day' : evaluating ? 'Processing...' : "Start Today's Workout"}
          </Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
      {renderAdjustmentModal()}
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#ffffff' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 5 },
  subtitle: { fontSize: 14, color: '#666666', marginBottom: 20 },
  label: { fontSize: 16, marginTop: 20, marginBottom: 10, fontWeight: '500' },
  row: { flexDirection: 'row', gap: 10 },
  col: { gap: 10 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 12, borderWidth: 1, borderColor: '#cccccc', borderRadius: 20 },
  subChoice: { padding: 12, borderWidth: 1, borderColor: '#cccccc', borderRadius: 8, flex: 1, alignItems: 'center' },
  choice: { padding: 12, borderWidth: 1, borderColor: '#cccccc', borderRadius: 8, alignItems: 'center' },
  selected: { backgroundColor: '#006400', borderColor: '#006400' },
  text: { color: '#000000' },
  selectedText: { color: '#ffffff', fontWeight: 'bold' },
  noticeText: { color: '#137333', fontSize: 13, marginTop: 6, fontWeight: '500' },
  nextButton: { backgroundColor: '#000000', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 30 },
  nextButtonText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
  offlineBanner: {
    backgroundColor: '#fff3e0',
    padding: 10,
    borderRadius: 8,
    marginBottom: 15,
    borderLeftWidth: 4,
    borderLeftColor: '#ff9800',
  },
  offlineText: { color: '#e65100', fontSize: 13, fontWeight: '500' },
  // Modal styles
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modal: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    maxWidth: 400,
    width: '100%',
    maxHeight: '80%',
  },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 16, color: '#006400' },
  modalSection: { marginBottom: 16 },
  modalLabel: { fontSize: 16, fontWeight: 'bold', marginBottom: 8, color: '#333' },
  modalText: { fontSize: 14, color: '#555', marginBottom: 12, lineHeight: 20 },
  modalItem: { fontSize: 13, color: '#666', marginTop: 4 },
  modalButton: {
    backgroundColor: '#ff9800',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  modalButtonText: { color: '#ffffff', fontWeight: 'bold' },
  modalConfirmButton: {
    backgroundColor: '#006400',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  modalConfirmButtonText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
});