import React, { memo } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GLOW_LEFT_TOP, GLOW_RIGHT_TOP } from '../auth/AuthForms';
import { Glow, type GlowSpot } from '../auth/Glow';
import { UI2, UI2_LAYOUT } from './tokens';

export type PageGlowMode = 'left' | 'right' | 'single' | 'none';

const SINGLE_TOP_GLOW: GlowSpot[] = [{ x: 0.15, y: 50, r: 240, opacity: 0.36 }];

interface AppPageProps {
  children: React.ReactNode;
  header?: React.ReactNode;
  glow?: PageGlowMode;
  hasTabBar?: boolean;
  scroll?: boolean;
  maxWidth?: number;
  accessibilityLabel?: string;
  contentStyle?: StyleProp<ViewStyle>;
}

/**
 * Standard mint page frame (Coding tasks/11, sections 2.3 & 2.5 #1):
 * pale mint background (#ECF5EF), soft teal glows, safe areas, scrolling,
 * keyboard handling, optional PageHeader, and bottom clearance for GlassTabBar.
 */
export const AppPage = memo(function AppPage({
  children,
  header,
  glow = 'left',
  hasTabBar = true,
  scroll = true,
  maxWidth,
  accessibilityLabel,
  contentStyle,
}: AppPageProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isWide = width >= UI2_LAYOUT.laptopBreakpoint;
  const columnMax = maxWidth ?? (isWide ? UI2_LAYOUT.columnMaxLaptop : UI2_LAYOUT.columnMaxPhone);
  const bottomPad = insets.bottom + (hasTabBar ? (isWide ? 28 : 104) : 24);

  const spots =
    glow === 'none'
      ? null
      : glow === 'single'
        ? SINGLE_TOP_GLOW
        : glow === 'right'
          ? GLOW_RIGHT_TOP
          : GLOW_LEFT_TOP;

  const inner = (
    <View style={[styles.column, { maxWidth: columnMax }, contentStyle]}>
      {header}
      {children}
    </View>
  );

  return (
    <View style={styles.root} accessibilityLabel={accessibilityLabel}>
      {spots ? <Glow spots={spots} /> : null}
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {scroll ? (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
            contentContainerStyle={[
              styles.scrollContent,
              { paddingTop: insets.top + 16, paddingBottom: bottomPad },
            ]}
          >
            {inner}
          </ScrollView>
        ) : (
          <View
            style={[
              styles.staticContent,
              { paddingTop: insets.top + 16, paddingBottom: bottomPad },
            ]}
          >
            {inner}
          </View>
        )}
      </KeyboardAvoidingView>
    </View>
  );
});

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: UI2.bg,
    overflow: 'hidden',
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: UI2_LAYOUT.sidePadding,
  },
  staticContent: {
    flex: 1,
    paddingHorizontal: UI2_LAYOUT.sidePadding,
  },
  column: {
    width: '100%',
    alignSelf: 'center',
    gap: UI2_LAYOUT.cardGap,
  },
});
