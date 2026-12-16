import React, { memo } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { LiquidButton } from '../auth/LiquidButton';
import { AUTH_FONT, UI2, glassSurface } from './tokens';

interface TabHeaderProps {
  variant?: 'tab';
  dateLine?: string;
  title: string;
  onPressAvatar?: () => void;
  avatarLabel?: string;
  avatar?: React.ReactNode;
  right?: React.ReactNode;
}

interface InnerHeaderProps {
  variant: 'inner';
  title: string;
  subtitle?: string;
  busy?: boolean;
  onBack?: () => void;
  backLabel?: string;
  right?: React.ReactNode;
}

export type PageHeaderProps = TabHeaderProps | InnerHeaderProps;

const BackArrow = (
  <Svg
    width={20}
    height={20}
    viewBox="0 0 24 24"
    fill="none"
    stroke={UI2.ink}
    strokeWidth={2.2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <Path d="M15 5l-7 7 7 7" />
  </Svg>
);

const DefaultAvatarIcon = (
  <Svg
    width={20}
    height={20}
    viewBox="0 0 24 24"
    fill="none"
    stroke={UI2.ink}
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <Circle cx="12" cy="8" r="4" />
    <Path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
  </Svg>
);

/**
 * Page header (Coding tasks/11, section 2.5 #2):
 * - Main tabs: 13 date line, 24 greeting/title, and a 40 round glass avatar button (44x44 tap target).
 * - Inner pages: round glass back button and a 42 title (or 24 when busy).
 */
export const PageHeader = memo(function PageHeader(props: PageHeaderProps) {
  if (props.variant === 'inner') {
    const { title, subtitle, busy = false, onBack, backLabel = 'Back', right } = props;
    return (
      <View style={styles.innerWrap}>
        <View style={styles.topRow}>
          {onBack ? (
            <LiquidButton
              label={backLabel}
              variant="glass"
              round
              height={46}
              icon={BackArrow}
              onPress={onBack}
            />
          ) : (
            <View style={styles.spacer} />
          )}
          {right}
        </View>
        <Text
          style={busy ? styles.busyTitle : styles.pageTitle}
          accessibilityRole="header"
        >
          {title}
        </Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
    );
  }

  const {
    dateLine,
    title,
    onPressAvatar,
    avatarLabel = 'Me',
    avatar,
    right,
  } = props;

  return (
    <View style={styles.tabRow}>
      <View style={styles.tabText}>
        {dateLine ? <Text style={styles.dateLine}>{dateLine}</Text> : null}
        <Text style={styles.tabTitle} accessibilityRole="header">
          {title}
        </Text>
      </View>
      <View style={styles.tabActions}>
        {right}
        {onPressAvatar ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={avatarLabel}
            onPress={onPressAvatar}
            style={({ pressed }) => [styles.avatarHit, pressed && { opacity: 0.85 }]}
          >
            <View style={[styles.avatarGlass, glassSurface(14), styles.avatarShadow]}>
              {avatar ?? DefaultAvatarIcon}
            </View>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  tabRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 4,
  },
  tabText: {
    flex: 1,
    gap: 2,
  },
  dateLine: {
    fontFamily: AUTH_FONT.sans,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    color: UI2.ink2,
  },
  tabTitle: {
    fontFamily: AUTH_FONT.display,
    fontSize: 24,
    lineHeight: 28,
    letterSpacing: -0.5,
    fontWeight: '700',
    color: UI2.ink,
  },
  tabActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  avatarHit: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : null),
  },
  avatarGlass: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarShadow:
    Platform.OS === 'web'
      ? ({ boxShadow: '0 8px 18px rgba(13,90,80,0.12)' } as object)
      : {
          shadowColor: '#0D5A50',
          shadowOpacity: 0.12,
          shadowRadius: 9,
          shadowOffset: { width: 0, height: 6 },
          elevation: 2,
        },
  innerWrap: {
    gap: 8,
    marginBottom: 4,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  spacer: {
    height: 8,
  },
  pageTitle: {
    fontFamily: AUTH_FONT.display,
    fontSize: 42,
    lineHeight: 46,
    letterSpacing: -1.4,
    fontWeight: '700',
    color: UI2.ink,
  },
  busyTitle: {
    fontFamily: AUTH_FONT.display,
    fontSize: 24,
    lineHeight: 28,
    letterSpacing: -0.5,
    fontWeight: '700',
    color: UI2.ink,
  },
  subtitle: {
    fontFamily: AUTH_FONT.sans,
    fontSize: 15,
    lineHeight: 21,
    color: UI2.ink2,
  },
});
