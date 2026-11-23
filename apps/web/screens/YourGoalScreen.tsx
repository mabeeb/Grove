import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { saveData, getData, STORAGE_KEYS } from '../utils/storage';
import { Button, Chip, GuidedScreen, Hint, OptionCard, SECTIONS, useReaction } from '../components/Guided';
import { type, useTokens } from '../theme';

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
  { id: 'general', label: 'Full body', desc: 'The whole body evenly, as designed.' },
  { id: 'balanced', label: 'Balanced', desc: 'Whole body evenly, with your area picked wherever two moves train the same muscles.' },
  { id: 'focused', label: 'Focused', desc: 'Mostly your area, with a small base for the rest of your body.' },
];

// Workout styles (owner decision, 23 Nov 2026; `Workout styles (23 Nov 2026).md`). Only Normal
// workout is built; the others wait for their moves and the trainer's review.
const STYLES = [
  { id: 'general', label: 'Normal workout', desc: 'Strength, cardio, balance and stretching', ready: true },
  { id: 'calisthenics', label: 'Calisthenics', desc: 'Bodyweight strength and skills', ready: false },
  { id: 'yoga', label: 'Yoga-style stretch', desc: 'Poses, balance and breathing', ready: false },
  { id: 'pilates', label: 'Pilates', desc: 'Slow core and control work', ready: false },
  { id: 'barre', label: 'Ballet-inspired (barre)', desc: 'Pliés and leg lifts at a chair', ready: false },
  { id: 'walking', label: 'Walking workouts', desc: 'Indoor walking intervals', ready: false },
  { id: 'dance', label: 'Dance cardio', desc: 'Afrobeats steps, low-impact options', ready: false },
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
  const t = useTokens();
  const { reaction, react, clear } = useReaction();
  const [goals, setGoals] = useState<string[]>([]);
  const [focusAreas, setFocusAreas] = useState<string[]>([]);
  const [focusMode, setFocusMode] = useState<string>('balanced');
  const [index, setIndex] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      const existing = await getData(STORAGE_KEYS.USER_ANSWERS);
      if (!active || !existing) return;
      if (Array.isArray(existing.goals)) setGoals(existing.goals.slice(0, 2));
      const normalizedAreas = normalizeFocusAreas(existing.focus_area);
      if (normalizedAreas.length > 0) setFocusAreas(normalizedAreas);
      if (existing.focus_mode === 'focused' || existing.focus_mode === 'focused_only') setFocusMode('focused');
      else if (existing.focus_mode === 'general' || existing.focus_mode === 'balanced') setFocusMode(existing.focus_mode);
    })();
    return () => { active = false; };
  }, []);

  const shaping = goals.includes('shape_area');
  const steps = ['goals', ...(shaping ? ['areas', 'mode'] : []), 'style'];
  const step = Math.min(index, steps.length - 1);
  const id = steps[step];
  const next = () => { clear(); setIndex(step + 1); };
  const back = () => (step > 0 ? (clear(), setIndex(step - 1)) : navigation.canGoBack() && navigation.goBack());

  const toggleGoal = (gid: string) => {
    if (goals.includes(gid)) {
      setGoals(goals.filter((g) => g !== gid));
      if (gid === 'shape_area') {
        setFocusAreas([]);
        setFocusMode('balanced');
      }
      return;
    }
    if (goals.length >= 2) {
      react('You can pick up to 2. Tap one to remove it first.', 'think', undefined, 2400);
      return;
    }
    setGoals([...goals, gid]);
  };

  const toggleFocusArea = (aid: string) => {
    if (aid === 'no_preference') {
      setFocusAreas((prev) => (prev.includes('no_preference') ? [] : ['no_preference']));
      return;
    }
    setFocusAreas((prev) => {
      const withoutNoPref = prev.filter((a) => a !== 'no_preference');
      return withoutNoPref.includes(aid) ? withoutNoPref.filter((a) => a !== aid) : [...withoutNoPref, aid];
    });
  };

  const save = async () => {
    const existingAnswers = (await getData(STORAGE_KEYS.USER_ANSWERS)) || {};
    const updatedAnswers: Record<string, any> = { ...existingAnswers, goals, workout_style: 'general' };
    if (shaping) {
      updatedAnswers.focus_area = focusAreas;
      updatedAnswers.focus_mode = focusMode;
    } else {
      delete updatedAnswers.focus_area;
      delete updatedAnswers.focus_mode;
    }
    await saveData(STORAGE_KEYS.USER_ANSWERS, updatedAnswers);
    navigation.navigate('WhereAndWhen');
  };

  const common = { section: SECTIONS[3], sectionIndex: 3, step, steps: steps.length, reaction, onBack: back };

  if (id === 'goals') {
    return (
      <GuidedScreen {...common} say="What do you want most? Pick up to 2." sub="Your first pick is your main goal."
        footer={<Button label="Next" disabled={goals.length === 0} onPress={() => react('Great goals.', 'hop', next, 1000)} />}>
        {GOAL_OPTIONS.map((o) => {
          const i = goals.indexOf(o.id);
          return (
            <OptionCard key={o.id} title={o.label} selected={i !== -1}
              tag={i === 0 ? 'Main goal' : i === 1 ? 'Second goal' : undefined}
              onPress={() => toggleGoal(o.id)} />
          );
        })}
      </GuidedScreen>
    );
  }

  if (id === 'areas') {
    return (
      <GuidedScreen {...common} say="Which area? Pick one or more, or No preference."
        footer={<Button label="Next" disabled={focusAreas.length === 0} onPress={() => react('Got it.', 'nod', next, 900)} />}>
        <View style={styles.wrap}>
          {AREA_OPTIONS.map((o) => (
            <Chip key={o.id} label={o.label} selected={focusAreas.includes(o.id)} onPress={() => toggleFocusArea(o.id)} />
          ))}
        </View>
        <Hint>Your whole body still gets trained. No plan can burn fat from one spot.</Hint>
      </GuidedScreen>
    );
  }

  if (id === 'mode') {
    return (
      <GuidedScreen {...common} say="How much should your plan focus on that area?">
        {FOCUS_MODES.map((m) => (
          <OptionCard key={m.id} title={m.label} detail={m.desc} selected={focusMode === m.id}
            onPress={() => { setFocusMode(m.id); react(`${m.label} it is.`, 'nod', next, 1000); }} />
        ))}
      </GuidedScreen>
    );
  }

  // style
  return (
    <GuidedScreen {...common} say="What kind of workouts do you want?" sub="Your whole plan uses this style. You can change it anytime.">
      {STYLES.map((s) => (
        <OptionCard key={s.id} title={s.label} detail={s.desc} disabled={!s.ready}
          tag={s.ready ? undefined : 'Coming soon'} selected={s.ready}
          onPress={() => s.ready
            ? react('Normal workout it is!', 'hop', save, 1100)
            : react(`${s.label} is coming soon. Your plan starts as a Normal workout for now.`, 'nod', undefined, 4000)} />
      ))}
      <Text style={[type.note, { color: t.text3, textAlign: 'center' }]}>
        New styles are being prepared and checked by our trainer.
      </Text>
    </GuidedScreen>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
