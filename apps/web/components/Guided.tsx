// The guided question layout (owner decision, 23 Nov 2026): one question at a time, asked by
// Ayo in a speech bubble, with big answer cards, a progress bar named after the screen, and a
// back arrow. See `Upgrades from Simple and Liftoff (23 Nov 2026).md`, section 2.
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ayo, Mood, Speech } from './Guide';
import { Tokens, type, useTokens } from '../theme';

export const SECTIONS = ['About you', 'Health check', 'Your starting point', 'Your goal', 'Where and when', 'Daily habits'];

// A short reaction from Ayo before moving on. A second tap replaces the first, so a double tap
// never skips a question.
export function useReaction() {
  const [reaction, setReaction] = useState<{ text: string; mood: Mood } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const react = (text: string, mood: Mood, then?: () => void, ms?: number) => {
    if (timer.current) clearTimeout(timer.current);
    setReaction({ text, mood });
    timer.current = setTimeout(() => {
      setReaction(null);
      then?.();
    }, ms ?? Math.max(1100, text.length * 22 + 600));
  };
  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
    setReaction(null);
  };
  return { reaction, react, clear, busy: reaction !== null };
}

export function GuidedScreen({ section, sectionIndex, step, steps, say, sub, mood = 'idle', reaction, onBack, big, children, footer }: {
  section: string;
  sectionIndex?: number;
  step?: number;
  steps?: number;
  say: string;
  sub?: string;
  mood?: Mood;
  reaction?: { text: string; mood: Mood } | null;
  onBack?: () => void;
  big?: boolean;
  children?: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const t = useTokens();
  const s = makeStyles(t);
  const insets = useSafeAreaInsets();
  const [typing, setTyping] = useState(false);
  const text = reaction ? reaction.text : say;
  const shownSub = reaction ? undefined : sub;
  const shownMood: Mood = typing ? 'talk' : reaction ? reaction.mood : mood;
  const progress = sectionIndex === undefined ? null
    : Math.min(1, (sectionIndex + ((step ?? 0) + 1) / Math.max(1, steps ?? 1)) / SECTIONS.length);

  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>
      <View style={s.topbar}>
        {onBack ? (
          <Pressable onPress={onBack} style={s.back} accessibilityRole="button" accessibilityLabel="Back" hitSlop={8}>
            <Text style={[type.heading, { color: t.text }]}>‹</Text>
          </Pressable>
        ) : <View style={s.backSpacer} />}
        <View style={s.prog}>
          <Text style={[type.label, s.progName]}>{section}</Text>
          {progress !== null && (
            <View style={s.bar} accessibilityRole="progressbar"
              accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}>
              <View style={[s.barFill, { width: `${Math.round(progress * 100)}%` }]} />
            </View>
          )}
        </View>
        <View style={s.backSpacer} />
      </View>

      <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
        {big ? (
          <View style={s.bigGuide}>
            <Ayo mood={shownMood} size={150} />
            <Speech text={text} sub={shownSub} onTyping={setTyping} center />
          </View>
        ) : (
          <View style={s.guideRow}>
            <Ayo mood={shownMood} size={84} />
            <Speech text={text} sub={shownSub} onTyping={setTyping} />
          </View>
        )}
        {children}
      </ScrollView>

      {footer ? <View style={[s.foot, { paddingBottom: 16 + insets.bottom }]}>{footer}</View> : null}
    </View>
  );
}

export function OptionCard({ title, detail, tag, selected, disabled, icon, onPress }: {
  title: string; detail?: string; tag?: string; selected?: boolean; disabled?: boolean; icon?: React.ReactNode; onPress: () => void;
}) {
  const t = useTokens();
  const s = makeStyles(t);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected, disabled: !!disabled }}
      style={({ pressed }) => [s.card, selected && s.cardOn, disabled && s.cardOff, pressed && !disabled && { borderColor: t.lineStrong }]}>
      {icon ? <View style={[s.icon, selected && { backgroundColor: t.surface }]}>{icon}</View> : null}
      <View style={{ flex: 1 }}>
        <Text style={[type.body, { color: t.text, fontWeight: '600' }]}>{title}</Text>
        {detail ? <Text style={[type.note, { color: t.text3 }]}>{detail}</Text> : null}
      </View>
      {tag ? <Text style={[type.note, { color: t.text3, fontWeight: '500' }]}>{tag}</Text> : null}
    </Pressable>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress: () => void }) {
  const t = useTokens();
  const s = makeStyles(t);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!selected }}
      style={[s.chip, selected && s.chipOn]}>
      <Text style={[type.bodySmall, { color: t.text, fontWeight: selected ? '600' : '400' }]}>{label}</Text>
    </Pressable>
  );
}

export function Button({ label, onPress, ghost, disabled }: { label: string; onPress: () => void; ghost?: boolean; disabled?: boolean }) {
  const t = useTokens();
  const s = makeStyles(t);
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [ghost ? s.btnGhost : s.btn, disabled && { opacity: 0.45 }, pressed && { opacity: 0.85 }]}>
      <Text style={[type.body, { fontWeight: '600', color: ghost ? t.text : t.onPrimary, textAlign: 'center' }]}>{label}</Text>
    </Pressable>
  );
}

export function Hint({ children }: { children: React.ReactNode }) {
  const t = useTokens();
  return <Text style={[type.note, { color: t.text3, textAlign: 'center' }]}>{children}</Text>;
}

// A flame for streaks: an orange outer flame with a gold core (no image needed).
export function Flame({ size = 18 }: { size?: number }) {
  const t = useTokens();
  const drop = (scale: number, color: string, lift: number) => (
    <View style={{ position: 'absolute', bottom: size * lift, width: size * scale, height: size * scale, backgroundColor: color,
      borderRadius: (size * scale) / 2, borderTopRightRadius: 0, transform: [{ rotate: '-45deg' }] }} />
  );
  return (
    <View style={{ width: size, height: size, alignItems: 'center' }} accessible={false}>
      {drop(0.74, t.flame, 0.04)}
      {drop(0.4, t.flameCore, 0.06)}
    </View>
  );
}

function makeStyles(t: Tokens) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: t.surface },
    topbar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 6 },
    back: { width: 40, height: 40, borderRadius: 20, backgroundColor: t.fill, alignItems: 'center', justifyContent: 'center' },
    backSpacer: { width: 40, height: 40 },
    prog: { flex: 1, gap: 6 },
    progName: { color: t.text3, textAlign: 'center' },
    bar: { height: 6, borderRadius: 3, backgroundColor: t.fill, overflow: 'hidden' },
    barFill: { height: 6, borderRadius: 3, backgroundColor: t.primary },
    body: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 24, gap: 14, width: '100%', maxWidth: 560, alignSelf: 'center' },
    guideRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
    bigGuide: { alignItems: 'center', gap: 14, paddingTop: 12 },
    foot: { paddingHorizontal: 18, paddingTop: 10, gap: 8, borderTopWidth: 1, borderTopColor: t.line, backgroundColor: t.surface,
      width: '100%', maxWidth: 560, alignSelf: 'center' },
    card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: t.surface, borderWidth: 1.5, borderColor: t.line,
      borderRadius: 14, paddingVertical: 13, paddingHorizontal: 14 },
    cardOn: { borderColor: t.primary, backgroundColor: t.primarySoft },
    cardOff: { opacity: 0.55 },
    icon: { width: 36, height: 36, borderRadius: 10, backgroundColor: t.fill, alignItems: 'center', justifyContent: 'center' },
    chip: { borderWidth: 1.5, borderColor: t.line, backgroundColor: t.surface, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14 },
    chipOn: { borderColor: t.primary, backgroundColor: t.primarySoft },
    btn: { backgroundColor: t.primary, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 18 },
    btnGhost: { backgroundColor: 'transparent', borderRadius: 12, paddingVertical: 13, paddingHorizontal: 18, borderWidth: 1.5, borderColor: t.lineStrong },
  });
}
