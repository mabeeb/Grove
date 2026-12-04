// UI 2.0 building blocks (the "Workout App" design system, 23 Nov 2026): the forest ground with
// its adire pattern, cards, notes, pills, icons and the page frame. Colours always come from the
// tokens in theme.ts.
import React from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { radius, Tokens, type, useTokens } from '../theme';
import { OrchidBoard } from './OrchidBoard';

const WEB = Platform.OS === 'web';

// ---------------------------------------------------------------- icons
// Rounded line icons on a 24px grid. On the web they are inline SVG; on phones the same paths are
// drawn with react-native-svg (added 4 Dec 2026, owner's OK), so the icons match on both.
const PATHS = {
  home: 'M4 10.5L12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19v-8.5z',
  chart: 'M6 19v-6M12 19V7M18 19v-9',
  play: 'M7 4.5v15l12-7.5z',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  shield: 'M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z',
  clock: 'M20 13a8 8 0 1 1-16 0 8 8 0 0 1 16 0zM12 9v4l2.5 2M9 2h6',
  swap: 'M4 8h13l-3-3M20 16H7l3 3',
  calendar: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3 10h18M8 3v4M16 3v4',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM12 11v5M12 8v.5',
  alert: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM12 8v5M12 16.5v.5',
  back: 'M15 5l-7 7 7 7',
  chevron: 'M9 5l7 7-7 7',
  heart: 'M20.8 5.6a5.5 5.5 0 0 0-7.8 0L12 6.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 22l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z',
  book: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5',
  down: 'M12 5v14M6 13l6 6 6-6',
  search: 'M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0zM20 20l-4-4',
  lock: 'M7 11h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2zM8 11V8a4 4 0 0 1 8 0v3',
  star: 'M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.8z',
  close: 'M6 6l12 12M18 6L6 18',
  person: 'M12 7a2.2 2.2 0 1 0 0-4.4A2.2 2.2 0 0 0 12 7zM12 8v7M7 10.5l5-1.5 5 1.5M9 21l3-6 3 6',
  redo: 'M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5',
  camera: 'M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  food: 'M7 3v7M4 3v4a3 3 0 0 0 6 0V3M7 10v11M17 3c-1.7 2-2 4.5-2 7h4V3h-2zM17 10v11',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6',
  pause: 'M9 5v14M15 5v14',
} as const;
export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 20, color, stroke = 2, filled }: {
  name: IconName; size?: number; color: string; stroke?: number; filled?: boolean;
}) {
  const solid = filled ?? name === 'play';
  if (!WEB) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" style={{ flexShrink: 0 }} pointerEvents="none"
        accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Path d={PATHS[name]} fill={solid ? color : 'none'} stroke={solid ? 'none' : color} strokeWidth={stroke}
          strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    );
  }
  return React.createElement('svg', {
    width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': true, focusable: false,
    fill: solid ? color : 'none', stroke: solid ? 'none' : color, strokeWidth: stroke,
    strokeLinecap: 'round', strokeLinejoin: 'round', style: { display: 'block', flexShrink: 0 },
  }, React.createElement('path', { d: PATHS[name] }));
}

export function IconWell({ name, bg, color, size = 40 }: { name: IconName; bg: string; color: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: radius.sm, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={name} color={color} size={Math.round(size * 0.5)} />
    </View>
  );
}

// ---------------------------------------------------------------- forest
// The UI 2.0 hero ground: forest with the adire-inspired dot and weave pattern. At most one per
// screen. On phones it is plain forest until the pattern is drawn natively.
export function Adire({ style, children }: { style?: StyleProp<ViewStyle>; children?: React.ReactNode }) {
  const t = useTokens();
  return (
    <View style={[{ backgroundColor: t.forest, overflow: 'hidden' }, style]}>
      {WEB ? React.createElement('div', {
        'aria-hidden': true,
        style: {
          position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, pointerEvents: 'none',
          backgroundImage: `radial-gradient(circle at 14px 14px, ${t.forestDot} 2.2px, transparent 2.8px), `
            + `repeating-linear-gradient(45deg, ${t.forestWeave} 0 2px, transparent 2px 24px), `
            + `repeating-linear-gradient(-45deg, ${t.forestWeave} 0 2px, transparent 2px 24px)`,
          backgroundSize: '28px 28px, auto, auto',
        },
      }) : null}
      {children}
    </View>
  );
}

// ---------------------------------------------------------------- page frame
// A scrolling page, centred, at most 600px wide (laptops get a readable column). A light page sits on the
// orchid board (owner's design, 29 Nov 2026: every light page gets the commit page's background), which stays
// still behind the scrolling content. A page given its own `bg` (for example 'transparent' on forest) keeps it.
export function Page({ children, gap = 14, padTop = 20, style, bg }: {
  children: React.ReactNode; gap?: number; padTop?: number; style?: StyleProp<ViewStyle>; bg?: string;
}) {
  const scroll = (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}>
      <ScrollView style={{ flex: 1, backgroundColor: bg ?? 'transparent' }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={[{ paddingHorizontal: 20, paddingTop: padTop, paddingBottom: 80, gap, width: '100%', maxWidth: 600, alignSelf: 'center' }, style]}>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
  if (bg !== undefined) return scroll;
  return (
    <View style={{ flex: 1 }}>
      <OrchidBoard />
      {scroll}
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTokens();
  return <View style={[{ backgroundColor: t.surface, borderWidth: 1, borderColor: t.line, borderRadius: radius.lg, padding: 16, gap: 12 }, style]}>{children}</View>;
}

export function Eyebrow({ children, color }: { children: React.ReactNode; color?: string }) {
  const t = useTokens();
  return <Text style={[type.label, { color: color ?? t.text3 }]}>{children}</Text>;
}

// A tappable row: icon well, title, one line under it, and a chevron.
export function RowLink({ icon, iconBg, iconColor, title, sub, onPress, label }: {
  icon: IconName; iconBg?: string; iconColor?: string; title: string; sub?: string; onPress: () => void; label?: string;
}) {
  const t = useTokens();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label ?? (sub ? `${title}. ${sub}` : title)}
      style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: t.surface, borderWidth: 1,
        borderColor: pressed ? t.lineStrong : t.line, borderRadius: radius.lg, paddingVertical: 14, paddingHorizontal: 16 }]}>
      <IconWell name={icon} bg={iconBg ?? t.primarySoft} color={iconColor ?? t.primary} size={44} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[type.subheading, { color: t.text, fontSize: 16 }]}>{title}</Text>
        {sub ? <Text style={[type.note, { color: t.text3 }]}>{sub}</Text> : null}
      </View>
      <Icon name="chevron" color={t.text3} size={20} />
    </Pressable>
  );
}

// ---------------------------------------------------------------- notes and pills
export type NoteTone = 'info' | 'protect' | 'warn' | 'danger' | 'ok' | 'lighter';

function noteColours(t: Tokens, tone: NoteTone) {
  switch (tone) {
    case 'info': return { bg: t.infoSoft, ink: t.info, icon: t.info, name: 'info' as IconName };
    case 'protect': return { bg: t.accentSoft, ink: t.accentInk, icon: t.accent, name: 'shield' as IconName };
    case 'warn': return { bg: t.warningSoft, ink: t.warning, icon: t.warning, name: 'alert' as IconName };
    case 'danger': return { bg: t.dangerSoft, ink: t.dangerInk, icon: t.danger, name: 'alert' as IconName };
    case 'ok': return { bg: t.primarySoft, ink: t.primaryText, icon: t.primary, name: 'shield' as IconName };
    default: return { bg: t.surface, ink: t.text2, icon: t.accent, name: 'shield' as IconName };
  }
}

export function Note({ tone, title, children, icon }: { tone: NoteTone; title?: string; children?: React.ReactNode; icon?: IconName }) {
  const t = useTokens();
  const c = noteColours(t, tone);
  return (
    <View accessibilityRole={tone === 'danger' ? 'alert' : undefined}
      style={[styles.note, { backgroundColor: c.bg }, tone === 'lighter' && { borderWidth: 1.5, borderStyle: 'dashed', borderColor: t.accent }]}>
      <View style={{ paddingTop: 1 }}><Icon name={icon ?? c.name} color={c.icon} size={18} /></View>
      <Text style={[type.bodySmall, { color: c.ink, flex: 1, fontSize: 14, lineHeight: 20 }]}>
        {title ? <Text style={{ fontWeight: '700', color: tone === 'lighter' ? t.text : c.ink }}>{title} </Text> : null}
        {children}
      </Text>
    </View>
  );
}

export type PillTone = 'glass' | 'lighter' | 'streak' | 'soft' | 'plain';

export function Pill({ label, tone = 'plain', icon }: { label: string; tone?: PillTone; icon?: React.ReactNode }) {
  const t = useTokens();
  const look = {
    glass: { backgroundColor: t.forestGlass, color: t.onForest, borderColor: 'transparent' },
    lighter: { backgroundColor: 'transparent', color: t.gold, borderColor: t.gold },
    streak: { backgroundColor: t.flameSoft, color: t.flameInk, borderColor: 'transparent' },
    soft: { backgroundColor: t.primarySoft, color: t.primaryText, borderColor: 'transparent' },
    plain: { backgroundColor: t.fill, color: t.text2, borderColor: 'transparent' },
  }[tone];
  return (
    <View style={[styles.pill, { backgroundColor: look.backgroundColor, borderColor: look.borderColor }, tone === 'lighter' && { borderStyle: 'dashed' }]}>
      {icon}
      <Text style={[type.note, { color: look.color, fontWeight: '600', lineHeight: 17 }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  note: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', paddingVertical: 12, paddingHorizontal: 14, borderRadius: radius.md },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 5, paddingHorizontal: 10, borderRadius: radius.pill, borderWidth: 1.5, alignSelf: 'flex-start' },
});