import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView } from 'react-native';
import { saveData, getData, STORAGE_KEYS } from '../utils/storage';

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

const YesNoQuestion = ({ label, value, onChange }: any) => (
  <View style={styles.questionBlock}>
    <Text style={styles.label}>{label}</Text>
    <View style={styles.buttonRow}>
      <TouchableOpacity
        style={[styles.choice, value === 'yes' && styles.selected]}
        onPress={() => onChange('yes')}>
        <Text style={value === 'yes' ? styles.selectedText : styles.text}>Yes</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.choice, value === 'no' && styles.selected]}
        onPress={() => onChange('no')}>
        <Text style={value === 'no' ? styles.selectedText : styles.text}>No</Text>
      </TouchableOpacity>
    </View>
  </View>
);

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

export default function HealthCheckScreen({ navigation }: any) {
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

  const [otherCondition, setOtherCondition] = useState('');
  const [sickToday, setSickToday] = useState('');

  const [pregChoice, setPregChoice] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [pregComplication, setPregComplication] = useState('');
  const [pregBefore, setPregBefore] = useState('');
  const [postCleared, setPostCleared] = useState('');

  const [fallLastYear, setFallLastYear] = useState('');

  // Set after the first tap on Next with questions left open, to show which ones.
  const [askedToFinish, setAskedToFinish] = useState(false);

  useEffect(() => {
    getData(STORAGE_KEYS.USER_ANSWERS).then((ans) => {
      if (ans?.gender) setGender(ans.gender);
      const age = ageFromIsoDate(ans?.date_of_birth);
      if (age !== null && age >= 65) setIs65Plus(true);
    });
  }, []);

  const asksPregnancy = gender !== 'male';

  // Question numbers still unanswered, as shown on the screen.
  const unanswered: string[] = [];
  if (painMode === '' || (painMode === 'areas' && injuryAreas.length === 0)) unanswered.push('1');
  [chestPain, dizziness, heartOrBp, doctorLimits, otherCondition, sickToday].forEach((v, i) => {
    if (!answered(v)) unanswered.push(String(i + 2));
  });
  if (asksPregnancy) {
    if (pregChoice === '') unanswered.push('8');
    if (pregChoice === 'pregnant' && (!dueDate.trim() || !answered(pregComplication))) unanswered.push('8 (due date and complications)');
    if (pregChoice === 'after_birth' && !answered(postCleared)) unanswered.push('8 (cleared to exercise)');
  }
  if (is65Plus && !answered(fallLastYear)) unanswered.push('9');

  const toggleInjuryArea = (id: string) => {
    setInjuryAreas((prev) => (prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]));
  };

  const handleNext = async () => {
    // First tap with questions open: show which ones. A second tap continues without a plan
    // (the library and lessons stay open), as the questionnaire spec allows.
    if (unanswered.length > 0 && !askedToFinish) {
      setAskedToFinish(true);
      return;
    }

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

  const hasRedFlag =
    chestPain === 'yes' || dizziness === 'yes' || heartOrBp === 'yes' || doctorLimits === 'yes';

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Health check</Text>
      <Text style={styles.subtitle}>Your safety comes first. These answers stay on your device.</Text>

      <View style={styles.questionBlock}>
        <Text style={styles.label}>
          1. Do you currently have any joint, bone, or muscle pain (or an injury in the last 3 months)?
        </Text>
        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={[styles.choice, painMode === 'none' && styles.selected]}
            onPress={() => {
              setPainMode('none');
              setInjuryAreas([]);
            }}>
            <Text style={painMode === 'none' ? styles.selectedText : styles.text}>No pain anywhere</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.choice, painMode === 'areas' && styles.selected]}
            onPress={() => setPainMode('areas')}>
            <Text style={painMode === 'areas' ? styles.selectedText : styles.text}>Yes, pick where</Text>
          </TouchableOpacity>
        </View>

        {painMode === 'areas' && (
          <View style={[styles.chipWrap, { marginTop: 12 }]}>
            {BODY_AREAS.map((area) => {
              const active = injuryAreas.includes(area.id);
              return (
                <TouchableOpacity
                  key={area.id}
                  style={[styles.chip, active && styles.selected]}
                  onPress={() => toggleInjuryArea(area.id)}>
                  <Text style={active ? styles.selectedText : styles.text}>{area.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      <YesNoQuestion
        label="2. Do you ever feel heart/chest pain or tightness, at rest or when active?"
        value={chestPain}
        onChange={setChestPain}
      />
      <YesNoQuestion
        label="3. In the last year, have you fainted, or felt dizzy enough to lose your balance?"
        value={dizziness}
        onChange={setDizziness}
      />
      <YesNoQuestion
        label="4. Has a doctor ever told you that you have a heart problem or high blood pressure?"
        value={heartOrBp}
        onChange={setHeartOrBp}
      />
      <YesNoQuestion
        label="5. Has a doctor ever told you to limit exercise, or to exercise only with supervision?"
        value={doctorLimits}
        onChange={setDoctorLimits}
      />

      {hasRedFlag && (
        <TouchableOpacity
          style={[styles.choice, clearedByDoctor && styles.selected, { marginBottom: 20 }]}
          onPress={() => setClearedByDoctor(!clearedByDoctor)}>
          <Text style={clearedByDoctor ? styles.selectedText : styles.text}>
            {clearedByDoctor ? '✓ My doctor has cleared me' : 'Tap if: My doctor has cleared me'}
          </Text>
        </TouchableOpacity>
      )}

      <YesNoQuestion
        label="6. Do you have another ongoing health condition, or take regular medication for one?"
        value={otherCondition}
        onChange={setOtherCondition}
      />

      <YesNoQuestion
        label="7. Are you unwell right now, for example with a fever?"
        value={sickToday}
        onChange={setSickToday}
      />

      {asksPregnancy && (
        <View style={styles.questionBlock}>
          <Text style={styles.label}>8. Are you pregnant, or have you given birth in the last 12 months?</Text>
          <View style={styles.col}>
            {[
              { id: 'pregnant', label: 'Pregnant' },
              { id: 'after_birth', label: 'Gave birth in the last 12 months' },
              { id: 'no', label: 'No' },
              { id: 'prefer_not_to_say', label: 'Prefer not to say (keeps plan locked)' },
            ].map((opt) => (
              <TouchableOpacity
                key={opt.id}
                style={[styles.choice, pregChoice === opt.id && styles.selected]}
                onPress={() => setPregChoice(opt.id)}>
                <Text style={pregChoice === opt.id ? styles.selectedText : styles.text}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {pregChoice === 'pregnant' && (
            <View style={{ marginTop: 15 }}>
              <Text style={styles.label}>Due date</Text>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px',
                  fontSize: '16px',
                  borderRadius: '8px',
                  border: '1px solid #cccccc',
                  marginBottom: '15px',
                  boxSizing: 'border-box',
                }}
              />
              <YesNoQuestion
                label="Any pregnancy complications or exercise limits from a doctor/midwife?"
                value={pregComplication}
                onChange={setPregComplication}
              />
            </View>
          )}

          {pregChoice === 'after_birth' && (
            <View style={{ marginTop: 15 }}>
              <YesNoQuestion
                label="Has a doctor or midwife cleared you to exercise?"
                value={postCleared}
                onChange={setPostCleared}
              />
            </View>
          )}

          {(pregChoice === 'pregnant' || pregChoice === 'after_birth') && (
            <View style={{ marginTop: 15 }}>
              <Text style={styles.label}>Before pregnancy, how did you exercise?</Text>
              <View style={styles.col}>
                {[
                  { id: 'none', label: 'None' },
                  { id: 'light', label: 'Light or now and then' },
                  { id: 'regular_cardio', label: 'Regular cardio' },
                  { id: 'regular_strength', label: 'Regular strength training' },
                  { id: 'both', label: 'Both cardio and strength' },
                ].map((opt) => (
                  <TouchableOpacity
                    key={opt.id}
                    style={[styles.choice, pregBefore === opt.id && styles.selected]}
                    onPress={() => setPregBefore(opt.id)}>
                    <Text style={pregBefore === opt.id ? styles.selectedText : styles.text}>{opt.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </View>
      )}

      {is65Plus && (
        <YesNoQuestion
          label="9. Have you had a fall in the last year?"
          value={fallLastYear}
          onChange={setFallLastYear}
        />
      )}

      {askedToFinish && unanswered.length > 0 && (
        <View style={styles.openBox}>
          <Text style={styles.openTitle}>Not answered yet: {unanswered.join(', ')}</Text>
          <Text style={styles.openText}>
            We need every safety answer to make a personal plan. You can answer them now, or continue
            without a plan: the exercise library stays open, and you can finish these later.
          </Text>
        </View>
      )}

      <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
        <Text style={styles.nextButtonText}>
          {askedToFinish && unanswered.length > 0 ? 'Continue without a plan' : 'Next'}
        </Text>
      </TouchableOpacity>
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#ffffff' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 5 },
  subtitle: { fontSize: 14, color: '#666666', marginBottom: 20 },
  questionBlock: { marginBottom: 20 },
  label: { fontSize: 16, marginBottom: 10, fontWeight: '500' },
  buttonRow: { flexDirection: 'row', gap: 10 },
  col: { gap: 10 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 12, borderWidth: 1, borderColor: '#cccccc', borderRadius: 20 },
  choice: { padding: 12, borderWidth: 1, borderColor: '#cccccc', borderRadius: 8, flex: 1, alignItems: 'center' },
  input: { borderWidth: 1, borderColor: '#cccccc', padding: 12, borderRadius: 8, fontSize: 16, marginBottom: 15 },
  selected: { backgroundColor: '#006400', borderColor: '#006400' },
  text: { color: '#000000' },
  selectedText: { color: '#ffffff', fontWeight: 'bold' },
  openBox: { backgroundColor: '#fffbeb', borderWidth: 1, borderColor: '#fcd34d', borderRadius: 8, padding: 12, marginBottom: 10 },
  openTitle: { fontSize: 14, fontWeight: 'bold', color: '#8A5A00', marginBottom: 4 },
  openText: { fontSize: 13, color: '#45514A', lineHeight: 19 },
  nextButton: { backgroundColor: '#000000', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  nextButtonText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
});