import React, { useState } from 'react';
import { ActivityIndicator, Text } from 'react-native';
import { getData, STORAGE_KEYS } from '../utils/storage';
import { useUser, UserAnswersWithConsent } from '../utils/UserContext';
import { Button, GuidedScreen, OptionCard, SECTIONS, useReaction } from '../components/Guided';
import { type, useTokens } from '../theme';

export default function DailyHabitsScreen({ navigation }: any) {
  const t = useTokens();
  const { registerUser } = useUser();
  const { reaction, react, clear } = useReaction();
  const [mostlySitting, setMostlySitting] = useState('mostly_sitting');
  const [sleepHours, setSleepHours] = useState('6-8');
  const [sleepQuality, setSleepQuality] = useState('ok');
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const steps = ['sitting', 'sleepHours', 'sleepQuality', 'making'];
  const step = Math.min(index, steps.length - 1);
  const id = steps[step];
  const next = () => { clear(); setIndex(step + 1); };
  const back = () => (step > 0 && !loading ? (clear(), setIndex(step - 1)) : step === 0 && navigation.canGoBack() && navigation.goBack());

  const finish = async (quality: string) => {
    setIndex(steps.length - 1);
    const existingAnswers = (await getData(STORAGE_KEYS.USER_ANSWERS)) || {};
    const updatedAnswers = {
      ...existingAnswers,
      mostly_sitting: mostlySitting === 'mostly_sitting',
      sleep_hours: sleepHours,
      sleep_quality: quality,
    } as UserAnswersWithConsent;

    setLoading(true);
    setError('');
    try {
      await registerUser(updatedAnswers);
      navigation.reset({ index: 0, routes: [{ name: 'Commit' }] });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to generate plan. Please try again.');
      console.error('Plan generation failed:', e);
    } finally {
      setLoading(false);
    }
  };

  const common = { section: SECTIONS[5], sectionIndex: 5, step, steps: steps.length, reaction, onBack: loading ? undefined : back };

  switch (id) {
    case 'sitting':
      return (
        <GuidedScreen {...common} say="Is your day mostly sitting, or mostly on your feet?">
          <OptionCard title="Mostly sitting" selected={mostlySitting === 'mostly_sitting'}
            onPress={() => { setMostlySitting('mostly_sitting'); react("I'll add short movement breaks, rest days too.", 'nod', next); }} />
          <OptionCard title="Mostly on my feet" selected={mostlySitting === 'mostly_on_feet'}
            onPress={() => { setMostlySitting('mostly_on_feet'); react('Got it.', 'nod', next, 900); }} />
        </GuidedScreen>
      );
    case 'sleepHours':
      return (
        <GuidedScreen {...common} say="How many hours do you usually sleep?" sub="For your own history. It never changes your plan.">
          {[{ id: '<6', label: 'Under 6' }, { id: '6-8', label: '6 to 8' }, { id: '>8', label: 'Over 8' }].map((o) => (
            <OptionCard key={o.id} title={o.label} selected={sleepHours === o.id}
              onPress={() => { setSleepHours(o.id); react('Thanks.', 'nod', next, 800); }} />
          ))}
        </GuidedScreen>
      );
    case 'sleepQuality':
      return (
        <GuidedScreen {...common} say="How well do you usually sleep?" sub="For your own history.">
          {[{ id: 'poor', label: 'Poor' }, { id: 'ok', label: 'OK' }, { id: 'good', label: 'Good' }].map((o) => (
            <OptionCard key={o.id} title={o.label} selected={sleepQuality === o.id}
              onPress={() => { setSleepQuality(o.id); react('That was the last question!', 'hop', () => finish(o.id), 1200); }} />
          ))}
        </GuidedScreen>
      );
    default:
      return (
        <GuidedScreen {...common} big mood={error ? 'care' : 'think'}
          say={error ? "Something went wrong making your plan." : 'Making your plan…'}
          sub={error || 'This takes a few seconds.'}
          footer={error ? <Button label="Try again" onPress={() => finish(sleepQuality)} /> : undefined}>
          {loading ? <ActivityIndicator size="large" color={t.primary} /> : null}
          {error ? <Text style={[type.note, { color: t.text3, textAlign: 'center' }]}>Check your connection, then try again.</Text> : null}
        </GuidedScreen>
      );
  }
}
