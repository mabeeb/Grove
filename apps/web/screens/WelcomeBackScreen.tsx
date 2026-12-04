import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ayo } from '../components/Guide';
import { Button } from '../components/Guided';
import { Card, Eyebrow, Note, Page, Pill } from '../components/ui';
import { useTokens, type } from '../theme';
import { useUser } from '../utils/UserContext';
import { getProgressionState, markReturnHandled, returnAfterBreakProgression, ReturnAfterBreakResult } from '../utils/progressionSync';
import { initialState, LEVEL_NAMES, ProgressionState } from '../utils/weeklyProgression';

function changeText(result: ReturnAfterBreakResult): { title: string; detail: string } {
  if (result.change === 'none') {
    return {
      title: 'Your plan stays safe',
      detail: 'You were already at the lowest safe step, so nothing is taken away.',
    };
  }
  if (result.level_changed) {
    return {
      title: 'Back to the start of the level below',
      detail: 'A long break is treated as a fresh start at a gentler level.',
    };
  }
  return {
    title: result.steps_back === 2 ? 'Two steps back' : 'One step back',
    detail: 'We eased your plan so the next week feels manageable.',
  };
}

export default function WelcomeBackScreen({ navigation, route }: any) {
  const t = useTokens();
  const insets = useSafeAreaInsets();
  const { answers, plan, regeneratePlan } = useUser();
  const lastWorkoutDate = typeof route?.params?.lastWorkoutDate === 'string' ? route.params.lastWorkoutDate : '';
  const [before, setBefore] = useState<ProgressionState | null>(null);
  const [result, setResult] = useState<ReturnAfterBreakResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    async function run() {
      setError(null);
      try {
        const saved = await getProgressionState();
        const state = saved || (plan?.level ? initialState(plan.level as any, 1) : initialState());
        if (active) setBefore(state);
        const response = await returnAfterBreakProgression({ state, lastWorkoutDate });
        if (!active) return;
        setResult(response);
        await markReturnHandled(lastWorkoutDate);
        if (answers) await regeneratePlan(answers, response.state);
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'Could not update your plan.');
      }
    }
    run();
    return () => { active = false; };
  }, [attempt, lastWorkoutDate]);

  const goHome = () => navigation.navigate('Home', { screen: 'Today' });

  if (!result) {
    return (
      <Page padTop={insets.top + 24}>
        <View style={{ alignItems: 'center', paddingVertical: 40 }}>
          <Ayo mood="cheer" size={120} />
          <Text style={[type.title, { color: t.text, textAlign: 'center' }]}>Welcome back</Text>
          {error ? (
            <>
              <Note tone="danger">{error}</Note>
              <Button label="Try again" onPress={() => setAttempt((value) => value + 1)} />
              <Button variant="ghost" label="Back to Today" onPress={goHome} />
            </>
          ) : (
            <ActivityIndicator size="large" color={t.primary} />
          )}
        </View>
      </Page>
    );
  }

  const copy = changeText(result);
  return (
    <Page padTop={insets.top + 20}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
        <Ayo mood="cheer" size={84} />
        <View style={{ flex: 1, gap: 4 }}>
          <Eyebrow>Welcome back</Eyebrow>
          <Text style={[type.bodySmall, { color: t.text2 }]}>
            You’ve been away for {result.weeks_off} {result.weeks_off === 1 ? 'week' : 'weeks'}. That happens.
          </Text>
        </View>
      </View>
      <Card>
        <Pill tone="soft" label={copy.title} />
        <Text style={[type.bodySmall, { color: t.text2 }]}>{copy.detail}</Text>
        {before ? (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1, backgroundColor: t.fill, borderRadius: 12, padding: 12, gap: 2 }}>
              <Text style={[type.note, { color: t.text3 }]}>Before</Text>
              <Text style={[type.subheading, { color: t.text }]}>{LEVEL_NAMES[before.level]}</Text>
              <Text style={[type.note, { color: t.text2 }]}>Step {before.step} · {before.sets ?? 1} {(before.sets ?? 1) === 1 ? 'set' : 'sets'}</Text>
            </View>
            <View style={{ flex: 1, backgroundColor: t.primarySoft, borderRadius: 12, padding: 12, gap: 2 }}>
              <Text style={[type.note, { color: t.text3 }]}>Now</Text>
              <Text style={[type.subheading, { color: t.text }]}>{LEVEL_NAMES[result.state.level]}</Text>
              <Text style={[type.note, { color: t.text2 }]}>Step {result.state.step} · {result.state.sets ?? 1} {(result.state.sets ?? 1) === 1 ? 'set' : 'sets'}</Text>
            </View>
          </View>
        ) : null}
        <Eyebrow>Weekly reviews start again</Eyebrow>
        <Text style={[type.note, { color: t.text3 }]}>So we learn how the plan feels now.</Text>
      </Card>
      <Note tone="info">
        Under 2 weeks: no change · 2–3 weeks: one step back · 4–7 weeks: two steps back · 8 weeks or more: the start of the level below.
      </Note>
      <Button label="Let’s go" onPress={goHome} />
    </Page>
  );
}
