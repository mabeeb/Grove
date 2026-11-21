import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView } from 'react-native';
import { saveData, getData, STORAGE_KEYS } from '../utils/storage';

const GOAL_OPTIONS = [
  { id: 'health', label: 'Feel healthier overall' },
  { id: 'strength', label: 'Build strength' },
  { id: 'shape_area', label: 'Shape a specific area' },
  { id: 'stamina', label: 'Improve stamina' },
  { id: 'body_fat', label: 'Lose body fat' },
  { id: 'stiffness', label: 'Loosen up stiffness' },
];

const AREA_OPTIONS = [
  { id: 'arms', label: 'Arms' },
  { id: 'chest', label: 'Chest' },
  { id: 'core', label: 'Core' },
  { id: 'glutes', label: 'Glutes' },
  { id: 'legs', label: 'Legs' },
  { id: 'upper_body', label: 'Upper body' },
  { id: 'no_preference', label: 'No preference' },
];

const FOCUS_MODES = [
  {
    id: 'general',
    label: 'General full-body',
    desc: 'Whole-body balance with no focus bias.',
  },
  {
    id: 'balanced',
    label: 'Balanced full-body with focus priority',
    desc: 'Keeps full-body coverage while prioritizing your selected areas.',
  },
  {
    id: 'focused',
    label: 'Focused (with whole-body base)',
    desc: 'Focuses most strength moves on your chosen area while keeping a small whole-body base across all muscle groups.',
  },
];

export function normalizeFocusAreas(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    const valid = raw.filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
    if (valid.includes('no_preference')) return ['no_preference'];
    return Array.from(new Set(valid));
  }
  if (typeof raw === 'string' && raw.trim().length > 0) {
    return [raw.trim()];
  }
  return [];
}

export default function YourGoalScreen({ navigation }: any) {
  const [goals, setGoals] = useState<string[]>([]);
  const [focusAreas, setFocusAreas] = useState<string[]>([]);
  const [focusMode, setFocusMode] = useState<string>('balanced');

  useEffect(() => {
    let active = true;
    (async () => {
      const existing = await getData(STORAGE_KEYS.USER_ANSWERS);
      if (!active || !existing) return;
      if (Array.isArray(existing.goals)) {
        setGoals(existing.goals.slice(0, 2));
      }
      const normalizedAreas = normalizeFocusAreas(existing.focus_area);
      if (normalizedAreas.length > 0) {
        setFocusAreas(normalizedAreas);
      }
      if (existing.focus_mode === 'focused' || existing.focus_mode === 'focused_only') {
        setFocusMode('focused');
      } else if (existing.focus_mode === 'general' || existing.focus_mode === 'balanced') {
        setFocusMode(existing.focus_mode);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const toggleGoal = (id: string) => {
    if (goals.includes(id)) {
      const nextGoals = goals.filter((g) => g !== id);
      setGoals(nextGoals);
      if (id === 'shape_area') {
        setFocusAreas([]);
        setFocusMode('balanced');
      }
    } else {
      if (goals.length >= 2) {
        alert('You can pick up to 2 goals. Remove one first to change.');
        return;
      }
      setGoals([...goals, id]);
    }
  };

  const toggleFocusArea = (id: string) => {
    if (id === 'no_preference') {
      setFocusAreas((prev) => (prev.includes('no_preference') ? [] : ['no_preference']));
      return;
    }
    setFocusAreas((prev) => {
      const withoutNoPref = prev.filter((a) => a !== 'no_preference');
      return withoutNoPref.includes(id)
        ? withoutNoPref.filter((a) => a !== id)
        : [...withoutNoPref, id];
    });
  };

  const handleNext = async () => {
    if (goals.length === 0) {
      alert('Please pick at least 1 goal (up to 2).');
      return;
    }
    if (goals.includes('shape_area') && focusAreas.length === 0) {
      alert('Please choose at least one area (or No preference).');
      return;
    }

    const existingAnswers = (await getData(STORAGE_KEYS.USER_ANSWERS)) || {};
    const updatedAnswers: Record<string, any> = {
      ...existingAnswers,
      goals,
    };

    if (goals.includes('shape_area')) {
      updatedAnswers.focus_area = focusAreas;
      updatedAnswers.focus_mode = focusMode;
    } else {
      delete updatedAnswers.focus_area;
      delete updatedAnswers.focus_mode;
    }

    await saveData(STORAGE_KEYS.USER_ANSWERS, updatedAnswers);
    navigation.navigate('WhereAndWhen');
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Your goal</Text>

      <View style={styles.questionBlock}>
        <Text style={styles.label}>What do you want most? Pick your main goal first (up to 2).</Text>
        <Text style={styles.hint}>
          {goals.length === 1
            ? 'Your main goal guides 100% of exercise prioritization.'
            : 'Main goal carries 60% weight; Second goal carries 40% weight.'}
        </Text>
        <View style={styles.buttonCol}>
          {GOAL_OPTIONS.map((opt) => {
            const idx = goals.indexOf(opt.id);
            const isSelected = idx !== -1;
            const roleBadge =
              idx === 0
                ? goals.length === 1
                  ? 'Main goal (100%)'
                  : 'Main goal (60%)'
                : idx === 1
                ? 'Second goal (40%)'
                : null;

            return (
              <TouchableOpacity
                key={opt.id}
                style={[styles.choice, isSelected && styles.selected]}
                onPress={() => toggleGoal(opt.id)}>
                <Text style={isSelected ? styles.selectedText : styles.text}>{opt.label}</Text>
                {roleBadge && (
                  <View style={styles.roleBadge}>
                    <Text style={styles.roleBadgeText}>{roleBadge}</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {goals.includes('shape_area') && (
        <>
          <View style={styles.questionBlock}>
            <Text style={styles.label}>Which areas? (pick one or more, or No preference)</Text>
            <View style={styles.buttonRow}>
              {AREA_OPTIONS.map((opt) => {
                const active = focusAreas.includes(opt.id);
                return (
                  <TouchableOpacity
                    key={opt.id}
                    style={[styles.areaChoice, active && styles.selected]}
                    onPress={() => toggleFocusArea(opt.id)}>
                    <Text style={active ? styles.selectedText : styles.text}>{opt.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.questionBlock}>
            <Text style={styles.label}>How strongly should your plan focus on these areas?</Text>
            <View style={styles.buttonCol}>
              {FOCUS_MODES.map((m) => {
                const active = focusMode === m.id;
                return (
                  <TouchableOpacity
                    key={m.id}
                    style={[styles.modeChoice, active && styles.selected]}
                    onPress={() => setFocusMode(m.id)}>
                    <Text style={active ? styles.selectedText : styles.modeTitle}>{m.label}</Text>
                    <Text style={active ? styles.selectedSubText : styles.modeDesc}>{m.desc}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </>
      )}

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
  questionBlock: { marginBottom: 24 },
  label: { fontSize: 16, marginBottom: 6, fontWeight: '600', color: '#111' },
  hint: { fontSize: 13, color: '#555', marginBottom: 12 },
  buttonCol: { gap: 10 },
  buttonRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  choice: {
    padding: 14,
    borderWidth: 1,
    borderColor: '#cccccc',
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modeChoice: {
    padding: 14,
    borderWidth: 1,
    borderColor: '#cccccc',
    borderRadius: 8,
  },
  modeTitle: { fontSize: 15, fontWeight: '600', color: '#111', marginBottom: 3 },
  modeDesc: { fontSize: 13, color: '#555' },
  selectedSubText: { fontSize: 13, color: '#e6f4ea', marginTop: 3 },
  areaChoice: {
    padding: 12,
    borderWidth: 1,
    borderColor: '#cccccc',
    borderRadius: 8,
    flexGrow: 1,
    alignItems: 'center',
    minWidth: '30%',
  },
  selected: { backgroundColor: '#006400', borderColor: '#006400' },
  text: { color: '#000000', fontSize: 15 },
  selectedText: { color: '#ffffff', fontWeight: 'bold', fontSize: 15 },
  roleBadge: {
    backgroundColor: '#e6f4ea',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  roleBadgeText: { color: '#006400', fontSize: 12, fontWeight: 'bold' },
  nextButton: { backgroundColor: '#000000', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  nextButtonText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
});