import React, { memo, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useReduceMotion } from '../../theme';
import { AUTH_FONT, NATIVE, UI2, UI2_LAYOUT } from './tokens';

export interface TabRouteItem {
  key: string;
  name: string;
  label: string;
}

export const DEFAULT_TAB_ROUTES: TabRouteItem[] = [
  { key: 'Today', name: 'Today', label: 'Today' },
  { key: 'Progress', name: 'Progress', label: 'Progress' },
  { key: 'Library', name: 'Library', label: 'Library' },
  { key: 'Me', name: 'Me', label: 'Me' },
];

export function resolveTabIndex(routes: readonly { name: string }[], activeIndex: number): number {
  if (routes.length === 0) return 0;
  if (activeIndex < 0) return 0;
  if (activeIndex >= routes.length) return routes.length - 1;
  return activeIndex;
}

function TabGlyph({ name, active }: { name: string; active: boolean }) {
  const color = active ? UI2.accent : UI2.ink2;
  if (name === 'Progress') {
    return (
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M4 19h16" />
        <Rect x="6" y="11" width="3" height="6" rx="1" />
        <Rect x="11" y="7" width="3" height="10" rx="1" />
        <Rect x="16" y="4" width="3" height="13" rx="1" />
      </Svg>
    );
  }
  if (name === 'Library') {
    return (
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5v-16Z" />
        <Path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20" />
      </Svg>
    );
  }
  if (name === 'Me') {
    return (
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <Circle cx="12" cy="8" r="4" />
        <Path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
      </Svg>
    );
  }
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M3 10.5 12 3l9 7.5" />
      <Path d="M5 9.5V20h14V9.5" />
    </Svg>
  );
}

export interface GlassTabBarProps extends Partial<BottomTabBarProps> {
  isWide?: boolean;
  /** Standalone preview props when used outside React Navigation. */
  routes?: TabRouteItem[];
  activeRoute?: string;
  onSelectRoute?: (routeName: string) => void;
  embedded?: boolean;
  style?: StyleProp<ViewStyle>;
}

const SIDEBAR_ITEM_H = 48;
const SIDEBAR_GAP = 6;

/**
 * Floating glass pill tab bar on phones (16 from bottom and sides) and
 * 248-wide frosted glass side panel on laptops, with a white active bubble
 * that springs across (Coding tasks/11, sections 2.4, 2.5 #3, 2.6, 3).
 */
export const GlassTabBar = memo(function GlassTabBar({
  state,
  descriptors,
  navigation,
  isWide: isWideProp,
  routes: previewRoutes,
  activeRoute,
  onSelectRoute,
  embedded = false,
  style,
}: GlassTabBarProps) {
  const calm = useReduceMotion();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isWide = isWideProp ?? width >= UI2_LAYOUT.laptopBreakpoint;

  const items: TabRouteItem[] = state
    ? state.routes.map((r) => {
        const opts = descriptors?.[r.key]?.options;
        const label =
          typeof opts?.tabBarLabel === 'string'
            ? opts.tabBarLabel
            : typeof opts?.title === 'string'
              ? opts.title
              : r.name;
        return { key: r.key, name: r.name, label };
      })
    : (previewRoutes ?? DEFAULT_TAB_ROUTES);

  const rawIndex = state
    ? state.index
    : Math.max(
        0,
        items.findIndex((i) => i.name === activeRoute),
      );
  const activeIndex = resolveTabIndex(items, rawIndex);

  const [pillW, setPillW] = useState(0);
  const slotW = items.length > 0 && pillW > 12 ? (pillW - 12) / items.length : 0;

  const slideX = useRef(new Animated.Value(0)).current;
  const slideY = useRef(new Animated.Value(activeIndex * (SIDEBAR_ITEM_H + SIDEBAR_GAP))).current;

  useEffect(() => {
    const targetX = activeIndex * slotW;
    const targetY = activeIndex * (SIDEBAR_ITEM_H + SIDEBAR_GAP);
    if (calm) {
      slideX.setValue(targetX);
      slideY.setValue(targetY);
      return;
    }
    Animated.spring(slideX, {
      toValue: targetX,
      friction: 7,
      tension: 120,
      useNativeDriver: NATIVE,
    }).start();
    Animated.spring(slideY, {
      toValue: targetY,
      friction: 7,
      tension: 120,
      useNativeDriver: NATIVE,
    }).start();
  }, [activeIndex, calm, slideX, slideY, slotW]);

  const handlePress = (item: TabRouteItem, index: number) => {
    if (state && navigation) {
      const route = state.routes[index];
      const event = navigation.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });
      if (state.index !== index && !event.defaultPrevented) {
        navigation.navigate(route.name);
      }
      return;
    }
    onSelectRoute?.(item.name);
  };

  if (isWide) {
    return (
      <View
        style={[
          styles.sidebar,
          !embedded && { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 20 },
          style,
        ]}
        accessibilityRole="tablist"
      >
        <Text style={styles.brand} accessibilityRole="header">
          Grove<Text style={{ color: UI2.accent }}>.</Text>
        </Text>
        <View style={styles.sidebarList}>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.sidebarBubble,
              styles.bubbleShadow,
              { transform: [{ translateY: slideY }] },
            ]}
          />
          {items.map((item, idx) => {
            const selected = idx === activeIndex;
            return (
              <Pressable
                key={item.key}
                accessibilityRole="tab"
                accessibilityLabel={item.label}
                accessibilityState={{ selected }}
                onPress={() => handlePress(item, idx)}
                style={styles.sidebarItem}
              >
                <TabGlyph name={item.name} active={selected} />
                <Text style={[styles.sidebarLabel, selected && styles.labelActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  }

  return (
    <View
      pointerEvents="box-none"
      style={[
        embedded ? styles.embeddedHost : styles.floatingHost,
        !embedded && { bottom: Math.max(insets.bottom, 16) },
        style,
      ]}
    >
      <View
        style={[styles.pill, styles.pillShadow]}
        accessibilityRole="tablist"
        onLayout={(e) => setPillW(e.nativeEvent.layout.width)}
      >
        {slotW > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.pillBubble,
              styles.bubbleShadow,
              { width: slotW, transform: [{ translateX: slideX }] },
            ]}
          />
        ) : null}
        {items.map((item, idx) => {
          const selected = idx === activeIndex;
          return (
            <Pressable
              key={item.key}
              accessibilityRole="tab"
              accessibilityLabel={item.label}
              accessibilityState={{ selected }}
              onPress={() => handlePress(item, idx)}
              style={styles.pillItem}
            >
              <TabGlyph name={item.name} active={selected} />
              <Text style={[styles.pillLabel, selected && styles.labelActive]} numberOfLines={1}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  floatingHost: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  embeddedHost: {
    width: '100%',
    alignItems: 'center',
  },
  pill: {
    width: '100%',
    maxWidth: UI2_LAYOUT.columnMaxPhone,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 6,
    borderRadius: 999,
    borderWidth: 1,
    backgroundColor: UI2.glassBg,
    borderColor: UI2.glassBorder,
    ...(Platform.OS === 'web'
      ? ({ backdropFilter: 'blur(22px) saturate(160%)' } as object)
      : { backgroundColor: 'rgba(255, 255, 255, 0.90)' }),
  },
  pillShadow:
    Platform.OS === 'web'
      ? ({ boxShadow: '0 14px 34px rgba(13,90,80,0.14)' } as object)
      : {
          shadowColor: '#0D5A50',
          shadowOpacity: 0.14,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 10 },
          elevation: 6,
        },
  pillBubble: {
    position: 'absolute',
    left: 6,
    top: 6,
    bottom: 6,
    borderRadius: 999,
    backgroundColor: UI2.card,
  },
  bubbleShadow:
    Platform.OS === 'web'
      ? ({ boxShadow: '0 2px 8px rgba(17,24,39,0.08)' } as object)
      : {
          shadowColor: '#111827',
          shadowOpacity: 0.08,
          shadowRadius: 6,
          shadowOffset: { width: 0, height: 2 },
          elevation: 2,
        },
  pillItem: {
    flex: 1,
    minWidth: 44,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer', userSelect: 'none' } as object) : null),
  },
  pillLabel: {
    fontFamily: AUTH_FONT.sans,
    fontSize: 11,
    fontWeight: '600',
    color: UI2.ink2,
  },
  labelActive: {
    color: UI2.accent,
  },
  sidebar: {
    width: 248,
    paddingHorizontal: 16,
    borderRightWidth: 1,
    borderRightColor: UI2.line,
    backgroundColor: UI2.glassBg,
    ...(Platform.OS === 'web'
      ? ({ backdropFilter: 'blur(22px) saturate(160%)' } as object)
      : { backgroundColor: 'rgba(255, 255, 255, 0.92)' }),
  },
  brand: {
    fontFamily: AUTH_FONT.display,
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.4,
    color: UI2.ink,
    paddingHorizontal: 12,
    marginBottom: 20,
  },
  sidebarList: {
    gap: SIDEBAR_GAP,
  },
  sidebarBubble: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: SIDEBAR_ITEM_H,
    borderRadius: 16,
    backgroundColor: UI2.card,
  },
  sidebarItem: {
    height: SIDEBAR_ITEM_H,
    minWidth: 44,
    paddingHorizontal: 14,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer', userSelect: 'none' } as object) : null),
  },
  sidebarLabel: {
    fontFamily: AUTH_FONT.sans,
    fontSize: 15,
    fontWeight: '600',
    color: UI2.ink2,
  },
});
