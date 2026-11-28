import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { saveData, getData, STORAGE_KEYS } from '../utils/storage';
import { Button, Chip, GuidedScreen, Hint, OptionCard, SECTIONS, useReaction } from '../components/Guided';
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
  const [chestPain, setChestPain] = useState('');
  const [dizziness, setDizziness] = useState('');
  const [heartOrBp, setHeartOrBp] = useState('');
  const [doctorLimits, setDoctorLimits] = useState('');
  const [clearedByDoctor, setClearedByDoctor] = useState(false);
  const [clearedAnswered, setClearedAnswered] = useState(false);
  const [otherCondition, setOtherCondition] = useState('');
  const [sickToday, setSickToday] = useState('');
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
  const hasRedFlag = chestPain === 'yes' || dizziness === 'yes' || heartOrBp === 'yes' || doctorLimits === 'yes';

  // The steps, in order. Follow-up steps appear right after the answer that needs them.
  const steps: string[] = [
    'pain', ...(painMode === 'areas' ? ['areas'] : []),
    'chest', 'dizzy', 'heart', 'limits', ...(hasRedFlag ? ['cleared'] : []),
    'other', 'sick',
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
  ([['Chest pain', chestPain, 'chest'], ['Dizziness or fainting', dizziness, 'dizzy'], ['Heart or blood pressure', heartOrBp, 'heart'],
    ['Limits from a doctor', doctorLimits, 'limits'], ['Other condition or medication', otherCondition, 'other'],
    ['Feeling unwell today', sickToday, 'sick']] as [string, string, string][]).forEach(([label, v, at]) => {
    if (!answered(v)) open.push({ label, at });
  });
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
  const skip = <Button label="Skip for now" ghost onPress={next} />;

  const save = async () => {
    const existingAnswers = (await getData(STORAGE_KEYS.USER_ANSWERS)) || {};
    const updated: Record<string, any> = { ...existingAnswers, cleared_by_doctor: clearedByDoctor };
    // Clear the old saved answers first, so an answer left open now isn't filled from an earlier run.
    for (const key of ['red_flags', 'other_condition', 'injury_areas', 'sick_today',
      'pregnancy_status', 'pregnancy', 'after_birth', 'fall_last_year']) {
      delete updated[key];
    }
    const redFlagAnswers: [string, string][] = [
      ['chest_pain', chestPain], ['dizziness', dizziness], ['heart_or_bp', heartOrBp], ['doctor_limits', doctorLimits],
    ];
    if (redFlagAnswers.every(([, v]) => answered(v))) {
      updated.red_flags = redFlagAnswers.filter(([, v]) => v === 'yes').map(([flag]) => flag);
    }
    if (answered(otherCondition)) updated.other_condition = otherCondition === 'yes';
    if (answered(sickToday)) updated.sick_today = sickToday === 'yes';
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
    <GuidedScreen {...common} say={say} sub={sub} footer={skip}>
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
          sub="Why we ask: so no exercise loads a part that needs to heal." footer={skip}>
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
    case 'chest':
      return yesNo('Do you ever feel heart or chest pain or tightness, at rest or when active?', chestPain, setChestPain, [RED_FLAG_LINE, 'serious']);
    case 'dizzy':
      return yesNo('In the last year, have you fainted, or felt dizzy enough to lose your balance?', dizziness, setDizziness, [RED_FLAG_LINE, 'serious']);
    case 'heart':
      return yesNo('Has a doctor ever told you that you have a heart problem or high blood pressure?', heartOrBp, setHeartOrBp, [RED_FLAG_LINE, 'serious']);
    case 'limits':
      return yesNo('Has a doctor ever told you to limit exercise, or to exercise only with supervision?', doctorLimits, setDoctorLimits, [RED_FLAG_LINE, 'serious']);
    case 'cleared':
      return (
        <GuidedScreen {...common} say="Has a doctor checked this and cleared you to exercise?" mood="serious"
          sub="If not, the exercise library and lessons stay open while your plan waits." footer={skip}>
          <OptionCard title="Yes, my doctor has cleared me" selected={clearedAnswered && clearedByDoctor}
            onPress={() => { setClearedByDoctor(true); setClearedAnswered(true); react('Thank you. Your plan will start gently.', 'nod', next); }} />
          <OptionCard title="Not yet" selected={clearedAnswered && !clearedByDoctor}
            onPress={() => { setClearedByDoctor(false); setClearedAnswered(true); react('OK. Your plan waits until a doctor clears you. The library stays open.', 'serious', next); }} />
        </GuidedScreen>
      );
    case 'other':
      return yesNo('Do you have another ongoing health condition, or take regular medication for one?', otherCondition, setOtherCondition,
        ["Thanks. I'll make your plan one level gentler. It's worth mentioning to your doctor.", 'care']);
    case 'sick':
      return yesNo('Are you unwell right now, for example with a fever?', sickToday, setSickToday,
        ['Rest first. Your plan will be ready when you feel better.', 'care'], ['Good.', 'nod']);
    case 'preg':
      return (
        <GuidedScreen {...common} say="Are you pregnant, or have you given birth in the last 12 months?" footer={skip}>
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
          footer={<><Button label="Next" disabled={!/^\d{4}-\d{2}-\d{2}$/.test(dueDate.trim())} onPress={next} />{skip}</>}>
          {/* A browser <input> only exists on the web: on a phone it crashes the app, so phones get a text box. */}
          {Platform.OS === 'web' ? (
            <input type="date" value={dueDate} aria-label="Due date" onChange={(e) => setDueDate(e.target.value)}
              style={{ width: '100%', padding: '13px 14px', fontSize: '17px', borderRadius: '12px', border: `1.5px solid ${t.lineStrong}`,
                backgroundColor: t.surface, color: t.text, fontFamily: 'inherit', boxSizing: 'border-box' }} />
          ) : (
            <TextInput value={dueDate} onChangeText={setDueDate} placeholder="YYYY-MM-DD" accessibilityLabel="Due date"
              keyboardType="numbers-and-punctuation" maxLength={10} autoCorrect={false}
              style={[styles.input, { borderColor: t.lineStrong, color: t.text, backgroundColor: t.surface }]} />
          )}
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
        <GuidedScreen {...common} say="Before pregnancy, how did you exercise?" footer={skip}>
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
          footer={done ? <Button label="Next" onPress={save} /> : <>
            <Button label="Answer them now" onPress={() => goTo(open[0].at)} />
            <Button label="Continue without a plan" ghost onPress={save} />
          </>}>
          {!done && (
            <View style={[styles.openBox, { backgroundColor: t.fill }]}>
              <Text style={[type.label, { color: t.warning }]}>Not answered yet</Text>
              {open.map((o) => <Text key={o.label} style={[type.bodySmall, { color: t.text2 }]}>{o.label}</Text>)}
              <Text style={[type.note, { color: t.text3, marginTop: 6 }]}>
                You can answer them now, or continue without a plan: the exercise library stays open, and you can finish these later.
              </Text>
            </View>
          )}
          {done && <Hint>These answers stay on your phone unless you choose to sync them.</Hint>}
        </GuidedScreen>
      );
    }
  }
}

const styles = StyleSheet.create({
  two: { flexDirection: 'row', gap: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  openBox: { borderRadius: 14, padding: 14, gap: 4 },
  input: { borderWidth: 1.5, paddingVertical: 13, paddingHorizontal: 14, borderRadius: 12, fontSize: 17 },
});
