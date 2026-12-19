// What the Super admin can tell everyone (admin, Settings): a message on top of the app, and a page
// for versions that are too old. Draft wording (18 Dec 2026), waiting for the owner's OK.
import React, { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppConfig } from '../utils/appConfig';
import { tellPerson, useNoteToPerson } from '../utils/noteToPerson';
import { AppPage, AUTH_FONT, Card, cardShadow, LiquidButton, PageHeader, TextLink, UI2 } from './ui2';

/** Stays until it's closed; a new message shows again. */
export function MessageCard() {
  const { message } = useAppConfig();
  const insets = useSafeAreaInsets();
  const [closed, setClosed] = useState('');
  const note = useNoteToPerson(); // about this person's own account, so it goes first
  if (note) {
    return (
      <View style={[styles.card, cardShadow, { top: insets.top + 10 }]} accessibilityRole="alert" accessibilityLiveRegion="polite">
        <Text style={styles.body}>{note}</Text>
        <TextLink label="Close" onPress={() => tellPerson(null)} />
      </View>
    );
  }
  if (!message || closed === message) return null;
  return (
    <View style={[styles.card, cardShadow, { top: insets.top + 10 }]} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Text style={styles.from}>From the Grove team</Text>
      <Text style={styles.body}>{message}</Text>
      <TextLink label="Close" onPress={() => setClosed(message)} />
    </View>
  );
}

export function UpdatePage() {
  return (
    <AppPage hasTabBar={false} header={<PageHeader variant="inner" title="Please update Grove" />}>
      <Card>
        <Text style={styles.body}>
          {Platform.OS === 'web'
            ? 'This page is from an older version. Reload it to carry on.'
            : 'This version is too old to carry on. Please update the app.'}
        </Text>
        <Text style={[styles.body, { marginTop: 8 }]}>Everything you saved is still here.</Text>
        {Platform.OS === 'web' ? (
          <View style={{ marginTop: 18 }}>
            <LiquidButton label="Reload" onPress={() => window.location.reload()} />
          </View>
        ) : null}
      </Card>
    </AppPage>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute', left: 14, right: 14, maxWidth: 460, alignSelf: 'center', zIndex: 60,
    paddingHorizontal: 18, paddingTop: 14, paddingBottom: 4, borderRadius: 20, backgroundColor: '#FFFFFF',
  },
  from: { fontFamily: AUTH_FONT.sans, fontSize: 13, fontWeight: '600', color: UI2.ink2 },
  body: { fontFamily: AUTH_FONT.sans, fontSize: 15, lineHeight: 22, color: UI2.ink },
});
