// After the plan is made: the plan in short, an optional streak goal, and the commitment, made by
// pressing and holding Ayo (Questionnaire.md, P9; owner decision 23 Nov 2026, confirmed again on
// 29 Nov 2026: hold, not tap). While the finger is down, Ayo's circle fills and the forest spreads
// out from Ayo; letting go early drains it. A full hold commits: Ayo pops, the forest covers the
// screen with Ayo rolling, and the app goes Home.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUser } from '../utils/UserContext';
import { setStreakGoal, startTracking } from '../utils/streaks';
import { Flame } from '../components/Guided';
import { Ayo } from '../components/Guide';
import { Adire, Card, Eyebrow } from '../components/ui';
import { radius, type, useReduceMotion, useTokens } from '../theme';

const NATIVE = Platform.OS !== 'web';
const LEVEL_NAME: Record<string, string> = { g: 'Gentle', m: 'Moderate', c: 'Challenging' };
const GOALS = [
  { weeks: 2, label: 'A good start' },
  { weeks: 4, label: 'Strong habit' },
  { weeks: 8, label: 'Real routine' },
];
const FILL_MS = 1200; // how long to hold
const DRAIN_MS = 200; // the circle emptying after letting go early
const POP_MS = 120;
const COVER_MS = 900;
const ROLL_MS = 900;
const AFTER_MS = 1000; // time to read "Committed!" before Home
const RING = 148;
const SHADE = 700;

export default function CommitScreen({ navigation }: any) {
  const t = useTokens();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const { plan, answers } = useUser();
  const [goal, setGoal] = useState(4);
  const [holding, setHolding] = useState(false);
  const [tooShort, setTooShort] = useState(false);
  const [committed, setCommitted] = useState(false);
  const [covering, setCovering] = useState(false);
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null);
  const rootRef = useRef<React.ComponentRef<typeof View>>(null);
  const ringRef = useRef<React.ComponentRef<typeof View>>(null);
  const goalRef = useRef(goal);
  const doneRef = useRef(false);
  const fill = useRef(new Animated.Value(0)).current;
  const cover = useRef(new Animated.Value(0)).current;
  const roll = useRef(new Animated.Value(0)).current;
  const mascotPop = useRef(new Animated.Value(1)).current;
  const name = answers?.nickname?.trim();

  useEffect(() => { startTracking().catch(() => {}); }, []);
  useEffect(() => { goalRef.current = goal; }, [goal]);

  const goHome = () => navigation.reset({ index: 0, routes: [{ name: 'Home' }] });

  // Where the forest spreads from: the middle of Ayo's circle, in this screen's coordinates.
  const measureOrigin = () => {
    const root = rootRef.current;
    const ring = ringRef.current;
    if (!root || !ring) return;
    root.measureInWindow((rx, ry) => {
      ring.measureInWindow((x, y, w, h) => {
        if (w > 0) setOrigin({ x: x - rx + w / 2, y: y - ry + h / 2 });
      });
    });
  };

  const startRoll = () => {
    roll.setValue(0);
    Animated.timing(roll, { toValue: 1, duration: ROLL_MS, easing: Easing.linear, useNativeDriver: NATIVE }).start(({ finished }) => {
      if (finished && !reduce) startRoll();
    });
  };

  const finishCommit = async () => {
    await setStreakGoal(goalRef.current).catch(() => {});
    setCovering(true);
    if (!reduce) startRoll();
    Animated.timing(cover, {
      toValue: 1,
      duration: reduce ? 1 : COVER_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: NATIVE,
    }).start(() => {
      setTimeout(goHome, AFTER_MS);
    });
  };

  const commit = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setCommitted(true);
    setHolding(false);
    setTooShort(false);
    fill.setValue(1);
    if (reduce) {
      finishCommit();
      return;
    }
    Animated.sequence([
      Animated.timing(mascotPop, { toValue: 1.08, duration: POP_MS, useNativeDriver: NATIVE }),
      Animated.timing(mascotPop, { toValue: 1, duration: POP_MS, useNativeDriver: NATIVE }),
    ]).start(() => { finishCommit(); });
  };

  // Finger down: fill from wherever the circle is now. Finger up early: drain it.
  const startHold = () => {
    if (doneRef.current) return;
    measureOrigin();
    setTooShort(false);
    setHolding(true);
    fill.stopAnimation((now) => {
      Animated.timing(fill, {
        toValue: 1,
        duration: Math.max(1, FILL_MS * (1 - now)),
        easing: Easing.linear,
        useNativeDriver: NATIVE,
      }).start(({ finished }) => { if (finished) commit(); });
    });
  };

  const stopHold = () => {
    if (doneRef.current) return;
    setHolding(false);
    fill.stopAnimation((now) => {
      if (doneRef.current || now >= 1) return;
      setTooShort(true);
      Animated.timing(fill, { toValue: 0, duration: DRAIN_MS, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE }).start();
    });
  };

  const ready = plan?.status === 'plan';
  const level = ready ? LEVEL_NAME[String(plan?.level)] || String(plan?.level) : '';
  const days = ready ? plan?.schedule?.length ?? plan?.days : null;
  const minutes = ready ? plan?.raw?.chosen_minutes ?? answers?.minutes : null;

  const ringFillY = fill.interpolate({ inputRange: [0, 1], outputRange: [RING, 0] });
  const shadeOpacity = fill.interpolate({ inputRange: [0, 1], outputRange: [0, 0.45] });
  const shadeScale = fill.interpolate({ inputRange: [0, 1], outputRange: [0.25, 1.15] });
  const coverOpacity = cover.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] });
  const coverScale = cover.interpolate({ inputRange: [0, 1], outputRange: [1.15, 4.5] });
  const overlayOpacity = cover.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 1, 1] });
  const panelOpacity = cover.interpolate({ inputRange: [0, 0.3, 1], outputRange: [1, 0, 0] });
  const spin = roll.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  const holdText = holding ? 'Keep holding' : tooShort ? 'Hold until the circle is full' : 'Press and hold Ayo to commit';
  const shadeAt = origin
    ? { left: origin.x - SHADE / 2, top: origin.y - SHADE / 2 }
    : { left: '50%' as const, top: '70%' as const, marginLeft: -SHADE / 2, marginTop: -SHADE / 2 };

  return (
    <View ref={rootRef} style={[styles.root, { backgroundColor: t.bg }]} onLayout={measureOrigin}>
      <ScrollView contentContainerStyle={[styles.body, { paddingTop: insets.top + 18 }]}>
        <Eyebrow color={t.text3}>Your plan</Eyebrow>
        <View style={{ gap: 6 }}>
          <Text style={[type.title, { color: t.text }]} accessibilityRole="header">
            {ready ? `Your plan is ready${name ? `, ${name}` : ''}!` : 'Your answers are saved.'}
          </Text>
          {!ready && plan?.message ? <Text style={[type.bodySmall, { color: t.text2 }]}>{plan.message}</Text> : null}
        </View>

        {ready && (
          <Card style={{ gap: 14 }}>
            <Eyebrow color={t.primaryText}>Normal workout</Eyebrow>
            {days || minutes ? (
              <View style={styles.stats}>
                {days ? <Stat value={String(days)} unit="days a week" /> : null}
                {days && minutes ? <View style={[styles.divider, { backgroundColor: t.line }]} /> : null}
                {minutes ? <Stat value={String(minutes)} unit="minutes each" /> : null}
              </View>
            ) : null}
            <View style={[styles.levelNote, { backgroundColor: t.primarySoft }]}>
              <Text style={[type.bodySmall, { color: t.text }]}>
                <Text style={{ fontWeight: '700' }}>Starts at {level}.</Text> It grows a step when your weekly reviews say it's going well.
              </Text>
            </View>
          </Card>
        )}

        <View style={{ gap: 4, marginTop: 4 }}>
          <Text style={[type.subheading, { color: t.text }]}>Pick a streak goal</Text>
          <Text style={[type.note, { color: t.text3 }]}>Weeks in a row of finishing your planned sessions.</Text>
        </View>
        <View style={styles.goals} accessibilityRole="radiogroup">
          {GOALS.map((g) => (
            <GoalOption key={g.weeks} weeks={g.weeks} label={g.label} selected={goal === g.weeks}
              disabled={committed} onPress={() => setGoal(g.weeks)} />
          ))}
        </View>
      </ScrollView>

      {/* The forest spreading out from Ayo while holding, then covering the screen. Behind the panel. */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.shade,
          shadeAt,
          { backgroundColor: t.forest, opacity: covering ? coverOpacity : shadeOpacity, transform: [{ scale: covering ? coverScale : shadeScale }] },
        ]}
      />

      <Adire style={[styles.panel, { paddingBottom: 20 + insets.bottom }]}>
        <Animated.View style={[styles.panelInner, { opacity: panelOpacity }]}>
          <Pressable
            onPressIn={startHold}
            onPressOut={stopHold}
            disabled={committed}
            accessibilityRole="button"
            accessibilityLabel={`Press and hold Ayo to commit to your ${goal} week streak goal`}
            accessibilityHint="Hold for about one second"
            accessibilityState={{ disabled: committed }}
            accessibilityActions={[{ name: 'activate', label: 'Commit' }]}
            onAccessibilityAction={(e) => { if (e.nativeEvent.actionName === 'activate') commit(); }}
            style={Platform.OS === 'web' ? ({ userSelect: 'none', cursor: 'pointer' } as any) : undefined}>
            <Animated.View
              ref={ringRef}
              onLayout={measureOrigin}
              style={[styles.ring, { borderColor: t.mint, backgroundColor: t.forestGlass, transform: [{ scale: mascotPop }] }]}>
              <Animated.View style={[styles.ringFill, { backgroundColor: t.mint, transform: [{ translateY: ringFillY }] }]} />
              {/* Ayo's drawing leans right (the beak), so nudge it back to the middle of the circle. */}
              <View style={{ transform: [{ translateX: -8 }] }}>
                <Ayo mood={holding ? 'hop' : 'cheer'} size={112} />
              </View>
            </Animated.View>
          </Pressable>
          <Text style={[type.subheading, { color: t.onForest, textAlign: 'center' }]} accessibilityLiveRegion="polite">
            {holdText}
          </Text>
          <Text style={[type.note, { color: t.onForestMuted, textAlign: 'center' }]}>
            Rest days and sick days never break a streak.
          </Text>
        </Animated.View>
      </Adire>

      {committed && (
        <Animated.View style={[styles.overlay, { opacity: overlayOpacity }]} pointerEvents="none">
          <Animated.View style={{ alignItems: 'center', transform: [{ scale: mascotPop }, { rotate: spin }] }}>
            <Ayo mood="cheer" size={132} />
          </Animated.View>
          <Text style={[type.title, { color: t.onForest, textAlign: 'center', marginTop: 12 }]}>Committed!</Text>
          <Text style={[type.body, { color: t.onForest, textAlign: 'center' }]}>
            {goal} weeks. I'll be cheering for you!
          </Text>
          <Text style={[type.note, { color: t.onForestMuted, textAlign: 'center', marginTop: 8 }]}>Taking you home...</Text>
        </Animated.View>
      )}
    </View>
  );
}

function Stat({ value, unit }: { value: string; unit: string }) {
  const t = useTokens();
  return (
    <View style={styles.stat}>
      <Text style={[type.display, { color: t.text }]}>{value}</Text>
      <Text style={[type.note, { color: t.text2 }]}>{unit}</Text>
    </View>
  );
}

function GoalOption({ weeks, label, selected, disabled, onPress }: {
  weeks: number; label: string; selected: boolean; disabled?: boolean; onPress: () => void;
}) {
  const t = useTokens();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityLabel={`${weeks} weeks, ${label}`}
      accessibilityState={{ checked: selected, disabled: !!disabled }}
      style={({ pressed }) => [
        styles.goal,
        { backgroundColor: selected ? t.primarySoft : t.surface, borderColor: selected ? t.primary : pressed ? t.lineStrong : t.line },
      ]}>
      <View style={{ opacity: selected ? 1 : 0.3 }}><Flame size={18} /></View>
      <Text style={[type.heading, { color: t.text }]}>{weeks} weeks</Text>
      <Text style={[type.note, { color: selected ? t.primaryText : t.text3, textAlign: 'center', fontWeight: selected ? '600' : '400' }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  body: { paddingHorizontal: 20, paddingBottom: 24, gap: 14, width: '100%', maxWidth: 560, alignSelf: 'center' },
  stats: { flexDirection: 'row', alignItems: 'stretch' },
  stat: { flex: 1, gap: 2 },
  divider: { width: 1, marginHorizontal: 16 },
  levelNote: { borderRadius: radius.sm, paddingVertical: 10, paddingHorizontal: 12 },
  goals: { flexDirection: 'row', gap: 10 },
  goal: { flex: 1, alignItems: 'center', gap: 4, borderWidth: 2, borderRadius: radius.lg, paddingVertical: 12, paddingHorizontal: 6, minHeight: 56 },
  shade: { position: 'absolute', width: SHADE, height: SHADE, borderRadius: SHADE / 2 },
  panel: { width: '100%', maxWidth: 560, alignSelf: 'center', borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, paddingTop: 22, paddingHorizontal: 20 },
  panelInner: { alignItems: 'center', gap: 6 },
  ring: { width: RING, height: RING, borderRadius: RING / 2, borderWidth: 3, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  ringFill: { position: 'absolute', left: 0, right: 0, bottom: 0, height: RING },
  overlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', gap: 4, zIndex: 2, paddingHorizontal: 24 },
});
