import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { saveData, getData, STORAGE_KEYS } from '../utils/storage';
import { Button, Chip, GuidedScreen, OptionCard, SECTIONS, useReaction } from '../components/Guided';
import { Mood } from '../components/Guide';
import { type, useTokens } from '../theme';

const QUIT_OPTIONS = [
  { id: 'too_hard', label: 'Too hard or tiring' },
  { id: 'sore_or_hurt', label: 'Sore or hurt' },
  { id: 'boring', label: 'Boring' },
  { id: 'no_time', label: 'No time' },
  { id: 'no_equipment', label: 'No equipment' },
  { id: 'embarrassed', label: 'Felt embarrassed' },
  { id: 'lost_motivation', label: 'Lost motivation' },
  { id: 'too_easy', label: 'Too easy' },
];

type Opt = { id: string; label: string; detail?: string; line: string; mood: Mood };

export default function StartingPointScreen({ navigation }: any) {
  const t = useTokens();
  const { reaction, react, clear } = useReaction();
  // Every answer starts empty (''). The ability questions (3.2 to 3.4) decide which
  // exercises are safe, so an unanswered one is left out, never saved as "Yes"; the
  // plan engine then reports it as missing instead of guessing.
  const [activity, setActivity] = useState('');
  const [stairsOk, setStairsOk] = useState('');
  const [floorOk, setFloorOk] = useState('');
  const [oneLegOk, setOneLegOk] = useState('');
  const [triedBefore, setTriedBefore] = useState('');
  const [quitReasons, setQuitReasons] = useState<string[]>([]);
  const [intensity, setIntensity] = useState('');
  const [index, setIndex] = useState(0);

  const needsQuitReasons = triedBefore === 'tried_and_stopped' || triedBefore === 'on_and_off';
  const steps = ['activity', 'stairs', 'floor', 'oneLeg', 'tried', ...(needsQuitReasons ? ['quit'] : []), 'intensity', 'review'];
  const step = Math.min(index, steps.length - 1);
  const id = steps[step];

  const open = ([
    ['How active you are', activity, 'activity'], ['Stairs', stairsOk, 'stairs'], ['Getting to the floor', floorOk, 'floor'],
    ['Standing on one leg', oneLegOk, 'oneLeg'], ['Working out before', triedBefore, 'tried'], ['How hard to start', intensity, 'intensity'],
  ] as [string, string, string][]).filter(([, v]) => v === '').map(([label, , at]) => ({ label, at }));

  const next = () => { clear(); setIndex(step + 1); };
  const back = () => (step > 0 ? (clear(), setIndex(step - 1)) : navigation.canGoBack() && navigation.goBack());
  const skip = <Button label="Skip for now" ghost onPress={next} />;

  const save = async () => {
    const existingAnswers = (await getData(STORAGE_KEYS.USER_ANSWERS)) || {};
    const updated: Record<string, any> = { ...existingAnswers };
    for (const key of ['activity', 'stairs_ok', 'floor_ok', 'one_leg_ok', 'tried_before', 'quit_reasons', 'start_intensity']) {
      delete updated[key];
    }
    if (activity) updated.activity = activity;
    if (stairsOk) updated.stairs_ok = stairsOk === 'yes';
    if (floorOk) updated.floor_ok = floorOk === 'yes';
    if (oneLegOk) updated.one_leg_ok = oneLegOk === 'yes';
    if (triedBefore) updated.tried_before = triedBefore;
    updated.quit_reasons = needsQuitReasons ? quitReasons : null;
    if (intensity) updated.start_intensity = intensity;
    await saveData(STORAGE_KEYS.USER_ANSWERS, updated);
    navigation.navigate('YourGoal');
  };

  const common = { section: SECTIONS[2], sectionIndex: 2, step, steps: steps.length, reaction, onBack: back };

  const pick = (say: string, value: string, set: (v: string) => void, options: Opt[], sub?: string) => (
    <GuidedScreen {...common} say={say} sub={sub} footer={skip}>
      {options.map((o) => (
        <OptionCard key={o.id} title={o.label} detail={o.detail} selected={value === o.id}
          onPress={() => { set(o.id); react(o.line, o.mood, next); }} />
      ))}
    </GuidedScreen>
  );
  const yesNo = (say: string, value: string, set: (v: string) => void, noLine: string, sub?: string) =>
    pick(say, value, set, [
      { id: 'yes', label: 'Yes', line: 'Great.', mood: 'nod' },
      { id: 'no', label: 'No', line: noLine, mood: 'care' },
    ], sub);

  switch (id) {
    case 'activity':
      return pick('In a normal week, how active are you?', activity, setActivity, [
        { id: 'barely', label: 'Barely', line: 'Thanks. Everyone starts somewhere.', mood: 'nod' },
        { id: 'light', label: 'Light', detail: 'Some walking', line: 'Thanks.', mood: 'nod' },
        { id: 'moderate', label: 'Moderate', detail: '1 to 2 workouts a week', line: 'Nice.', mood: 'nod' },
        { id: 'regular', label: 'Regular', detail: '3 or more workouts a week', line: 'Great!', mood: 'hop' },
      ]);
    case 'stairs':
      return yesNo('Can you climb two flights of stairs without stopping to rest?', stairsOk, setStairsOk,
        "OK. Your plan starts Gentle and builds up safely.");
    case 'floor':
      return yesNo('Can you get down to the floor and back up without help?', floorOk, setFloorOk,
        'Got it. No floor exercises in your plan.');
    case 'oneLeg':
      return yesNo('Can you stand on one leg for about 10 seconds?', oneLegOk, setOneLegOk,
        'Got it. Balance moves will have support.');
    case 'tried':
      return pick('Have you tried working out before?', triedBefore, setTriedBefore, [
        { id: 'never', label: 'Never', line: 'Everyone starts somewhere!', mood: 'hop' },
        { id: 'tried_and_stopped', label: 'Tried and stopped', line: 'Starting again is normal.', mood: 'nod' },
        { id: 'on_and_off', label: 'On and off', line: 'Starting again is normal.', mood: 'nod' },
        { id: 'consistent', label: 'Consistent', line: 'Great!', mood: 'hop' },
      ]);
    case 'quit':
      return (
        <GuidedScreen {...common} say="What made you stop? Pick any." sub="It helps me shape your plan."
          footer={<><Button label="Next" onPress={() => react('Thanks. That helps.', 'nod', next, 1000)} />{skip}</>}>
          <View style={styles.wrap}>
            {QUIT_OPTIONS.map((o) => (
              <Chip key={o.id} label={o.label} selected={quitReasons.includes(o.id)}
                onPress={() => setQuitReasons((prev) => (prev.includes(o.id) ? prev.filter((r) => r !== o.id) : [...prev, o.id]))} />
            ))}
          </View>
        </GuidedScreen>
      );
    case 'intensity':
      return pick('How hard do you want to start?', intensity, setIntensity, [
        { id: 'very_gentle', label: 'Very gentle', detail: 'Easy to start, builds up slowly', line: 'Very gentle it is. It grows as you do.', mood: 'hop' },
        { id: 'moderate', label: 'Moderate', detail: "You'll feel it, in a good way", line: 'Moderate it is!', mood: 'hop' },
        { id: 'challenging', label: 'Challenging', detail: 'Harder moves and more sets', line: "Challenging it is. Let's go!", mood: 'hop' },
      ], 'Your choice sets your level. Only safety limits can lower it.');
    default: {
      const done = open.length === 0;
      return (
        <GuidedScreen {...common} mood={done ? 'nod' : 'think'}
          say={done ? "That's your starting point. Thanks!" : 'A few answers are still open.'}
          sub={done ? undefined : "These decide which exercises are safe for you and where you start."}
          footer={done ? <Button label="Next" onPress={save} /> : <>
            <Button label="Answer them now" onPress={() => { clear(); setIndex(Math.max(0, steps.indexOf(open[0].at))); }} />
            <Button label="Continue without a plan" ghost onPress={save} />
          </>}>
          {!done && (
            <View style={[styles.openBox, { backgroundColor: t.fill }]}>
              <Text style={[type.label, { color: t.warning }]}>Not answered yet</Text>
              {open.map((o) => <Text key={o.label} style={[type.bodySmall, { color: t.text2 }]}>{o.label}</Text>)}
              <Text style={[type.note, { color: t.text3, marginTop: 6 }]}>
                Without them we can't make a personal plan, but the exercise library stays open.
              </Text>
            </View>
          )}
        </GuidedScreen>
      );
    }
  }
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  openBox: { borderRadius: 14, padding: 14, gap: 4 },
});
