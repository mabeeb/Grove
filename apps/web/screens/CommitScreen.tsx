// After the plan is made: Ayo celebrates, shows the plan in one line, and asks for an optional
// streak goal, committed by pressing and holding (Questionnaire.md, P9; owner decision 23 Nov 2026).
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { useUser } from '../utils/UserContext';
import { setStreakGoal, startTracking } from '../utils/streaks';
import { Button, Chip, GuidedScreen, Hint, useReaction } from '../components/Guided';
import { type, useTokens } from '../theme';

const LEVEL_NAME: Record<string, string> = { g: 'Gentle', m: 'Moderate', c: 'Challenging' };
const GOALS = [
  { weeks: 2, label: '2 weeks · A good start' },
  { weeks: 4, label: '4 weeks · Strong habit' },
  { weeks: 8, label: '8 weeks · Real routine' },
];
const HOLD_MS = 1200;

export default function CommitScreen({ navigation }: any) {
  const t = useTokens();
  const { plan, answers } = useUser();
  const { reaction, react } = useReaction();
  const [goal, setGoal] = useState(4);
  const [committed, setCommitted] = useState(false);
  const fill = useRef(new Animated.Value(0)).current;
  const name = answers?.nickname?.trim();

  useEffect(() => { startTracking().catch(() => {}); }, []);

  const goHome = () => navigation.reset({ index: 0, routes: [{ name: 'Home' }] });

  const startHold = () => {
    if (committed) return;
    Animated.timing(fill, { toValue: 1, duration: HOLD_MS, easing: Easing.linear, useNativeDriver: false }).start();
  };
  const stopHold = () => {
    if (committed) return;
    fill.stopAnimation();
    Animated.timing(fill, { toValue: 0, duration: 150, useNativeDriver: false }).start();
  };
  const commit = async () => {
    if (committed) return;
    setCommitted(true);
    fill.setValue(1);
    await setStreakGoal(goal).catch(() => {});
    react(`${goal} weeks. I'll be cheering for you!`, 'cheer', goHome, 2000);
  };

  const ready = plan?.status === 'plan';
  const level = ready ? LEVEL_NAME[String(plan?.level)] || String(plan?.level) : '';
  const days = ready ? plan?.schedule?.length ?? plan?.days : null;
  const minutes = ready ? plan?.raw?.chosen_minutes ?? answers?.minutes : null;

  return (
    <GuidedScreen section="Your plan" big mood="cheer" reaction={reaction}
      say={ready ? `Your plan is ready${name ? `, ${name}` : ''}!` : 'Your answers are saved.'}
      sub={ready ? undefined : plan?.message}
      footer={<Button label={committed ? 'Committed!' : 'Maybe later'} ghost onPress={goHome} disabled={committed} />}>
      {ready && (
        <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.line }]}>
          <Text style={[type.label, { color: t.text3 }]}>Your plan</Text>
          <Text style={[type.subheading, { color: t.text }]}>
            Normal workout{days ? `, ${days} days a week` : ''}{minutes ? `, ${minutes} minutes` : ''}
          </Text>
          <Text style={[type.bodySmall, { color: t.text2 }]}>
            Starts at {level}. It grows a step when your weekly reviews say it's going well.
          </Text>
        </View>
      )}

      <Text style={[type.body, { color: t.text, textAlign: 'center', fontWeight: '600' }]}>Pick a streak goal</Text>
      <Text style={[type.note, { color: t.text3, textAlign: 'center' }]}>Weeks in a row of finishing your planned sessions.</Text>
      <View style={styles.chips}>
        {GOALS.map((g) => <Chip key={g.weeks} label={g.label} selected={goal === g.weeks} onPress={() => !committed && setGoal(g.weeks)} />)}
      </View>

      <Pressable
        onPressIn={startHold}
        onPressOut={stopHold}
        onLongPress={commit}
        delayLongPress={HOLD_MS}
        accessibilityRole="button"
        accessibilityLabel="Press and hold to commit to your streak goal"
        accessibilityHint="Hold for about one second"
        style={[styles.hold, { borderColor: t.primary, backgroundColor: t.fill }]}>
        <Animated.View style={[styles.holdFill, { backgroundColor: t.primarySoft,
          height: fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
        <Text style={[type.bodySmall, { color: t.primaryText, fontWeight: '600', textAlign: 'center' }]}>
          {committed ? 'Committed!' : 'Press and hold\nto commit'}
        </Text>
      </Pressable>
      <Hint>Rest days and sick days never break a streak.</Hint>
    </GuidedScreen>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  hold: { width: 150, height: 150, borderRadius: 75, borderWidth: 3, alignSelf: 'center', alignItems: 'center',
    justifyContent: 'center', overflow: 'hidden', marginTop: 4 },
  holdFill: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
