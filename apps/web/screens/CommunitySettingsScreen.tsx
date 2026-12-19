import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Keyboard, Text, View } from 'react-native';
import { problem, Rules, styles } from '../components/CommunityBits';
import { AppPage, Card, Field, LiquidButton, Note, PageHeader, TextLink, Toggle, UI2 } from '../components/ui2';
import { changeCommunity, CommunityMembership, fetchBlocked, fetchCommunity, leaveCommunity, unblockMember } from '../utils/community';
import { useUser } from '../utils/UserContext';

/** Community › Settings: nickname, the dot, blocked people, the rules, and leaving. New wording is a draft. */
export default function CommunitySettingsScreen({ navigation }: any) {
  const { accessToken } = useUser();
  const [me, setMe] = useState<CommunityMembership | null>(null);
  const [blocked, setBlocked] = useState<{ id: string; nickname: string }[]>([]);
  const [nickname, setNickname] = useState('');
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const goBack = () => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Community'));

  const load = useCallback(async () => {
    if (!accessToken) return;
    try {
      const [next, people] = await Promise.all([fetchCommunity(accessToken), fetchBlocked(accessToken)]);
      setMe(next);
      setBlocked(people);
      setNickname(next.member?.nickname ?? '');
    } catch (err) {
      setError(problem(err));
    }
  }, [accessToken]);
  useEffect(() => { void load(); }, [load]);

  if (!accessToken) return <View style={{ flex: 1, backgroundColor: UI2.bg }} />;
  const run = async (work: () => Promise<string | null>) => {
    if (busy) return;
    Keyboard.dismiss();
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      setInfo(await work());
    } catch (err) {
      setError(problem(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <AppPage hasTabBar={false} glow="right" header={<PageHeader variant="inner" title="Community settings" onBack={goBack} />}>
      {error ? <Note text={error} /> : null}
      {info ? <Note kind="info" text={info} /> : null}
      {!me?.member ? (error ? null : <ActivityIndicator color={UI2.accent} accessibilityLabel="Loading" />) : (
        <>
          <Card style={{ gap: 12 }}>
            <Field label="Nickname" value={nickname} onChangeText={setNickname} maxLength={20} autoCapitalize="none" returnKeyType="done" editable={!busy} />
            <Text style={styles.small}>{me.on_leaderboard ? 'Also your leaderboard nickname. A change shows on both.' : 'You would have the same one on the leaderboard.'}</Text>
            <LiquidButton label="Save" disabled={busy || !nickname.trim() || nickname.trim() === me.member.nickname} onPress={() => run(async () => { setMe(await changeCommunity(accessToken, { nickname })); return 'Your nickname is saved.'; })} />
          </Card>
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Text style={[styles.body, { flex: 1 }]}>Show a dot when someone comments on my posts</Text>
              <Toggle label="Show a dot when someone comments on my posts" value={me.member.dot_on} disabled={busy} onValueChange={(on) => { void run(async () => { setMe(await changeCommunity(accessToken, { dot_on: on })); return null; }); }} />
            </View>
            <Text style={styles.small}>Only inside the app. There are no phone alerts from the community.</Text>
          </Card>
          <Card style={{ gap: 8 }}>
            <Text style={styles.title}>Blocked people</Text>
            {blocked.length === 0 ? <Text style={styles.small}>Nobody.</Text> : blocked.map((p) => (
              <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Text style={[styles.body, { flex: 1 }]}>{p.nickname}</Text>
                <TextLink label={`Unblock ${p.nickname}`} disabled={busy} onPress={() => { void run(async () => { await unblockMember(accessToken, p.id); await load(); return `${p.nickname} is unblocked.`; }); }} />
              </View>
            ))}
            <Text style={styles.small}>They aren't told when you block or unblock them.</Text>
          </Card>
          <Card><Rules rules={me.rules} /></Card>
          <Card style={{ gap: 12 }}>
            <Text style={styles.body}>Leaving hides your posts, comments and reactions at once, and we delete them within 30 days. You can join again later, but they don't come back.</Text>
            <LiquidButton label={sure ? 'Yes, leave' : 'Leave the community'} variant="glass" disabled={busy} onPress={() => {
              if (!sure) { setSure(true); return; }
              void run(async () => { await leaveCommunity(accessToken); navigation.popToTop(); return null; });
            }} />
          </Card>
        </>
      )}
    </AppPage>
  );
}
