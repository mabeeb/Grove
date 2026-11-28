import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { saveData, getData, STORAGE_KEYS } from '../utils/storage';
import { Button, Chip, GuidedScreen, Hint, OptionCard, SECTIONS, useReaction } from '../components/Guided';
import { DatePicker } from '../components/DatePicker';
import { Avatar, AvatarLook, DEFAULT_LOOK, HAIR_STYLES, SKIN_TONES } from '../components/Avatar';
import { type, useTokens } from '../theme';


function calculateAge(dob: string): number {
  const [y, m, d] = dob.split('-').map(Number);
  const today = new Date();
  let age = today.getFullYear() - y;
  const monthDiff = today.getMonth() + 1 - m;
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < d)) age--;
  return age;
}

function isValidCalendarDate(iso: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

const STEPS = ['welcome', 'name', 'avatar', 'dob', 'gender'] as const;

export default function OnboardingScreen({ navigation }: any) {
  const t = useTokens();
  const { reaction, react, clear } = useReaction();
  const [step, setStep] = useState(0);
  const [nickname, setNickname] = useState('');
  const [look, setLook] = useState<AvatarLook>(DEFAULT_LOOK);
  // Date of birth starts empty: a pre-filled date would quietly set someone's age
  // (it decides the under-13, teen and 65+ rules), so the person must enter their own.
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('');
  const [error, setError] = useState('');

  const go = (n: number) => { clear(); setError(''); setStep(n); };
  const next = () => go(step + 1);
  const back = () => (step > 0 ? go(step - 1) : navigation.canGoBack() ? navigation.goBack() : undefined);
  const name = nickname.trim();

  const getSelectedIsoDate = () => dob;

  const checkDob = () => {
    const finalDob = getSelectedIsoDate();
    if (!isValidCalendarDate(finalDob)) {
      setError('Please enter your full date of birth: day, month and year.');
      return;
    }
    if (calculateAge(finalDob) < 13) {
      setError("This app is for ages 13 and over. We can't make an account or a personal plan for anyone under 13. Entered the wrong date? Change it above.");
      react('This app is for ages 13 and over.', 'serious', undefined, 60000);
      return;
    }
    react('Got it.', 'nod', next, 900);
  };

  const finish = async (chosenGender: string) => {
    const finalDob = getSelectedIsoDate();
    const age = calculateAge(finalDob);
    const existing = (await getData(STORAGE_KEYS.USER_ANSWERS)) || {};
    await saveData(STORAGE_KEYS.USER_ANSWERS, { ...existing, nickname: name, date_of_birth: finalDob, gender: chosenGender });
    await saveData(STORAGE_KEYS.AVATAR, look);
    // Ages 13 to 17 see the parent or guardian consent screen first.
    navigation.navigate(age < 18 ? 'TeenConsent' : 'HealthCheck');
  };

  const id = STEPS[step];
  const common = { section: SECTIONS[0], sectionIndex: 0, step, steps: STEPS.length, reaction, onBack: step > 0 ? back : undefined };

  if (id === 'welcome') {
    return (
      <GuidedScreen {...common} big mood="cheer"
        say="Hi! I'm Ayo. I'll ask a few questions and build a plan that's safe for you and fits your home."
        footer={<Button label="Let's start" onPress={next} />}>
        <Hint>Takes about 4 minutes. Your health answers stay on your phone.</Hint>
      </GuidedScreen>
    );
  }

  if (id === 'name') {
    return (
      <GuidedScreen {...common} say="What should I call you?" sub="A name or nickname. Only you see it."
        footer={<Button label="Next" onPress={() => react(name ? `Nice to meet you, ${name}!` : 'Nice to meet you!', 'hop', next, 1200)} />}>
        <TextInput
          style={[styles.input, { borderColor: t.lineStrong, color: t.text, backgroundColor: t.surface }]}
          value={nickname}
          onChangeText={setNickname}
          placeholder="Name or nickname (optional)"
          placeholderTextColor={t.text3}
          autoComplete="nickname"
          accessibilityLabel="Name or nickname"
          returnKeyType="next"
        />
        <Hint>You can change it later.</Hint>
      </GuidedScreen>
    );
  }

  if (id === 'avatar') {
    return (
      <GuidedScreen {...common} say="Let's make your avatar. It cheers you on and shows your streak."
        sub="It never changes body shape. It earns outfits instead."
        footer={<>
          <Button label="This is me" onPress={() => react('Looking good!', 'hop', next, 1000)} />
          <Button label="Skip for now" ghost onPress={next} />
        </>}>
        <View style={{ alignItems: 'center' }}><Avatar look={look} size={140} /></View>
        <Text style={[type.label, { color: t.text3 }]}>Skin tone</Text>
        <View style={styles.row}>
          {SKIN_TONES.map((c, i) => (
            <Pressable key={c} onPress={() => setLook({ ...look, tone: i })} accessibilityRole="button"
              accessibilityLabel={`Skin tone ${i + 1}`} accessibilityState={{ selected: look.tone === i }}
              style={[styles.swatch, { backgroundColor: c, borderColor: look.tone === i ? t.primary : 'transparent' }]} />
          ))}
        </View>
        <Text style={[type.label, { color: t.text3 }]}>Hair</Text>
        <View style={styles.row}>
          {HAIR_STYLES.map((h) => (
            <Chip key={h.id} label={h.label} selected={look.hair === h.id} onPress={() => setLook({ ...look, hair: h.id })} />
          ))}
        </View>
      </GuidedScreen>
    );
  }

  if (id === 'dob') {
    return (
      <GuidedScreen {...common} say="What's your date of birth?" sub="It sets the right rules for your age. It stays private."
        footer={<Button label="Next" onPress={checkDob} />}>
        <DatePicker label="Date of birth" value={dob} onChange={(iso) => { setDob(iso); setError(''); clear(); }}
          minYear={1920} maxYear={new Date().getFullYear()} />
        {error ? <Text style={[type.bodySmall, { color: t.danger, fontWeight: '600' }]}>{error}</Text> : null}
      </GuidedScreen>
    );
  }

  // gender
  return (
    <GuidedScreen {...common} say="What's your gender?" sub="It decides which health questions apply to you.">
      {[
        { id: 'male', label: 'Male' },
        { id: 'female', label: 'Female' },
        { id: 'prefer_not', label: 'Prefer not to say' },
      ].map((o) => (
        <OptionCard key={o.id} title={o.label} selected={gender === o.id}
          onPress={() => { setGender(o.id); react('Thanks. Now a quick health check.', 'nod', () => finish(o.id), 1300); }} />
      ))}
    </GuidedScreen>
  );
}

const styles = StyleSheet.create({
  input: { borderWidth: 1.5, paddingVertical: 13, paddingHorizontal: 14, borderRadius: 12, fontSize: 17 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  swatch: { width: 44, height: 44, borderRadius: 22, borderWidth: 3 },
});
