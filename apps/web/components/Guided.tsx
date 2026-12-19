// The guided question layout (owner decision, 23 Nov 2026): one question at a time, asked by
// Ayo in a speech bubble, with big answer cards, a progress bar named after the screen, and a
// back arrow. See `Upgrades from Simple and Liftoff (23 Nov 2026).md`, section 2.
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ayo, Mood, Speech } from './Guide';
import { LiquidButton } from './auth/LiquidButton';
import { cardShadow } from './auth/look';
import { Ground, Icon, IconName } from './ui';
import { ChoiceChip } from './ui2/ChoiceChip';
import { radius, Tokens, type, useTokens } from '../theme';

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
      <Ground />
      <View style={s.topbar}>
        {onBack ? (
          <LiquidButton label="Back" variant="glass" round height={44} onPress={onBack} icon={<Icon name="back" color={t.text} size={18} stroke={2.4} />} />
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
            <Ayo mood={shownMood} size={120} />
            <Speech text={text} sub={shownSub} onTyping={setTyping} center />
          </View>
        ) : (
          <View style={s.guideRow}>
            <Ayo mood={shownMood} size={64} />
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
      style={({ pressed }) => [s.card, cardShadow, selected && s.cardOn, (disabled || (pressed && !selected)) && { opacity: disabled ? 0.55 : 0.82 }]}>
      {icon ? <View style={s.icon}>{icon}</View> : null}
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={[type.body, { color: t.text, fontWeight: '700', lineHeight: 22 }]}>{title}</Text>
        {detail ? <Text style={[type.note, { color: t.text3 }]}>{detail}</Text> : null}
      </View>
      {tag ? <Text style={[type.label, { color: selected ? t.primaryText : t.text3 }]}>{tag}</Text> : null}
      {selected ? <View style={s.tick}><Icon name="check" color={t.onPrimary} size={14} stroke={3.2} /></View> : null}
    </Pressable>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress: () => void }) {
  return <ChoiceChip label={label} selected={!!selected} onPress={onPress} />;
}

export type ButtonVariant = 'primary' | 'ghost' | 'danger';

// The main action, at most once per screen; `ghost` is the clear glass one beside it.
export function Button({ label, onPress, ghost, disabled, variant, icon }: {
  label: string; onPress: () => void; ghost?: boolean; disabled?: boolean; variant?: ButtonVariant; icon?: IconName;
}) {
  const t = useTokens();
  const v: ButtonVariant = variant ?? (ghost ? 'ghost' : 'primary');
  return (
    <LiquidButton
      label={label} onPress={onPress} disabled={disabled} danger={v === 'danger'} variant={v === 'primary' ? 'primary' : 'glass'}
      icon={icon ? <Icon name={icon} color={v === 'primary' ? t.onPrimary : v === 'danger' ? t.danger : t.text} size={18} /> : undefined}
    />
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
    screen: { flex: 1, backgroundColor: t.bg },
    topbar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 6 },
    backSpacer: { width: 44, height: 44 },
    prog: { flex: 1, gap: 6 },
    progName: { color: t.text3, textAlign: 'center' },
    bar: { height: 6, borderRadius: 3, backgroundColor: t.surface, overflow: 'hidden' },
    barFill: { height: 6, borderRadius: 3, backgroundColor: t.primary },
    body: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 24, gap: 12, width: '100%', maxWidth: 560, alignSelf: 'center' },
    guideRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
    bigGuide: { alignItems: 'center', gap: 14, paddingTop: 12 },
    foot: { paddingHorizontal: 18, paddingTop: 12, gap: 10,
      width: '100%', maxWidth: 560, alignSelf: 'center' },
    card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: t.surface, borderWidth: 2, borderColor: t.surface,
      borderRadius: radius.lg, paddingVertical: 14, paddingHorizontal: 16, minHeight: 60 },
    cardOn: { borderColor: t.primary },
    icon: { width: 38, height: 38, borderRadius: radius.sm, backgroundColor: t.infoSoft, alignItems: 'center', justifyContent: 'center' },
    tick: { width: 24, height: 24, borderRadius: 12, backgroundColor: t.primary, alignItems: 'center', justifyContent: 'center' },
  });
}
