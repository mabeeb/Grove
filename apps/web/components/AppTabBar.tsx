import React from 'react';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fonts, radius, type, useTokens } from '../theme';
import { useUser } from '../utils/UserContext';
import { Adire, Icon, IconName } from './ui';

const TAB_META: Record<string, { label: string; icon: IconName }> = {
  Today: { label: 'Today', icon: 'home' },
  Progress: { label: 'Progress', icon: 'chart' },
  Library: { label: 'Library', icon: 'book' },
  Me: { label: 'Me', icon: 'person' },
};

export function AppTabBar({ state, navigation, isWide }: BottomTabBarProps & { isWide: boolean }) {
  const t = useTokens();
  const insets = useSafeAreaInsets();
  const { plan } = useUser();

  const activeRoute = state.routes[state.index]?.name;
  // Hide navigation tabs during a safety stop on Today so the screen stays focused.
  if (activeRoute === 'Today' && plan && plan.status !== 'plan') {
    return null;
  }

  if (isWide) {
    return (
      <Adire
        style={[
          styles.sidebar,
          {
            paddingTop: Math.max(insets.top, 20) + 8,
            paddingBottom: Math.max(insets.bottom, 20),
          },
        ]}
      >
        <View style={{ gap: 6 }}>
          <Text style={[styles.brandTitle, { color: t.onForest }]}>Workout App</Text>
          <Text style={[type.note, { color: t.onForestMuted, marginBottom: 14 }]}>
            Safe home workouts
          </Text>

          {state.routes.map((route, index) => {
            const isFocused = state.index === index;
            const meta = TAB_META[route.name] ?? { label: route.name, icon: 'home' as IconName };
            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            return (
              <Pressable
                key={route.key}
                onPress={onPress}
                accessibilityRole="tab"
                accessibilityState={{ selected: isFocused }}
                accessibilityLabel={meta.label}
                style={({ pressed }) => [
                  styles.sideItem,
                  isFocused && { backgroundColor: 'rgba(111, 211, 160, 0.2)' },
                  pressed && !isFocused && { opacity: 0.8 },
                ]}
              >
                <Icon
                  name={meta.icon}
                  size={18}
                  color={isFocused ? t.onForest : t.onForestMuted}
                  stroke={isFocused ? 2.2 : 1.8}
                />
                <Text
                  style={[
                    styles.sideLabel,
                    { color: isFocused ? t.onForest : t.onForestMuted },
                  ]}
                >
                  {meta.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[type.note, { color: t.onForestMuted }]}>
          Your plan adapts to today
        </Text>
      </Adire>
    );
  }

  return (
    <View
      style={[
        styles.bottomBar,
        {
          backgroundColor: t.surface,
          borderTopColor: t.line,
          paddingBottom: Math.max(insets.bottom, 10),
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const meta = TAB_META[route.name] ?? { label: route.name, icon: 'home' as IconName };
        const color = isFocused ? t.primaryText : t.text3;

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            accessibilityRole="tab"
            accessibilityState={{ selected: isFocused }}
            accessibilityLabel={meta.label}
            style={styles.bottomTab}
          >
            <Icon name={meta.icon} size={20} color={color} stroke={isFocused ? 2.2 : 1.8} />
            <Text style={[styles.bottomLabel, { color }]}>{meta.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    width: 248,
    paddingHorizontal: 14,
    justifyContent: 'space-between',
  },
  brandTitle: {
    fontFamily: fonts.display,
    fontSize: 20,
    fontWeight: '700',
    paddingHorizontal: 10,
  },
  sideItem: {
    minHeight: 46,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sideLabel: {
    fontFamily: fonts.sans,
    fontSize: 15,
    fontWeight: '600',
  },
  bottomBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 8,
    paddingHorizontal: 8,
  },
  bottomTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minHeight: 48,
  },
  bottomLabel: {
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },
});