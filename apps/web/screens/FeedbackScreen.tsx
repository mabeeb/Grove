import React, { useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { AppPage, AUTH_FONT, Card, ChoiceChip, Field, LiquidButton, Note, PageHeader, Tick, UI2 } from '../components/ui2';
import { APP_VERSION } from '../utils/appConfig';
import { authFetch } from '../utils/auth';
import { API_BASE_URL } from '../utils/planEngine';
import { useUser } from '../utils/UserContext';

type Kind = 'feedback' | 'idea' | 'bug';
const KINDS: { value: Kind; label: string; ask: string }[] = [
  { value: 'feedback', label: 'How it is', ask: 'What do you like, or not?' },
  { value: 'idea', label: 'An idea', ask: 'What would make Grove better?' },
  { value: 'bug', label: 'A problem', ask: 'What went wrong, and where in the app?' },
];
const MAX = 1000;

/** Me › Tell us what you think (admin, Feedback and safety). New wording here is a draft for the owner. */
export default function FeedbackScreen({ navigation }: any) {
  const { accessToken, accountUser } = useUser();
  const [kind, setKind] = useState<Kind>('feedback');
  const [stars, setStars] = useState<number | null>(null);
  const [text, setText] = useState('');
  const [replyOk, setReplyOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const goBack = () => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Home'));

  const send = async () => {
    if (busy || !accessToken) return;
    Keyboard.dismiss();
    setError(null);
    setBusy(true);
    try {
      const res = await authFetch(`${API_BASE_URL}/v1/feedback`, accessToken, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, text: text.trim(), rating: kind === 'feedback' ? stars : null, reply_ok: replyOk, app_version: APP_VERSION, platform: Platform.OS }),
      }).catch(() => { throw new Error("Can't reach Grove right now. Your words are still here: please try again in a bit."); });
      if (!res.ok) {
        const detail = (await res.json().catch(() => null))?.detail;
        throw new Error(res.status === 429 ? "You've sent a lot today. Please try again in an hour." : detail?.message || 'That did not work. Please try again.');
      }
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That did not work. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppPage hasTabBar={false} glow="right" header={<PageHeader variant="inner" title="Tell us what you think" onBack={goBack} />}>
      {sent ? (
        <Card>
          <Note kind="info" text="Thank you. A person on our team reads every message." />
          <View style={{ height: 16 }} />
          <LiquidButton label="Done" onPress={goBack} />
        </Card>
      ) : (
        <Card>
          <Text style={styles.label}>What is it about?</Text>
          <View style={styles.chips}>
            {KINDS.map((k) => <ChoiceChip key={k.value} label={k.label} selected={kind === k.value} disabled={busy} onPress={() => setKind(k.value)} />)}
          </View>
          {kind === 'feedback' ? (
            <>
              <Text style={[styles.label, { marginTop: 20 }]}>How many stars? (optional)</Text>
              <View style={{ flexDirection: 'row', marginTop: 4, marginLeft: -8 }}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Pressable
                    key={n} accessibilityRole="button" accessibilityLabel={n === 1 ? '1 star' : `${n} stars`} accessibilityState={{ selected: stars === n }}
                    disabled={busy} onPress={() => setStars(stars === n ? null : n)} style={styles.star}
                  >
                    <Svg width={30} height={30} viewBox="0 0 24 24" fill={stars !== null && n <= stars ? UI2.accent : 'none'} stroke={UI2.accent} strokeWidth={1.6} strokeLinejoin="round">
                      <Path d="M12 3l2.7 5.7 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3 1.2-6.2L3 9.5l6.3-.8z" />
                    </Svg>
                  </Pressable>
                ))}
              </View>
            </>
          ) : null}
          <View style={{ height: 18 }} />
          <Field label={KINDS.find((k) => k.value === kind)!.ask} value={text} onChangeText={(v) => { setText(v); setError(null); }} maxLength={MAX} multiline autoCapitalize="sentences" editable={!busy} />
          <Text style={[styles.small, { marginTop: 8 }]}>Please leave out health details. If something hurts badly or you feel unwell, see a doctor.</Text>
          <View style={{ marginTop: 12 }}>
            <Tick label={`You can reply to me${accountUser ? ` at ${accountUser.email}` : ' by email'}`} checked={replyOk} onToggle={() => setReplyOk((v) => !v)} disabled={busy} />
          </View>
          {error ? <View style={{ marginTop: 12 }}><Note text={error} /></View> : null}
          <View style={{ height: 18 }} />
          <LiquidButton label="Send" onPress={send} busy={busy} disabled={busy || !text.trim()} />
        </Card>
      )}
    </AppPage>
  );
}

const styles = StyleSheet.create({
  label: { fontFamily: AUTH_FONT.sans, fontSize: 14, fontWeight: '600', color: UI2.ink },
  small: { fontFamily: AUTH_FONT.sans, fontSize: 13, lineHeight: 19, color: UI2.ink2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  star: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
});
