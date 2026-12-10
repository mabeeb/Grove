import React, { useCallback, useEffect, useRef } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { CarvedLine } from './CarvedText';
import { measureCinzel } from './cinzelMetrics';
import { PaperMist } from './PaperMist';

const HEADING_SIZE = 26;
// The paper mist starts this far above the heading and is fully there by the heading's middle.
const MIST_ABOVE = 96;
const MIST_FADE = 112;

/**
 * Keeps the box being typed in, or a new message, in view above the phone's keyboard, for the tall
 * forms on screen B. Each part of the form reports where it sits with `place(name)` (or
 * `place(name, parent)` inside another placed part); `focus(name)` scrolls to it now and again when
 * the keyboard moves.
 */
export function useKeepInView(visibleBottom: number, top: number) {
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const scrollY = useRef(0);
  const formY = useRef(top);
  const layouts = useRef<Record<string, { y: number; h: number; inside?: string }>>({});
  const focused = useRef<string | null>(null);

  const reveal = useCallback(
    (name: string | null) => {
      const r = name ? layouts.current[name] : undefined;
      if (!r) return;
      const parent = r.inside ? layouts.current[r.inside] : undefined;
      const y = formY.current + (parent?.y ?? 0) + r.y;
      const fitBottom = y + r.h + 16 - visibleBottom;
      if (fitBottom > scrollY.current) scrollRef.current?.scrollTo({ y: fitBottom, animated: true });
      else if (y - 12 < scrollY.current) scrollRef.current?.scrollTo({ y: Math.max(0, y - 12), animated: true });
    },
    [visibleBottom],
  );
  useEffect(() => {
    const t = setTimeout(() => reveal(focused.current), 60);
    return () => clearTimeout(t);
  }, [visibleBottom, reveal]);

  const place = (name: string, inside?: string) => (e: LayoutChangeEvent) => {
    layouts.current[name] = { y: e.nativeEvent.layout.y, h: e.nativeEvent.layout.height, inside };
    if (name === 'error') setTimeout(() => reveal('error'), 30);
  };
  const focus = (name: string) => () => {
    focused.current = name;
    reveal(name);
  };
  const remember = (name: string) => () => {
    focused.current = name;
  };
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollY.current = e.nativeEvent.contentOffset.y;
  };
  const onFormLayout = (e: LayoutChangeEvent) => {
    formY.current = e.nativeEvent.layout.y;
  };
  return { scrollRef, onScroll, onFormLayout, place, focus, remember };
}

export type KeepInView = ReturnType<typeof useKeepInView>;

interface MistPageProps {
  keep: KeepInView;
  fontsLoaded: boolean;
  /** The stage's width: the scroll area spans it. */
  stageWidth: number;
  /** Where the heading starts: about 35 % down the screen (spec 11.15). */
  top: number;
  /** The bottom of the part of the stage that can be seen: the stage's bottom, or the top of the keyboard. */
  visibleBottom: number;
  /** The carved heading, 26 points, centred on the screen. */
  heading: string;
  /** The form's left edge and width on the stage. */
  left: number;
  width: number;
  children: React.ReactNode;
  /** Below the form, full width (for example "Sign in?" in the corner). */
  after?: React.ReactNode;
}

/**
 * A tall form on screen B (sign-up, the code step, and later the password reset): the pale paper
 * mist (kept by the owner, 10 Dec 2026), the carved heading and the form, scrolling when they don't
 * fit while the scene behind stays still.
 */
export function MistPage({
  keep,
  fontsLoaded,
  stageWidth,
  top,
  visibleBottom,
  heading,
  left,
  width,
  children,
  after,
}: MistPageProps) {
  const headingW = measureCinzel(heading, HEADING_SIZE, HEADING_SIZE * 0.04);
  return (
    <ScrollView
      ref={keep.scrollRef}
      style={[styles.scroll, { width: stageWidth, height: visibleBottom }]}
      // flexGrow: a short form still fills the screen, so the mist reaches the bottom edge.
      contentContainerStyle={{ paddingTop: top, paddingBottom: 18, flexGrow: 1 }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      onScroll={keep.onScroll}
      scrollEventThrottle={16}
    >
      {/* The paper the form sits on: it scrolls with the form, while the scene behind stays still. */}
      <View style={[styles.mist, { top: top - MIST_ABOVE }]} pointerEvents="none">
        <PaperMist fade={MIST_FADE} />
      </View>
      {/* At 26 points a heading can be a little wider than the form, so it's centred on the screen. */}
      <View style={{ alignItems: 'center' }} accessible accessibilityRole="header" accessibilityLabel={heading}>
        <View style={{ width: Math.ceil(headingW) }}>
          <CarvedLine text={heading} size={HEADING_SIZE} tone="dark" fontLoaded={fontsLoaded} depth={2} />
        </View>
      </View>
      <View style={{ marginLeft: left, width }} onLayout={keep.onFormLayout}>
        {children}
      </View>
      {after}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { position: 'absolute', left: 0, top: 0 },
  mist: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
