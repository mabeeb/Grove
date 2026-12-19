import React, { useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { AppPage, AUTH_FONT, Card, Field, LiquidButton, PageHeader, TextLink, UI2 } from '../components/ui2';
import { HELP, type HelpItem } from '../data/help';
import { useCommunityOpen } from '../utils/community';
import { ageOn } from '../utils/planEngine';
import { useUser } from '../utils/UserContext';

/** Every word typed must be somewhere in the question or its answer. */
export function matches(item: HelpItem, typed: string): boolean {
  const text = `${item.q} ${item.a}`.toLowerCase();
  return typed.toLowerCase().split(/\s+/).every((word) => text.includes(word));
}

/** Me › Help (item 9): the emergency line first, then questions and answers (data/help.ts, a draft). */
export default function HelpScreen({ navigation }: any) {
  const { accountUser } = useUser();
  const communityOpen = useCommunityOpen();
  const [open, setOpen] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const adult = Boolean(accountUser && ageOn(accountUser.date_of_birth, new Date()) >= 18);
  const groups = HELP
    .map((g) => ({ ...g, items: g.items.filter((i) => (!i.adultsOnly || adult) && (!i.community || communityOpen) && matches(i, typed.trim())) }))
    .filter((g) => g.items.length > 0);

  return (
    <AppPage hasTabBar={false} header={<PageHeader variant="inner" title="Help" onBack={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Home'))} />}>
      <View style={styles.urgent} accessibilityRole="alert">
        <Text style={styles.urgentWords}>Chest pain, fainting or trouble breathing? Stop, and call emergency services now (112 in Nigeria).</Text>
        {Platform.OS === 'web' ? null : <View style={{ marginTop: 12 }}><LiquidButton label="Call 112" onPress={() => void Linking.openURL('tel:112').catch(() => {})} /></View>}
      </View>
      <Field label="Find an answer" hint="streak, password, pain..." value={typed} onChangeText={setTyped} autoCapitalize="none" returnKeyType="search" />
      {groups.map((group) => (
        <Card key={group.title}>
          <Text style={styles.title} accessibilityRole="header">{group.title}</Text>
          {group.items.map((item, i) => {
            const shown = open === item.q;
            return (
              <View key={item.q} style={i > 0 ? styles.line : null}>
                <Pressable accessibilityRole="button" aria-expanded={shown} accessibilityState={{ expanded: shown }} onPress={() => setOpen(shown ? null : item.q)} style={styles.q}>
                  <Text style={styles.qText}>{item.q}</Text>
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={UI2.ink3} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                    <Path d={shown ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} />
                  </Svg>
                </Pressable>
                {shown ? (
                  <View style={styles.a}>
                    <Text style={styles.aText}>{item.a}</Text>
                    {item.link ? <TextLink label={item.link.label} onPress={() => navigation.navigate(item.link!.screen, item.link!.params)} /> : <View style={{ height: 14 }} />}
                  </View>
                ) : null}
              </View>
            );
          })}
        </Card>
      ))}
      {groups.length === 0 ? <Text style={styles.none}>Nothing found. Try one simple word, or ask us below.</Text> : null}
      <Card>
        <Text style={styles.title}>Still stuck?</Text>
        <Text style={styles.aText}>Write to us. A person on our team reads every message.</Text>
        <View style={{ height: 14 }} />
        <LiquidButton label="Write to us" variant="glass" onPress={() => navigation.navigate('Feedback')} />
      </Card>
    </AppPage>
  );
}

const styles = StyleSheet.create({
  urgent: { borderRadius: 20, padding: 18, backgroundColor: UI2.dangerBg },
  urgentWords: { fontFamily: AUTH_FONT.sans, fontSize: 16, lineHeight: 23, fontWeight: '700', color: UI2.danger },
  title: { fontFamily: AUTH_FONT.sans, fontSize: 17, lineHeight: 23, fontWeight: '700', color: UI2.ink, marginBottom: 4 },
  line: { borderTopWidth: 1, borderTopColor: UI2.line },
  q: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  qText: { flex: 1, fontFamily: AUTH_FONT.sans, fontSize: 15, lineHeight: 21, fontWeight: '600', color: UI2.ink },
  a: { paddingBottom: 4 },
  aText: { fontFamily: AUTH_FONT.sans, fontSize: 15, lineHeight: 22, color: UI2.ink2 },
  none: { fontFamily: AUTH_FONT.sans, fontSize: 15, lineHeight: 22, color: UI2.ink2, textAlign: 'center' },
});
