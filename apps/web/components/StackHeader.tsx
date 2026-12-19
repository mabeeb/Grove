import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import { type, useTokens } from '../theme';
import { LiquidButton } from './auth/LiquidButton';
import { Icon, UnderHeader } from './ui';

/** The top of a page opened from another one: a round glass back button and the page's name. */
export function StackHeader({ title, onBack }: { title: string; onBack?: () => void }) {
  const t = useTokens();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingTop: insets.top + 10, backgroundColor: t.bg }]}>
      {onBack ? <LiquidButton label="Back" variant="glass" round height={44} onPress={onBack} icon={<Icon name="back" color={t.text} size={18} stroke={2.4} />} /> : null}
      <Text style={[type.heading, { color: t.text, flex: 1 }]} accessibilityRole="header" numberOfLines={1}>{title}</Text>
    </View>
  );
}

/** Under a StackHeader the phone's top edge is already used, so the page doesn't leave room for it again. */
export function BelowHeader({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <SafeAreaInsetsContext.Provider value={{ ...insets, top: 0 }}>
      <UnderHeader.Provider value={true}>{children}</UnderHeader.Provider>
    </SafeAreaInsetsContext.Provider>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingBottom: 8 },
});
