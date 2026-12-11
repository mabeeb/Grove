import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { saveData, getData, STORAGE_KEYS } from '../utils/storage';
import { Button, Chip, GuidedScreen, Hint, OptionCard, SECTIONS, useReaction } from '../components/Guided';
import { DatePicker } from '../components/DatePicker';
import { type, useTokens } from '../theme';

const BODY_AREAS = [
  { id: 'neck', label: 'Neck' },
  { id: 'shoulders', label: 'Shoulders' },
  { id: 'upper_back', label: 'Upper back' },
  { id: 'lower_back', label: 'Lower back' },
  { id: 'chest', label: 'Chest' },
  { id: 'arms_elbows', label: 'Arms / Elbows' },
  { id: 'wrists', label: 'Wrists' },
  { id: 'core', label: 'Core' },
  { id: 'hips', label: 'Hips' },
  { id: 'glutes', label: 'Glutes' },
  { id: 'thighs', label: 'Thighs' },
  { id: 'knees', label: 'Knees' },
  { id: 'calves_shins', label: 'Calves / Shins' },
  { id: 'ankles_feet', label: 'Ankles / Feet' },
];

// Exact age in whole years on today's date, from a YYYY-MM-DD date of birth.
function ageFromIsoDate(iso: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const now = new Date();
  let age = now.getFullYear() - y;
  if (now.getMonth() + 1 < mo || (now.getMonth() + 1 === mo && now.getDate() < d)) age -= 1;
  return age;
}

const answered = (v: string) => v === 'yes' || v === 'no';

const RED_FLAG_LINE = 'Thank you for telling me. Before a plan, a doctor should check this.';

// The four warning signs, asked on one screen (owner decision, 29 Nov 2026, to shorten sign-up).
// The doctor-reviewed questions of 17 Nov 2026 turned into a list; approved by the doctor on
// 29 Nov 2026 (the owner filled in the doctor's review), including the dropped "heart" and "ever".
// The engine gets the same `red_flags` list as before.
const RED_FLAGS = [
  { id: 'chest_pain', label: 'Chest pain or tightness, at rest or when active' },
  { id: 'dizziness', label: 'You fainted, or felt dizzy enough to lose your balance, in the last year' },
  { id: 'heart_or_bp', label: 'A doctor told you that you have a heart problem or high blood pressure' },
  { id: 'doctor_limits', label: 'A doctor told you to limit exercise, or to exercise only with supervision' },
];

export default function HealthCheckScreen({ navigation }: any) {
  const t = useTokens();
  const { reaction, react, clear } = useReaction();
  // Every safety question starts unanswered (''). An unanswered question is never saved
  // as "No": it is left out, the plan engine reports it as missing, and the plan stays
  // locked until it's answered (Questionnaire.md, screen 2).
  const [gender, setGender] = useState('');
  const [is65Plus, setIs65Plus] = useState(false);
  const [painMode, setPainMode] = useState<'' | 'none' | 'areas'>('');
  const [injuryAreas, setInjuryAreas] = useState<string[]>([]);
  // The warning-signs checklist: the ticks, and whether it was answered. It counts as answered only
  // after "None of these" or Next with something ticked, never just because nothing is ticked.
  const [flags, setFlags] = useState<string[]>([]);
  const [flagsAnswer, setFlagsAnswer] = useState<'' | 'none' | 'some'>('');
  const [clearedByDoctor, setClearedByDoctor] = useState(false);
  const [clearedAnswered, setClearedAnswered] = useState(false);
  const [otherCondition, setOtherCondition] = useState('');
  const [pregChoice, setPregChoice] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [pregComplication, setPregComplication] = useState('');
  const [pregBefore, setPregBefore] = useState('');
  const [postCleared, setPostCleared] = useState('');
  const [fallLastYear, setFallLastYear] = useState('');
  const [index, setIndex] = useState(0);

  useEffect(() => {
    getData(STORAGE_KEYS.USER_ANSWERS).then((ans) => {
      if (ans?.gender) setGender(ans.gender);
      const age = ageFromIsoDate(ans?.date_of_birth);
      if (age !== null && age >= 65) setIs65Plus(true);
    });
  }, []);

  const asksPregnancy = gender !== 'male';
  const hasRedFlag = flagsAnswer === 'some';

  // The steps, in order. Follow-up steps appear right after the answer that needs them.
  const steps: string[] = [
    'pain', ...(painMode === 'areas' ? ['areas'] : []),
    'flags', ...(hasRedFlag ? ['cleared'] : []),
    // No "unwell right now" here any more (owner decision, 29 Nov 2026): the answer was saved and never
    // cleared, and the daily check-in asks it fresh before every planned workout.
    'other',
    ...(asksPregnancy ? ['preg', ...(pregChoice === 'pregnant' ? ['due', 'complication', 'before']
      : pregChoice === 'after_birth' ? ['postCleared', 'before'] : [])] : []),
    ...(is65Plus ? ['fall'] : []),
    'review',
  ];
  const step = Math.min(index, steps.length - 1);
  const id = steps[step];

  // What's still open, with the step that asks it.
  const open: { label: string; at: string }[] = [];
  if (painMode === '' || (painMode === 'areas' && injuryAreas.length === 0)) open.push({ label: 'Pain or injury', at: painMode === 'areas' ? 'areas' : 'pain' });
  if (flagsAnswer === '') open.push({ label: 'Health warning signs', at: 'flags' });
  if (!answered(otherCondition)) open.push({ label: 'Long-term condition or daily medicine', at: 'other' });
  if (asksPregnancy) {
    if (pregChoice === '') open.push({ label: 'Pregnancy', at: 'preg' });
    if (pregChoice === 'pregnant' && !dueDate.trim()) open.push({ label: 'Due date', at: 'due' });
    if (pregChoice === 'pregnant' && !answered(pregComplication)) open.push({ label: 'Pregnancy complications', at: 'complication' });
    if (pregChoice === 'after_birth' && !answered(postCleared)) open.push({ label: 'Cleared to exercise after birth', at: 'postCleared' });
  }
  if (is65Plus && !answered(fallLastYear)) open.push({ label: 'A fall in the last year', at: 'fall' });

  const goTo = (stepId: string) => { clear(); const i = steps.indexOf(stepId); setIndex(i >= 0 ? i : 0); };
  const next = () => { clear(); setIndex(step + 1); };
  const back = () => (step > 0 ? (clear(), setIndex(step - 1)) : navigation.canGoBack() && navigation.goBack());

  const save = async () => {
    const existingAnswers = (await getData(STORAGE_KEYS.USER_ANSWERS)) || {};
    const updated: Record<string, any> = { ...existingAnswers, cleared_by_doctor: clearedByDoctor };
    // Clear the old saved answers first, so an answer left open now isn't filled from an earlier run.
    for (const key of ['red_flags', 'other_condition', 'injury_areas', 'sick_today',
      'pregnancy_status', 'pregnancy', 'after_birth', 'fall_last_year']) {
      delete updated[key];
    }
    if (flagsAnswer === 'none') updated.red_flags = [];
    if (flagsAnswer === 'some') updated.red_flags = RED_FLAGS.map((f) => f.id).filter((f) => flags.includes(f));
    if (answered(otherCondition)) updated.other_condition = otherCondition === 'yes';
    // `sick_today` stays out (deleted above), so an old "unwell" answer can't keep blocking anything.
    if (painMode === 'none') updated.injury_areas = [];
    if (painMode === 'areas' && injuryAreas.length > 0) updated.injury_areas = injuryAreas;

    if (!asksPregnancy) {
      // Male users aren't asked; the picker needs pregnancy_status for everyone (Questionnaire 2.8).
      Object.assign(updated, { pregnancy_status: 'no', pregnancy: null, after_birth: null });
    } else if (pregChoice === 'pregnant') {
      updated.pregnancy_status = 'yes';
      updated.after_birth = null;
      updated.pregnancy = {
        ...(dueDate.trim() ? { due_date: dueDate.trim() } : {}),
        ...(answered(pregComplication) ? { complication: pregComplication === 'yes' } : {}),
        before: pregBefore || null,
      };
    } else if (pregChoice === 'after_birth') {
      updated.pregnancy_status = 'no';
      updated.pregnancy = null;
      updated.after_birth = {
        ...(answered(postCleared) ? { cleared: postCleared === 'yes' } : {}),
        before: pregBefore || null,
      };
    } else if (pregChoice === 'no') {
      Object.assign(updated, { pregnancy_status: 'no', pregnancy: null, after_birth: null });
    } else if (pregChoice === 'prefer_not_to_say') {
      Object.assign(updated, { pregnancy_status: 'prefer_not_to_say', pregnancy: null, after_birth: null });
    }
    // pregChoice still '' : pregnancy_status stays out, so the plan stays locked.

    if (is65Plus && answered(fallLastYear)) updated.fall_last_year = fallLastYear === 'yes';

    await saveData(STORAGE_KEYS.USER_ANSWERS, updated);
    navigation.navigate('StartingPoint');
  };

  const common = { section: SECTIONS[1], sectionIndex: 1, step, steps: steps.length, reaction, onBack: back };

  // A Yes/No question with Ayo's reactions.
  const yesNo = (say: string, value: string, set: (v: string) => void, onYes: [string, any], onNo: [string, any] = ['OK.', 'nod'], sub?: string) => (
    <GuidedScreen {...common} say={say} sub={sub}>
      <View style={styles.two}>
        {(['yes', 'no'] as const).map((v) => (
          <View key={v} style={{ flex: 1 }}>
            <OptionCard title={v === 'yes' ? 'Yes' : 'No'} selected={value === v}
              onPress={() => { set(v); const [line, mood] = v === 'yes' ? onYes : onNo; react(line, mood, next); }} />
          </View>
        ))}
      </View>
    </GuidedScreen>
  );

  switch (id) {
    case 'pain':
      return (
        <GuidedScreen {...common} say="Do you have any joint, bone or muscle pain, or an injury in the last 3 months?"
          sub="Why we ask: so no exercise loads a part that needs to heal.">
          <OptionCard title="No pain anywhere" selected={painMode === 'none'}
            onPress={() => { setPainMode('none'); setInjuryAreas([]); react('Good to know.', 'nod', next); }} />
          <OptionCard title="Yes, I'll show you where" selected={painMode === 'areas'}
            onPress={() => { setPainMode('areas'); react("Thanks for telling me. Let's look after it.", 'care', next); }} />
        </GuidedScreen>
      );
    case 'areas': {
      const names = BODY_AREAS.filter((a) => injuryAreas.includes(a.id)).map((a) => a.label.toLowerCase()).join(' and ');
      return (
        <GuidedScreen {...common} say="Where is it? Pick every place." mood="care"
          footer={<Button label="Next" disabled={injuryAreas.length === 0}
            onPress={() => react(`Got it. I'll leave out moves that load your ${names}. Everything else keeps going.`, 'care', next)} />}>
          <View style={styles.wrap}>
            {BODY_AREAS.map((a) => (
              <Chip key={a.id} label={a.label} selected={injuryAreas.includes(a.id)}
                onPress={() => setInjuryAreas((prev) => (prev.includes(a.id) ? prev.filter((x) => x !== a.id) : [...prev, a.id]))} />
            ))}
          </View>
        </GuidedScreen>
      );
    }
    case 'flags':
      return (
        <GuidedScreen {...common} say="Do any of these apply to you? Tick all that apply."
          footer={<Button label="Next" disabled={flags.length === 0}
            onPress={() => { setFlagsAnswer('some'); react(RED_FLAG_LINE, 'serious', next); }} />}>
          {RED_FLAGS.map((f) => (
            <OptionCard key={f.id} title={f.label} selected={flags.includes(f.id)}
              onPress={() => {
                // Changing a tick needs Next again, so an earlier answer is never kept by accident.
                setFlagsAnswer('');
                setFlags((prev) => (prev.includes(f.id) ? prev.filter((x) => x !== f.id) : [...prev, f.id]));
              }} />
          ))}
          <View style={[styles.divider, { backgroundColor: t.line }]} />
          <OptionCard title="None of these" selected={flagsAnswer === 'none'}
            onPress={() => { setFlags([]); setFlagsAnswer('none'); react('Good to know.', 'nod', next); }} />
        </GuidedScreen>
      );
    case 'cleared':
      return (
        <GuidedScreen {...common} say="Has a doctor checked this and cleared you to exercise?" mood="serious"
          sub="If not, the exercise library and lessons stay open while your plan waits.">
          <OptionCard title="Yes, my doctor has cleared me" selected={clearedAnswered && clearedByDoctor}
            onPress={() => { setClearedByDoctor(true); setClearedAnswered(true); react('Thank you. Your plan will start gently.', 'nod', next); }} />
          <OptionCard title="Not yet" selected={clearedAnswered && !clearedByDoctor}
            onPress={() => { setClearedByDoctor(false); setClearedAnswered(true); react('OK. Your plan waits until a doctor clears you. The library stays open.', 'serious', next); }} />
        </GuidedScreen>
      );
    case 'other':
      // More direct, with local examples (29 Nov 2026); approved by the doctor on 29 Nov 2026 as shown,
      // examples included (the owner filled in the doctor's review).
      return yesNo('Do you have a long-term health condition, or take medicine for one every day?', otherCondition, setOtherCondition,
        ["Thanks. I'll make your plan one level gentler. It's worth mentioning to your doctor.", 'care'], undefined,
        'For example diabetes, asthma, sickle cell disease or epilepsy.');
    case 'preg':
      return (
        <GuidedScreen {...common} say="Are you pregnant, or have you given birth in the last 12 months?">
          {[
            { id: 'pregnant', label: 'Pregnant', line: "Thank you. I'll follow the pregnancy rules for every move.", mood: 'care' },
            { id: 'after_birth', label: 'Gave birth in the last 12 months', line: 'Thank you. Just a few more questions.', mood: 'care' },
            { id: 'no', label: 'No', line: 'OK.', mood: 'nod' },
            { id: 'prefer_not_to_say', label: 'Prefer not to say', detail: 'Your plan stays locked; the library stays open',
              line: "That's OK. Your plan stays locked, and the library stays open.", mood: 'nod' },
          ].map((o) => (
            <OptionCard key={o.id} title={o.label} detail={o.detail} selected={pregChoice === o.id}
              onPress={() => { setPregChoice(o.id); react(o.line, o.mood as any, next); }} />
          ))}
        </GuidedScreen>
      );
    case 'due':
      return (
        <GuidedScreen {...common} say="What's your due date?" mood="care"
          footer={<Button label="Next" disabled={!/^\d{4}-\d{2}-\d{2}$/.test(dueDate.trim())} onPress={next} />}>
          <DatePicker label="Due date" value={dueDate} onChange={setDueDate} newestYearFirst={false}
            minYear={new Date().getFullYear()} maxYear={new Date().getFullYear() + 1} />
        </GuidedScreen>
      );
    case 'complication':
      return yesNo('Has a doctor or midwife told you to limit exercise, or do you have a pregnancy complication?', pregComplication, setPregComplication,
        ['Thank you. Your plan waits until they clear you. The library stays open.', 'care']);
    case 'postCleared':
      return yesNo('Has a doctor or midwife cleared you to exercise?', postCleared, setPostCleared,
        ['Great. Thank you.', 'nod'], ['OK. Your plan waits until they clear you. The library stays open.', 'care']);
    case 'before':
      return (
        <GuidedScreen {...common} say="Before pregnancy, how did you exercise?">
          {[
            { id: 'none', label: 'None' },
            { id: 'light', label: 'Light or now and then' },
            { id: 'regular_cardio', label: 'Regular cardio' },
            { id: 'regular_strength', label: 'Regular strength training' },
            { id: 'both', label: 'Both cardio and strength' },
          ].map((o) => (
            <OptionCard key={o.id} title={o.label} selected={pregBefore === o.id}
              onPress={() => { setPregBefore(o.id); react('Thanks.', 'nod', next, 900); }} />
          ))}
        </GuidedScreen>
      );
    case 'fall':
      return yesNo('Have you had a fall in the last year?', fallLastYear, setFallLastYear,
        ['Thanks. Every session will use supported versions and balance work.', 'care']);
    default: {
      // review
      const done = open.length === 0;
      return (
        <GuidedScreen {...common} mood={done ? 'nod' : 'think'}
          say={done ? "Thank you. That's the health check done." : 'A few safety answers are still open.'}
          sub={done ? undefined : 'We need every safety answer to make a personal plan.'}
          footer={done ? <Button label="Next" onPress={save} /> :
            <Button label="Answer them now" onPress={() => goTo(open[0].at)} />}>
          {!done && (
            <View style={[styles.openBox, { backgroundColor: t.fill }]}>
              <Text style={[type.label, { color: t.warning }]}>Not answered yet</Text>
              {open.map((o) => <Text key={o.label} style={[type.bodySmall, { color: t.text2 }]}>{o.label}</Text>)}
              <Text style={[type.note, { color: t.text3, marginTop: 6 }]}>
                We need every safety answer to make a personal plan.
              </Text>
            </View>
          )}
          {/* DRAFT wording 11 Dec 2026 (USER_ANSWERS syncs, utils/cloudSync.ts): NEEDS the owner's OK. */}
          {done && <Hint>These answers are saved to your account.</Hint>}
        </GuidedScreen>
      );
    }
  }
}

const styles = StyleSheet.create({
  two: { flexDirection: 'row', gap: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  openBox: { borderRadius: 14, padding: 14, gap: 4 },
  divider: { height: 1, marginVertical: 2 },
});
