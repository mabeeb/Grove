import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { saveData, getData, STORAGE_KEYS } from '../utils/storage';
import { useUser } from '../utils/UserContext';
import { Button, GuidedScreen, Hint, OptionCard, SECTIONS, useReaction } from '../components/Guided';
import { DEFAULT_LOOK } from '../components/Avatar';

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

// Name and date of birth are already collected at sign-up (email or Google confirmation),
// so the questionnaire starts at welcome and goes straight to gender.
const STEPS = ['welcome', 'gender'] as const;

export default function OnboardingScreen({ navigation }: any) {
  const { accountUser } = useUser();
  const { reaction, react, clear } = useReaction();
  const [step, setStep] = useState(0);
  const [gender, setGender] = useState('');

  const go = (n: number) => { clear(); setStep(n); };
  const next = () => go(step + 1);
  const back = () => (step > 0 ? go(step - 1) : navigation.canGoBack() ? navigation.goBack() : undefined);

  const finish = async (chosenGender: string) => {
    const existing = (await getData(STORAGE_KEYS.USER_ANSWERS)) || {};
    const finalNickname = accountUser?.nickname?.trim() || existing.nickname || '';
    const finalDob = accountUser?.date_of_birth || existing.date_of_birth || '';
    const age = isValidCalendarDate(finalDob) ? calculateAge(finalDob) : 18;
    await saveData(STORAGE_KEYS.USER_ANSWERS, {
      ...existing,
      nickname: finalNickname,
      date_of_birth: finalDob,
      gender: chosenGender,
    });
    // Keep an avatar made earlier (in Me, or before 29 Nov 2026) when the questionnaire is retaken.
    if (!(await getData(STORAGE_KEYS.AVATAR))) await saveData(STORAGE_KEYS.AVATAR, DEFAULT_LOOK);
    // Teen guardian consent is already collected at sign-up; only show TeenConsent if missing.
    const needsTeenConsent = age < 18 && !accountUser && !existing.teen_consent;
    navigation.navigate(needsTeenConsent ? 'TeenConsent' : 'HealthCheck');
  };

  const id = STEPS[step];
  const common = { section: SECTIONS[0], sectionIndex: 0, step, steps: STEPS.length, reaction, onBack: step > 0 ? back : undefined };

  if (id === 'welcome') {
    return (
      <GuidedScreen {...common} big mood="cheer"
        say="Hi! I'm Fola. I'll ask a few questions and build a plan that's safe for you and fits your home."
        footer={<Button label="Let's start" onPress={next} />}>
        <Hint>Takes about 4 minutes. Your health answers are saved to your account, and only you see them.</Hint>
      </GuidedScreen>
    );
  }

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

const styles = StyleSheet.create({});
