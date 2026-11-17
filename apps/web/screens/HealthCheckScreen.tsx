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

export default function HealthCheckScreen({ navigation }: any) {
  const [gender, setGender] = useState('male');
  const [is65Plus, setIs65Plus] = useState(false);

  const [painMode, setPainMode] = useState<'none' | 'areas'>('none');
  const [injuryAreas, setInjuryAreas] = useState<string[]>([]);

  const [chestPain, setChestPain] = useState('no');
  const [dizziness, setDizziness] = useState('no');
  const [heartOrBp, setHeartOrBp] = useState('no');
  const [doctorLimits, setDoctorLimits] = useState('no');
  const [clearedByDoctor, setClearedByDoctor] = useState(false);

  const [otherCondition, setOtherCondition] = useState('no');
  const [sickToday, setSickToday] = useState('no');

  const [pregChoice, setPregChoice] = useState('no');
  const [dueDate, setDueDate] = useState('');
  const [pregComplication, setPregComplication] = useState('no');
  const [pregBefore, setPregBefore] = useState('light');
  const [postCleared, setPostCleared] = useState('no');

  const [fallLastYear, setFallLastYear] = useState('no');

  useEffect(() => {
    getData(STORAGE_KEYS.USER_ANSWERS).then((ans) => {
      if (ans?.gender) setGender(ans.gender);
      if (ans?.date_of_birth) {
        const birthYear = parseInt(ans.date_of_birth.slice(0, 4), 10);
        if (!isNaN(birthYear) && new Date().getFullYear() - birthYear >= 65) {
          setIs65Plus(true);
        }
      }
    });
  }, []);

  const toggleInjuryArea = (id: string) => {
    setInjuryAreas((prev) => (prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]));
  };

  const handleNext = async () => {
    const existingAnswers = (await getData(STORAGE_KEYS.USER_ANSWERS)) || {};

    const redFlags: string[] = [];
    if (chestPain === 'yes') redFlags.push('chest_pain');
    if (dizziness === 'yes') redFlags.push('dizziness');
    if (heartOrBp === 'yes') redFlags.push('heart_or_bp');
    if (doctorLimits === 'yes') redFlags.push('doctor_limits');

    let pregnancy_status = 'no';
    let pregnancy: any = null;
    let after_birth: any = null;

    if (gender !== 'male') {
      if (pregChoice === 'pregnant') {
        pregnancy_status = 'yes';
        pregnancy = {
          due_date: dueDate.trim(),
          complication: pregComplication === 'yes',
          before: pregBefore,
        };
      } else if (pregChoice === 'after_birth') {
        pregnancy_status = 'no';
        after_birth = {
          cleared: postCleared === 'yes',
          before: pregBefore,
        };
      } else if (pregChoice === 'prefer_not_to_say') {
        pregnancy_status = 'prefer_not_to_say';
      } else {
        pregnancy_status = 'no';
      }
    }

    const updatedAnswers = {
      ...existingAnswers,
      red_flags: redFlags,
      cleared_by_doctor: clearedByDoctor,
      other_condition: otherCondition === 'yes',
      injury_areas: painMode === 'areas' ? injuryAreas : [],
      sick_today: sickToday === 'yes',
      pregnancy_status,
      pregnancy,
      after_birth,
      ...(is65Plus ? { fall_last_year: fallLastYear === 'yes' } : {}),
    };

    await saveData(STORAGE_KEYS.USER_ANSWERS, updatedAnswers);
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

      {gender !== 'male' && (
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

      <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
        <Text style={styles.nextButtonText}>Next</Text>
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
  nextButton: { backgroundColor: '#000000', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  nextButtonText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
});