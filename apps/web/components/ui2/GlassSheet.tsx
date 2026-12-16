import React, { memo, useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useReduceMotion } from '../../theme';
import { LiquidButton } from '../auth/LiquidButton';
import { AUTH_FONT, NATIVE, UI2, sheetSurface } from './tokens';

interface GlassSheetProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  closeLabel?: string;
  children: React.ReactNode;
}

const CloseIcon = (
  <Svg
    width={18}
    height={18}
    viewBox="0 0 24 24"
    fill="none"
    stroke={UI2.ink}
    strokeWidth={2.2}
    strokeLinecap="round"
  >
    <Path d="M6 6l12 12M18 6L6 18" />
  </Svg>
);

/**
 * Frosted glass bottom sheet with a handle and 24 display title
 * (Coding tasks/11, sections 2.4, 2.5 #9, 2.6).
 */
export const GlassSheet = memo(function GlassSheet({
  visible,
  title,
  onClose,
  closeLabel = 'Close',
  children,
}: GlassSheetProps) {
  const calm = useReduceMotion();
  const insets = useSafeAreaInsets();
  const slide = useRef(new Animated.Value(visible ? 0 : 280)).current;

  useEffect(() => {
    if (!visible) {
      slide.setValue(280);
      return;
    }
    if (calm) {
      slide.setValue(0);
      return;
    }
    slide.setValue(280);
    Animated.timing(slide, {
      toValue: 0,
      duration: 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: NATIVE,
    }).start();
  }, [calm, slide, visible]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel={closeLabel}
          onPress={onClose}
        />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardWrap}
          pointerEvents="box-none"
        >
          <Animated.View
            style={[
              styles.panel,
              sheetSurface(),
              styles.panelShadow,
              { paddingBottom: Math.max(insets.bottom + 18, 24) },
              { transform: [{ translateY: slide }] },
            ]}
          >
            <View style={styles.handle} />
            <View style={styles.header}>
              <Text style={styles.title} accessibilityRole="header">
                {title}
              </Text>
              <LiquidButton
                label={closeLabel}
                variant="glass"
                round
                height={44}
                icon={CloseIcon}
                onPress={onClose}
              />
            </View>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.body}
            >
              {children}
            </ScrollView>
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.34)',
    justifyContent: 'flex-end',
  },
  keyboardWrap: {
    width: '100%',
    maxHeight: '90%',
    alignItems: 'center',
  },
  panel: {
    width: '100%',
    maxWidth: 520,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    paddingTop: 10,
    paddingHorizontal: 20,
  },
  panelShadow:
    Platform.OS === 'web'
      ? ({ boxShadow: '0 -12px 36px rgba(17,24,39,0.14)' } as object)
      : {
          shadowColor: '#111827',
          shadowOpacity: 0.16,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: -8 },
          elevation: 8,
        },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(17, 24, 39, 0.18)',
    alignSelf: 'center',
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12,
  },
  title: {
    flex: 1,
    fontFamily: AUTH_FONT.display,
    fontSize: 24,
    lineHeight: 28,
    letterSpacing: -0.5,
    fontWeight: '700',
    color: UI2.ink,
  },
  body: {
    gap: 12,
    paddingBottom: 4,
  },
});
