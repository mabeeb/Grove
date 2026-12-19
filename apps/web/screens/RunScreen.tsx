import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeepAwake } from 'expo-keep-awake';
import * as Location from 'expo-location';
import * as Speech from 'expo-speech';
import { cardShadow } from '../components/auth/look';
import { Card, Eyebrow, Ground, Icon, Note, Page, Pill } from '../components/ui';
import { Button, Chip, OptionCard } from '../components/Guided';
import { radius, type, useTokens , light } from '../theme';
import {
  autoPauseUpdate,
  currentInterval,
  cuesForPlan,
  formatDistance,
  formatDuration,
  formatPace,
  haversineMeters,
  intervalsCompleted,
  makeRunPlan,
  saveRunSummary,
  type AutoPauseState,
  type RunPoint,
} from '../utils/runTracking';

type Phase = 'setup' | 'running' | 'paused' | 'auto_paused' | 'hurt' | 'summary';

interface PendingSummary {
  seconds: number;
  meters: number;
  intervalsDone: number;
  route: RunPoint[];
  endedEarly: boolean;
}

function intervalLine(label: string, seconds: number): string {
  const minutes = Math.max(1, Math.round(seconds / 60));
  return `${label} ${minutes} min`;
}

export default function RunScreen({ navigation, route }: any) {
  const t = useTokens();
  const insets = useSafeAreaInsets();
  useKeepAwake('run-tracking');

  const params = route?.params || {};
  const plan = useMemo(() => makeRunPlan({
    itemId: params.itemId,
    itemName: params.itemName,
    doseText: params.doseText,
    planLevel: params.planLevel,
    fallbackMinutes: params.fallbackMinutes,
  }), [params.itemId, params.itemName, params.doseText, params.planLevel, params.fallbackMinutes]);
  const cues = useMemo(() => cuesForPlan(plan), [plan]);

  const [phase, setPhase] = useState<Phase>('setup');
  const [spoken, setSpoken] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [distance, setDistance] = useState(0);
  const [weakGps, setWeakGps] = useState(false);
  const [locationOn, setLocationOn] = useState<boolean | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [pending, setPending] = useState<PendingSummary | null>(null);
  const [rating, setRating] = useState<'too_easy' | 'just_right' | 'too_hard' | null>(null);

  const phaseRef = useRef<Phase>('setup');
  const spokenRef = useRef(true);
  const spokenCues = useRef<Set<number>>(new Set());
  const locationRef = useRef<RunPoint | null>(null);
  const lastLocationTime = useRef<number | null>(null);
  const routeRef = useRef<RunPoint[]>([]);
  const subscriptionRef = useRef<Location.LocationSubscription | null>(null);
  const autoPauseRef = useRef<AutoPauseState>({ slowSince: null, autoPaused: false });

  useEffect(() => { phaseRef.current = phase; }, [phase]);
  useEffect(() => { spokenRef.current = spoken; }, [spoken]);

  useEffect(() => () => {
    subscriptionRef.current?.remove();
    Speech.stop().catch(() => undefined);
  }, []);

  const say = (text: string) => {
    if (!spokenRef.current) return;
    Speech.stop().catch(() => undefined);
    try {
      Speech.speak(text, { rate: 0.95 });
    } catch {
      // Speech is a nice-to-have; the visual cues still work.
    }
  };

  useEffect(() => {
    if (phase !== 'running') return;
    const id = setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'running' && phase !== 'auto_paused') return;
    const due = cues
      .map((cue, index) => ({ ...cue, index }))
      .filter((cue) => cue.at <= elapsed && !spokenCues.current.has(cue.index));
    for (const cue of due) {
      spokenCues.current.add(cue.index);
      say(cue.text);
    }
  }, [elapsed, phase, cues]);

  useEffect(() => {
    if (phase !== 'running' || elapsed < plan.totalSeconds) return;
    finishRun(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsed, phase, plan.totalSeconds]);

  const startLocation = async () => {
    let granted = false;
    try {
      const permission = await Location.getForegroundPermissionsAsync();
      const next = permission.granted ? permission : await Location.requestForegroundPermissionsAsync();
      granted = next.granted;
      setPermissionDenied(!next.granted);
    } catch {
      setPermissionDenied(true);
    }
    let services = false;
    try {
      services = granted ? await Location.hasServicesEnabledAsync() : false;
    } catch {
      services = false;
    }
    setLocationOn(services);
    if (!granted || !services) return;
    try {
      const subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 1000,
          distanceInterval: 2,
        },
        (next) => {
          const point = { latitude: next.coords.latitude, longitude: next.coords.longitude };
          const nowMs = Date.now();
          const previous = locationRef.current;
          let speed = typeof next.coords.speed === 'number' && next.coords.speed >= 0 ? next.coords.speed : null;
          if (previous) {
            const segment = haversineMeters(previous, point);
            const seconds = lastLocationTime.current ? Math.max(0.5, (nowMs - lastLocationTime.current) / 1000) : 1;
            if (speed === null) speed = segment / seconds;
            if (segment >= 0.5 && segment <= 80) {
              setDistance((value) => value + segment);
              routeRef.current = [...routeRef.current.slice(-799), point];
            }
          }
          locationRef.current = point;
          lastLocationTime.current = nowMs;
          setWeakGps(typeof next.coords.accuracy === 'number' && next.coords.accuracy > 50);
          const result = autoPauseUpdate(autoPauseRef.current, {
            nowMs,
            speedMps: speed,
            running: phaseRef.current === 'running' || phaseRef.current === 'auto_paused',
          });
          autoPauseRef.current = result.state;
          if (result.change === 'paused' && phaseRef.current === 'running') {
            setPhase('auto_paused');
            say('Paused');
          } else if (result.change === 'resumed' && phaseRef.current === 'auto_paused') {
            setPhase('running');
            say('Back on');
          }
        },
        () => setWeakGps(true)
      );
      subscriptionRef.current = subscription;
    } catch {
      setLocationOn(false);
    }
  };

  const begin = async () => {
    autoPauseRef.current = { slowSince: null, autoPaused: false };
    setElapsed(0);
    setDistance(0);
    setWeakGps(false);
    setRating(null);
    routeRef.current = [];
    locationRef.current = null;
    spokenCues.current = new Set();
    await startLocation();
    setPhase('running');
  };

  const pause = () => {
    autoPauseRef.current = { slowSince: null, autoPaused: false };
    setPhase('paused');
  };

  const resume = () => {
    autoPauseRef.current = { slowSince: null, autoPaused: false };
    setPhase('running');
  };

  const finishRun = (endedEarly: boolean) => {
    setPhase('summary');
    subscriptionRef.current?.remove();
    subscriptionRef.current = null;
    const duration = Math.min(elapsed, plan.totalSeconds);
    setPending({
      seconds: duration,
      meters: distance,
      intervalsDone: intervalsCompleted(plan, duration),
      route: routeRef.current,
      endedEarly,
    });
  };

  const saveAndReturn = async () => {
    const summary = pending || {
      seconds: elapsed,
      meters: distance,
      intervalsDone: intervalsCompleted(plan, elapsed),
      route: routeRef.current,
      endedEarly: elapsed < plan.totalSeconds,
    };
    await saveRunSummary({
      title: plan.title,
      seconds: summary.seconds,
      meters: summary.meters,
      intervalsDone: summary.intervalsDone,
      rating,
      route: summary.route,
    }).catch(() => undefined);
    if (navigation?.canGoBack?.()) navigation.goBack();
    else navigation.navigate('Home');
  };

  const current = currentInterval(plan, elapsed);
  const nextLine = current
    ? current.next
      ? `Next: ${intervalLine(current.next.mode === 'jog' ? 'Jog' : 'Walk', current.next.seconds)}`
      : 'Last interval'
    : '';

  if (phase === 'setup') {
    return (
      <Page padTop={20}>
        <Card>
          <Eyebrow>Before the run</Eyebrow>
          <Text style={[type.heading, { color: t.text }]}>{plan.title}</Text>
          <Text style={[type.bodySmall, { color: t.text2 }]}>
            {plan.note} · {Math.round(plan.totalSeconds / 60)} min
          </Text>
          <OptionCard
            title="Spoken guidance"
            detail="Interval cues and a halfway check."
            selected={spoken}
            tag={spoken ? 'On' : 'Off'}
            onPress={() => setSpoken((value) => !value)}
          />
          <Note tone="lighter" title="Before you go:">
            Water, traffic, daylight.
          </Note>
          <Note tone="info">
            Location is used for distance and pace. Only you can see your route.
          </Note>
          {permissionDenied ? (
            <Note tone="info">Location is off. The run works as a timer with spoken cues.</Note>
          ) : null}
          <Button icon="play" label="Start run" onPress={begin} />
          <Button ghost label="Back to workout" onPress={() => navigation.goBack()} />
          <Text style={[type.note, { color: t.text3 }]}>Screen stays on during your run.</Text>
        </Card>
      </Page>
    );
  }

  if (phase === 'summary') {
    const data = pending || {
      seconds: elapsed,
      meters: distance,
      intervalsDone: intervalsCompleted(plan, elapsed),
      route: [],
      endedEarly: elapsed < plan.totalSeconds,
    };
    return (
      <Page padTop={20}>
        <Card>
          <Eyebrow>Run summary</Eyebrow>
          <Text style={[type.heading, { color: t.text }]}>{data.endedEarly ? 'Run ended for now' : plan.title + ' done'}</Text>
          <View style={styles.statsRow}>
            <View style={[styles.stat, cardShadow, { backgroundColor: t.surface }]}>
              <Text style={[type.heading, { color: t.text }]}>{formatDuration(data.seconds)}</Text>
              <Text style={[type.note, { color: t.text3 }]}>Time</Text>
            </View>
            <View style={[styles.stat, cardShadow, { backgroundColor: t.surface }]}>
              <Text style={[type.heading, { color: t.text }]}>{formatDistance(data.meters)}</Text>
              <Text style={[type.note, { color: t.text3 }]}>Distance</Text>
            </View>
            <View style={[styles.stat, cardShadow, { backgroundColor: t.surface }]}>
              <Text style={[type.heading, { color: t.text }]}>{data.intervalsDone}</Text>
              <Text style={[type.note, { color: t.text3 }]}>Intervals</Text>
            </View>
          </View>
          <Text style={[type.note, { color: t.text3 }]}>
            {data.route.length > 0 ? 'Only you can see it. No map in this version.' : 'Route was not saved.'}
          </Text>
          <Text style={[type.note, { color: t.text3 }]}>
            This run does not add points on its own. Finish the workout to update your session and streak.
          </Text>
        </Card>

        <Card>
          <Eyebrow>How did it feel?</Eyebrow>
          <View style={styles.chips}>
            {([
              { id: 'too_easy', label: 'Too easy' },
              { id: 'just_right', label: 'Just right' },
              { id: 'too_hard', label: 'Too hard' },
            ] as const).map((item) => (
              <Chip key={item.id} label={item.label} selected={rating === item.id} onPress={() => setRating(item.id)} />
            ))}
          </View>
          <Button label="Save and return to workout" onPress={saveAndReturn} />
          <Button ghost label="Skip rating" onPress={saveAndReturn} />
        </Card>
      </Page>
    );
  }

  if (phase === 'hurt') {
    return (
      <Page padTop={20}>
        <Card>
          <Text style={[type.heading, { color: t.text }]}>Something hurts</Text>
          <Note tone="danger">
            Stop and rest. If pain is severe, sudden, or comes with chest pain, dizziness, or trouble breathing, Call emergency services (112 in Nigeria).
          </Note>
          <Button label="End run safely" onPress={() => finishRun(true)} />
          <Button ghost label="Resume run" onPress={resume} />
        </Card>
      </Page>
    );
  }

  const paused = phase === 'paused' || phase === 'auto_paused';
  const bigWord = paused ? 'Paused' : current?.interval.mode === 'jog' ? 'Jog' : 'Walk';
  const remaining = current?.remaining ?? 0;

  return (
    <View style={{ flex: 1 }}>
      <Ground calm />
      <View style={[styles.runScreen, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 16 }]}>
        <View style={styles.runTop}>
          <Pressable onPress={() => finishRun(true)} accessibilityRole="button" accessibilityLabel="End run" style={styles.glassBtn}>
            <Icon name="close" color={t.text} size={20} />
          </Pressable>
          <Pill tone="soft" label={`${formatDuration(elapsed)} total`} />
          <Pressable onPress={() => setPhase('hurt')} accessibilityRole="button" accessibilityLabel="Something hurts" style={styles.glassBtn}>
            <Icon name="alert" color={t.danger} size={20} />
          </Pressable>
        </View>

        <View style={styles.main}>
          <Text style={[type.display, { color: t.text, fontSize: 46, lineHeight: 52, textAlign: 'center' }]}>{bigWord}</Text>
          <View style={[styles.ring, { borderColor: paused ? t.warning : t.primary }]}>
            <Text style={[type.timer, { color: t.text, fontSize: 58, lineHeight: 64 }]}>{formatDuration(remaining)}</Text>
            <Text style={[type.note, { color: t.text2, textAlign: 'center' }]}>
              {paused ? 'You stopped moving. We’ll carry on when you do.' : nextLine}
            </Text>
          </View>
          <View style={styles.statsRow}>
            <View style={[styles.stat, cardShadow, { backgroundColor: t.surface }]}>
              <Text style={[type.heading, { color: t.text }]}>{formatDuration(elapsed)}</Text>
              <Text style={[type.note, { color: t.text2 }]}>Time</Text>
            </View>
            <View style={[styles.stat, cardShadow, { backgroundColor: t.surface }]}>
              <Text style={[type.heading, { color: t.text }]}>{formatDistance(distance)}</Text>
              <Text style={[type.note, { color: t.text2 }]}>Distance</Text>
            </View>
            <View style={[styles.stat, cardShadow, { backgroundColor: t.surface }]}>
              <Text style={[type.heading, { color: t.text }]}>{formatPace(elapsed, distance)}</Text>
              <Text style={[type.note, { color: t.text2 }]}>Pace</Text>
            </View>
          </View>
          {weakGps ? <Note tone="lighter">Distance may be off. Time still counts.</Note> : null}
          {locationOn === false ? <Note tone="lighter">Location is off. The run works as a timer with spoken cues.</Note> : null}
        </View>

        <View style={{ gap: 8 }}>
          {phase === 'auto_paused' ? (
            <Button ghost label="Pause for longer" onPress={pause} />
          ) : paused ? (
            <Button icon="play" label="Resume run" onPress={resume} />
          ) : (
            <Button ghost icon="pause" label="Pause" onPress={pause} />
          )}
          <Button variant="danger" label="Something hurts" onPress={() => setPhase('hurt')} />
          <Text style={[type.note, { color: t.text2, textAlign: 'center' }]}>Screen stays on during your run.</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  runScreen: { flex: 1, paddingHorizontal: 20, gap: 12 },
  runTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  glassBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: light.surface },
  main: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20 },
  ring: { width: 270, height: 270, borderRadius: 135, borderWidth: 9, alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 26 },
  statsRow: { flexDirection: 'row', gap: 8, alignSelf: 'stretch' },
  stat: { flex: 1, borderRadius: radius.md, paddingVertical: 10, paddingHorizontal: 8, gap: 2, alignItems: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
