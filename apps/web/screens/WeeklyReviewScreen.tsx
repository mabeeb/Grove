import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ayo } from '../components/Guide';
import { Button, OptionCard } from '../components/Guided';
import { Adire, Card, Eyebrow, Note, Page, Pill } from '../components/ui';
import { useTokens, type } from '../theme';
import { useUser } from '../utils/UserContext';
import { clearPendingHarder, isHarderGateUnlocked, getLessonProgress } from '../utils/lessonProgress';
import { localIsoDate } from '../utils/planEngine';
import { closeWeekProgression, CloseWeekResult, getProgressionState, markReviewedWeek } from '../utils/progressionSync';
import { initialState, LEVEL_NAMES, ProgressionState, RATINGS, Rating } from '../utils/weeklyProgression';
import { weekKeyForDate } from '../utils/weeklyReview';
import { awardReview, getPointsLedger, nextBonusStepWeek, weekBonusFor, weekStreakBonus } from '../utils/points';
import { fetchStreaks } from '../utils/streaks';

type Step = 'rating' | 'regions' | 'result';
type Region = 'upper' | 'lower' | 'core';

const RATING_COPY: Record<Rating, { title: string; detail: string }> = {
  too_easy: { title: 'Too easy', detail: 'Most sessions felt lighter than they should.' },
  just_right: { title: 'Just right', detail: 'Most sessions felt like the right level.' },
  too_hard: { title: 'Too hard', detail: 'Most sessions felt harder than they should.' },
};

const REGION_COPY: Record<Region, string> = {
  upper: 'Upper body',
  lower: 'Lower body',
  core: 'Core',
};

function changeLabel(result: CloseWeekResult): string {
  if (result.change !== 'up') return result.change === 'down' ? 'Easier next week' : 'No step change';
  if (result.change_kind === 'next_level') return 'Level up';
  if (result.change_kind === 'harder') return 'A harder step';
  return 'One more set';
}

export default function WeeklyReviewScreen({ navigation, route }: any) {
  const t = useTokens();
  const insets = useSafeAreaInsets();
  const { answers, plan, regeneratePlan } = useUser();
  const weekKey = typeof route?.params?.weekKey === 'string' ? route.params.weekKey : weekKeyForDate(localIsoDate());
  const reason = route?.params?.reason === 'week_ended' ? 'week_ended' : 'last_session_done';

  const [state, setState] = useState<ProgressionState | null>(null);
  const [step, setStep] = useState<Step>('rating');
  const [rating, setRating] = useState<Rating | null>(null);
  const [regions, setRegions] = useState<Partial<Record<Region, Rating>>>({});
  const [result, setResult] = useState<CloseWeekResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fullWeek, setFullWeek] = useState<{ points: number; streak: number } | null>(null);
  const [reviewPoints, setReviewPoints] = useState(0);

  useEffect(() => {
    getProgressionState()
      .then((saved) => setState(saved || (plan?.level ? initialState(plan.level as any, 1) : initialState())))
      .catch(() => setState(plan?.level ? initialState(plan.level as any, 1) : initialState()));
  }, [plan?.level]);

  const submit = async (chosenRating: Rating | null) => {
    if (!answers || !state || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const response = await closeWeekProgression({
        answers,
        state,
        rating: chosenRating,
        region_ratings: regions as Partial<Record<'upper' | 'lower' | 'core', Rating>>,
      });
      setState(response.state);
      setResult(response);
      await markReviewedWeek(weekKey);
      // Points: +3 for the review (once a week), and the "Full week" moment when every planned
      // session of the reviewed week was done (the week streak bonus is given by the streak check).
      // "Skip review" sends no rating: skipping is not a review, so it earns nothing.
      const reviewEvent = chosenRating ? await awardReview(weekKey, new Date(), { rating: chosenRating, change: response.change }).catch(() => null) : null;
      setReviewPoints(reviewEvent?.points ?? 0);
      const trainingDays = plan?.status === 'plan' ? (plan.schedule || []).map((d) => d.weekday) : [];
      if (trainingDays.length > 0 && weekKey === weekKeyForDate(localIsoDate())) {
        await fetchStreaks(trainingDays).catch(() => null);
      }
      const ledger = await getPointsLedger().catch(() => null);
      setFullWeek(ledger ? weekBonusFor(ledger, weekKey) : null);
      if (response.change_kind === 'harder') {
        const progress = await getLessonProgress();
        if (isHarderGateUnlocked(progress)) await clearPendingHarder();
      }
      await regeneratePlan(answers, response.state);
      setStep('result');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not close this week.');
    } finally {
      setSubmitting(false);
    }
  };

  const goHome = () => navigation.navigate('Home', { screen: 'Today' });
  const levelName = state ? LEVEL_NAMES[state.level] : 'Your plan';

  if (step === 'result' && result) {
    const levelUp = result.change === 'up';
    const nextLabel = changeLabel(result);
    return (
      <Adire style={{ flex: 1 }}>
        {levelUp ? (
          <Page bg="transparent" padTop={insets.top + 24} gap={16}>
            <View style={styles.celebrate}>
              <Ayo mood="cheer" size={140} />
            </View>
            <Pill tone="glass" label="Level up" />
            <Text style={[type.display, { color: t.onForest }]}>{nextLabel}</Text>
            <Text style={[type.body, { color: t.onForestMuted }]}>
              Your next week follows what the plan engine returned, not a guess from today.
            </Text>
          </Page>
        ) : null}
        <Page bg="transparent" padTop={levelUp ? 0 : insets.top + 24} gap={14}>
          {fullWeek && fullWeek.points > 0 ? (
            <Card>
              <View style={styles.fullWeekRow}>
                <Ayo mood="cheer" size={64} />
                <View style={{ flex: 1, gap: 4 }}>
                  <Eyebrow>Full week done</Eyebrow>
                  {fullWeek.streak > 0 ? (
                    <Text style={[type.heading, { color: t.text }]}>Week streak: {fullWeek.streak}</Text>
                  ) : null}
                  <Pill tone="streak" label={`+${fullWeek.points} streak bonus`} />
                </View>
              </View>
              {fullWeek.streak > 0 ? (
                <Text style={[type.note, { color: t.text2 }]}>
                  Keep it going: +{weekStreakBonus(nextBonusStepWeek(fullWeek.streak))} from week {nextBonusStepWeek(fullWeek.streak)}.
                </Text>
              ) : null}
              {reviewPoints > 0 ? (
                <Text style={[type.note, { color: t.text2 }]}>+{reviewPoints} for your weekly review.</Text>
              ) : null}
            </Card>
          ) : reviewPoints > 0 ? (
            <Pill tone="glass" label={`+${reviewPoints} points for your weekly review`} />
          ) : null}
          <Card>
            <Eyebrow>Your next week</Eyebrow>
            <Text style={[type.heading, { color: t.text }]}>{nextLabel}</Text>
            <View style={styles.columns}>
              <View style={[styles.column, { backgroundColor: t.fill }]}>
                <Text style={[type.note, { color: t.text3 }]}>This week</Text>
                <Text style={[type.subheading, { color: t.text }]}>{levelName}</Text>
                <Text style={[type.note, { color: t.text2 }]}>Step {state?.step ?? 1} · {state?.sets ?? 1} {(state?.sets ?? 1) === 1 ? 'set' : 'sets'}</Text>
              </View>
              <View style={[styles.column, { backgroundColor: t.primarySoft }]}>
                <Text style={[type.note, { color: t.text3 }]}>Next week</Text>
                <Text style={[type.subheading, { color: t.text }]}>{LEVEL_NAMES[result.state.level]}</Text>
                <Text style={[type.note, { color: t.text2 }]}>Step {result.state.step} · {result.state.sets} {(result.state.sets) === 1 ? 'set' : 'sets'}</Text>
              </View>
            </View>
            {result.next_week_type === 'easier' ? (
              <Note tone="protect" title="Recovery week">
                Next week takes one set off, never below the level minimum. This is planned, not a step back.
              </Note>
            ) : null}
          </Card>
          <Card>
            <Eyebrow>What changed</Eyebrow>
            <Text style={[type.bodySmall, { color: t.text2 }]}>{result.change_reason.replace(/_/g, ' ')}</Text>
            {result.change === 'up' ? (
              <Text style={[type.bodySmall, { color: t.text2 }]}>
                {result.change_kind === 'harder'
                  ? 'Your sets cannot grow further today, so the plan uses harder versions and small dose increases.'
                  : result.change_kind === 'next_level'
                    ? 'You are moving to the next level with the sets that fit your session time.'
                    : 'Main exercises get one more set.'}
              </Text>
            ) : null}
            {Object.keys(result.region_changes).length > 0 ? (
              <Text style={[type.note, { color: t.text3 }]}>
                Region notes: {Object.entries(result.region_changes).map(([region, change]) => `${region} ${change.replace(/_/g, ' ')}`).join(', ')}
              </Text>
            ) : null}
          </Card>
          <Button variant="mint" label="Back to Today" onPress={goHome} />
          {fullWeek || reviewPoints > 0 ? (
            <Button
              variant="glass"
              label="See my points"
              onPress={() => navigation.navigate('Home', { screen: 'Progress', params: { tab: 'points' } })}
            />
          ) : null}
        </Page>
      </Adire>
    );
  }

  return (
    <Page padTop={insets.top + 18}>
      <View style={styles.header}>
        <Ayo mood={step === 'rating' ? 'idle' : 'nod'} size={96} />
        <View style={{ flex: 1, gap: 4 }}>
          <Eyebrow>{reason === 'week_ended' ? 'Weekly review' : 'Week complete'}</Eyebrow>
          <Text style={[type.title, { color: t.text }]}>How did this week feel?</Text>
          <Text style={[type.bodySmall, { color: t.text2 }]}>
            Your answer is used by the plan engine. It never changes today's workout.
          </Text>
        </View>
      </View>

      {error ? <Note tone="danger">{error}</Note> : null}
      {state ? (
        <View style={styles.meter}>
          <Pill tone="soft" label={`${levelName} · Step ${state.step}`} />
          <Text style={[type.note, { color: t.text3 }]}>Week {Math.min(4, state.weeks_on_step + 1)} of 4 before a step can be considered</Text>
          <View style={[styles.meterTrack, { backgroundColor: t.line }]}>
            <View style={[styles.meterFill, { backgroundColor: t.primary, width: `${Math.min(100, ((state.weeks_on_step % 4) + 1) * 25)}%` }]} />
          </View>
        </View>
      ) : null}

      {step === 'rating' ? (
        <Card>
          <Text style={[type.subheading, { color: t.text }]}>Pick one answer for the whole week</Text>
          <View style={{ gap: 10 }}>
            {RATINGS.map((option) => (
              <OptionCard
                key={option}
                title={RATING_COPY[option].title}
                detail={RATING_COPY[option].detail}
                selected={rating === option}
                onPress={() => setRating(option)}
              />
            ))}
          </View>
          <Button label="Continue" disabled={!rating || submitting} onPress={() => setStep('regions')} />
          <Button variant="ghost" label="Skip review" disabled={submitting} onPress={() => submit(null)} />
        </Card>
      ) : null}

      {step === 'regions' ? (
        <Card>
          <Text style={[type.subheading, { color: t.text }]}>Any area that needs its own note?</Text>
          <Text style={[type.bodySmall, { color: t.text2 }]}>Optional. These adjust that area without changing your whole level.</Text>
          {(Object.keys(REGION_COPY) as Region[]).map((region) => (
            <View key={region} style={styles.region}>
              <Eyebrow>{REGION_COPY[region]}</Eyebrow>
              <View style={styles.chips}>
                {RATINGS.map((option) => {
                  const selected = regions[region] === option;
                  return (
                    <Pressable
                      key={option}
                      onPress={() => setRegions((prev) => ({ ...prev, [region]: option }))}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      style={[styles.chip, { backgroundColor: selected ? t.primarySoft : t.surface, borderColor: selected ? t.primary : t.lineStrong }]}
                    >
                      <Text style={[type.note, { color: selected ? t.primaryText : t.text, fontWeight: selected ? '700' : '500' }]}>
                        {RATING_COPY[option].title}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}
          <Button label="See next week" disabled={submitting} onPress={() => submit(rating)} />
          <Button variant="ghost" label="Back" disabled={submitting} onPress={() => setStep('rating')} />
        </Card>
      ) : null}

      <Note tone="info">
        The weekly review opens after your last planned session is done, or the next time you open the app after the week ends.
      </Note>
    </Page>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  celebrate: { alignItems: 'center', paddingTop: 24 },
  fullWeekRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  meter: { gap: 8 },
  meterTrack: { height: 8, borderRadius: 4, overflow: 'hidden' },
  meterFill: { height: '100%', borderRadius: 4 },
  columns: { flexDirection: 'row', gap: 8 },
  column: { flex: 1, borderRadius: 12, padding: 12, gap: 2 },
  region: { gap: 8 },
  chips: { flexDirection: 'row', gap: 6 },
  chip: { flex: 1, minHeight: 44, borderRadius: 10, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
});
