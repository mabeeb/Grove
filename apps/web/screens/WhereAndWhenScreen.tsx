import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { saveData, getData, STORAGE_KEYS } from '../utils/storage';
import { Note } from '../components/ui';
import { Button, Chip, GuidedScreen, OptionCard, SECTIONS, useReaction } from '../components/Guided';
import { useUser, type UserAnswersWithConsent } from '../utils/UserContext';
import { getProgressionState } from '../utils/progressionSync';

const WHERE_OPTIONS = [
  { id: 'small_indoor', label: 'Indoors in a small space' },
  { id: 'indoor_room', label: 'Indoors with room' },
  { id: 'outside', label: 'Backyard or outside' },
  { id: 'anywhere', label: 'Anywhere' },
];

const EQUIPMENT_OPTIONS = [
  { id: 'sturdy_chair', label: 'Sturdy chair without wheels' },
  { id: 'wall', label: 'Wall' },
  { id: 'table_or_counter', label: 'Table or kitchen counter' },
  { id: 'doorway', label: 'Doorway' },
  { id: 'stable_step', label: 'A step or stairs' },
  { id: 'backpack', label: 'Backpack' },
];

// Labels that encourage (Questionnaire.md, P7).
const DAYS = [
  { n: 2, tag: 'Solid start' },
  { n: 3, tag: 'Good' },
  { n: 4, tag: 'Great' },
  { n: 5, tag: 'Excellent' },
];
const MINUTES = [
  { n: 10, tag: 'Short and sharp' },
  { n: 20, tag: 'Steady' },
  { n: 30, tag: 'Solid' },
  { n: 45, tag: 'Full session' },
];

export default function WhereAndWhenScreen({ navigation, route }: any) {
  const { reaction, react, clear } = useReaction();
  const { answers, regeneratePlan, regenerationError } = useUser();
  const edit = route?.params?.edit === true;
  const saved = edit && answers ? answers : null;
  const [where, setWhere] = useState(() => String(saved?.where ?? 'indoor_room'));
  const [equipment, setEquipment] = useState<string[]>(() =>
    Array.isArray(saved?.equipment) ? saved.equipment.map(String) : ['wall', 'doorway']);
  const [quiet, setQuiet] = useState(() => (saved?.quiet ? 'yes' : 'no'));
  const [days, setDays] = useState(() => ([2, 3, 4, 5].includes(Number(saved?.days)) ? Number(saved?.days) : 3));
  const [minutes, setMinutes] = useState(() => ([10, 20, 30, 45].includes(Number(saved?.minutes)) ? Number(saved?.minutes) : 20));
  const [index, setIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveDone, setSaveDone] = useState(false);

  // No "When do you prefer to train?" (owner decision, 29 Nov 2026, to shorten sign-up): reminders are
  // fixed at 8:00 (28 Nov 2026), so `preferred_time` only changed one word in the plan text. Not saved now.
  const steps = ['where', 'equipment', 'quiet', 'days', 'minutes'];
  const step = Math.min(index, steps.length - 1);
  const id = steps[step];
  const next = () => { clear(); setIndex(step + 1); };
  const back = () => (step > 0 ? (clear(), setIndex(step - 1)) : navigation.canGoBack() && navigation.goBack());

  const toggleEquipment = (eid: string) => {
    if (eid === 'none') {
      setEquipment(['none']);
      return;
    }
    let updated = equipment.filter((e) => e !== 'none');
    updated = updated.includes(eid) ? updated.filter((e) => e !== eid) : [...updated, eid];
    setEquipment(updated.length > 0 ? updated : ['none']);
  };

  // Minutes is the last question, so its choice is passed in (the state update isn't visible yet).
  const save = async (chosenMinutes: number) => {
    if (edit) {
      setSaveDone(false);
      setSaving(true);
      const progression = await getProgressionState();
      await regeneratePlan({
        where: where as UserAnswersWithConsent['where'],
        equipment,
        quiet: quiet === 'yes',
        days: days as UserAnswersWithConsent['days'],
        minutes: chosenMinutes as UserAnswersWithConsent['minutes'],
      }, progression);
      setSaving(false);
      setSaveDone(true);
      return;
    }
    const existingAnswers = ((await getData(STORAGE_KEYS.USER_ANSWERS)) || {}) as Record<string, unknown>;
    // Drop an answer saved before 29 Nov 2026, so a retake doesn't keep an old preferred time.
    const { preferred_time: _notAsked, ...keptAnswers } = existingAnswers;
    await saveData(STORAGE_KEYS.USER_ANSWERS, {
      ...keptAnswers,
      where,
      equipment,
      quiet: quiet === 'yes',
      days,
      minutes: chosenMinutes,
    });
    navigation.navigate('DailyHabits');
  };

  useEffect(() => {
    if (!saveDone) return;
    const timer = setTimeout(() => {
      if (!regenerationError) navigation.goBack();
      setSaveDone(false);
    }, 50);
    return () => clearTimeout(timer);
  }, [saveDone, regenerationError, navigation]);

  const common = { section: SECTIONS[4], sectionIndex: 4, step, steps: steps.length, reaction, onBack: back };
  const editFooter = edit && !saving && regenerationError ? (
    <>
      <Note tone="warn">{regenerationError}</Note>
      <Button label="Try again" onPress={() => save(minutes)} />
    </>
  ) : undefined;

  switch (id) {
    case 'where':
      return (
        <GuidedScreen {...common} say="Where can you train?">
          {WHERE_OPTIONS.map((o) => (
            <OptionCard key={o.id} title={o.label} selected={where === o.id}
              onPress={() => { setWhere(o.id); react('Got it.', 'nod', next, 900); }} />
          ))}
        </GuidedScreen>
      );
    case 'equipment':
      return (
        <GuidedScreen {...common} say="Which of these do you have? Pick all that apply."
          sub="Wall and Doorway are ticked for you: untick them if you don't have one."
          footer={<Button label="Next" onPress={() => react('Thanks. Your plan only uses what you have.', 'nod', next)} />}>
          <View style={styles.wrap}>
            {EQUIPMENT_OPTIONS.map((o) => (
              <Chip key={o.id} label={o.label} selected={equipment.includes(o.id)} onPress={() => toggleEquipment(o.id)} />
            ))}
            <Chip label="None of these" selected={equipment.includes('none')} onPress={() => toggleEquipment('none')} />
          </View>
        </GuidedScreen>
      );
    case 'quiet':
      return (
        <GuidedScreen {...common} say="Do you need quiet, low-impact workouts?" sub="For example neighbours, family sleeping, or sore joints.">
          <OptionCard title="Yes" selected={quiet === 'yes'} onPress={() => { setQuiet('yes'); react('No jumping or noisy moves in your plan.', 'nod', next); }} />
          <OptionCard title="No" selected={quiet === 'no'} onPress={() => { setQuiet('no'); react('OK.', 'nod', next, 800); }} />
        </GuidedScreen>
      );
    case 'days':
      return (
        <GuidedScreen {...common} say="How many days a week can you train?">
          {DAYS.map((d) => (
            <OptionCard key={d.n} title={`${d.n} days a week`} tag={d.tag} selected={days === d.n}
              onPress={() => { setDays(d.n); react(`${d.n} days. Nice!`, 'hop', next, 1000); }} />
          ))}
        </GuidedScreen>
      );
    default: // minutes, the last question
      return (
        <GuidedScreen {...common} say="How long per session?" sub="A session may run up to 5 minutes over, and your plan always says so." footer={editFooter}>
          {MINUTES.map((m) => (
            <OptionCard key={m.n} title={`${m.n} minutes`} tag={m.tag} selected={minutes === m.n}
              onPress={() => { setMinutes(m.n); react(`${m.n} minutes. Got it.`, 'nod', () => save(m.n), 1000); }} />
          ))}
          <OptionCard title="I'm not sure" tag="We'll start at 20"
            onPress={() => { setMinutes(20); react("We'll start with 20 minutes. Change it anytime.", 'nod', () => save(20)); }} />
        </GuidedScreen>
      );
  }
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
