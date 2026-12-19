import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, Text, View } from 'react-native';
import { MoreSheet, PostCard, problem, Rules, styles, type Target } from '../components/CommunityBits';
import { AppPage, Card, Field, LiquidButton, Note, PageHeader, Segmented, TextLink, Tick, UI2 } from '../components/ui2';
import {
  afterReaction, askAgain, closeNotice, CommunityMembership, Feed, fetchCommunity, fetchFeed, fetchNotices, joinCommunity, markSeen, Notice, Post, Reaction, sendReaction, Tab,
} from '../utils/community';
import { useUser } from '../utils/UserContext';

const when = (s: number) => new Date(s * 1000).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

/**
 * Me › Community (adults only, opt-in): first anything a moderator did, then the Join page, then the
 * posts. Follows `Community (12 Nov 2026).md`. The rules come from the server. New wording is a draft.
 */
export default function CommunityScreen({ navigation }: any) {
  const { accessToken } = useUser();
  const [me, setMe] = useState<CommunityMembership | null>(null);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [error, setError] = useState<string | null>(null);
  const goBack = () => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Home'));

  const load = useCallback(async () => {
    if (!accessToken) return;
    setError(null);
    try {
      const next = await fetchCommunity(accessToken);
      setNotices(next.notices ? await fetchNotices(accessToken) : []);
      setMe(next);
    } catch (err) {
      setError(problem(err));
    }
  }, [accessToken]);
  // Again each time this page comes back: the settings or a new post may have changed it.
  useEffect(() => navigation.addListener('focus', () => { void load(); }), [load, navigation]);

  if (!accessToken) return <View style={{ flex: 1, backgroundColor: UI2.bg }} />;
  const page = (title: string, children: React.ReactNode) => (
    <AppPage hasTabBar={false} glow="right" header={<PageHeader variant="inner" title={title} onBack={goBack} />}>{children}</AppPage>
  );
  if (!me) {
    return page('Community', error ? (
      <Card>
        <Note text={error} />
        <View style={{ height: 14 }} />
        <LiquidButton label="Try again" onPress={() => { void load(); }} />
      </Card>
    ) : <ActivityIndicator color={UI2.accent} accessibilityLabel="Loading" />);
  }
  if (notices.length) {
    return page('From our moderators', <NoticeCard key={notices[0].id} token={accessToken} notice={notices[0]} onDone={() => { setNotices((n) => n.slice(1)); void load(); }} />);
  }
  if (me.removed) return page('Community', <Card><Text style={styles.body}>You can't use the community any more. The rest of Grove works as before.</Text></Card>);
  if (!me.member || me.member.new_rules) return <JoinPage token={accessToken} me={me} onBack={goBack} onJoined={setMe} />;
  return <FeedPage token={accessToken} me={me} navigation={navigation} onBack={goBack} onStale={() => { void load(); }} />;
}

function NoticeCard({ token, notice, onDone }: { token: string; notice: Notice; onDone: () => void }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const it = notice.kind === 'member' ? 'your membership' : `your ${notice.kind}`;
  const said: Record<Notice['action'], string> = {
    remove: `We removed ${it}. Nobody can see it now.`,
    mute: 'You can read the community, but not post, comment or react for 7 days.',
    remove_member: 'We removed you from the community. Your posts and comments are hidden.',
    danger: `We hid ${it} because we're worried about you. You matter to us. If you or someone else is in danger, call emergency services now (112 in Nigeria), or go to someone you trust.`,
    nickname: 'Your nickname broke our rules, so we changed it. You can pick a new one in Community settings.',
    let_back: 'You can take part in the community again.',
    restored: notice.kind === 'member' ? 'We looked again. You can take part in the community again.' : `We looked again and put ${it} back. Sorry about that.`,
    kept_removed: notice.kind === 'member' ? 'We looked again, and our decision stays the same.' : `We looked again, and ${it} stays removed.`,
  };
  const run = async (work: () => Promise<unknown>) => {
    if (busy) return;
    Keyboard.dismiss();
    setBusy(true);
    setError(null);
    try {
      await work();
      onDone();
    } catch (err) {
      setError(problem(err));
      setBusy(false);
    }
  };
  return (
    <Card style={{ gap: 14 }}>
      <Text style={styles.body}>{said[notice.action]}</Text>
      {notice.rule ? <Note kind="info" text={`Rule ${notice.rule}: ${notice.rule_text ?? ''}`} /> : null}
      {notice.text ? <View style={styles.progress}><Text style={styles.body}>{notice.text}</Text></View> : null}
      {notice.can_appeal ? (
        <>
          <Text style={styles.title}>Think we got it wrong?</Text>
          <Field label="Tell us why (optional)" value={note} onChangeText={setNote} maxLength={200} multiline autoCapitalize="sentences" editable={!busy} />
          <Text style={styles.small}>You can ask once. Another person on our team looks at it when there is one, usually within 2 days. If you tap OK now, you can't ask later.</Text>
        </>
      ) : null}
      {error ? <Note text={error} /> : null}
      <LiquidButton label="OK" disabled={busy} onPress={() => run(() => closeNotice(token, notice.id))} />
      {notice.can_appeal ? <LiquidButton label="Ask us to look again" variant="glass" disabled={busy} onPress={() => run(() => askAgain(token, notice.id, note))} /> : null}
    </Card>
  );
}

function JoinPage({ token, me, onBack, onJoined }: { token: string; me: CommunityMembership; onBack: () => void; onJoined: (next: CommunityMembership) => void }) {
  const again = Boolean(me.member?.new_rules);
  const [nickname, setNickname] = useState(me.member?.nickname ?? me.suggested_nickname);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const join = async () => {
    if (busy) return;
    Keyboard.dismiss();
    setBusy(true);
    setError(null);
    try {
      onJoined(await joinCommunity(token, nickname, me.rules_version));
    } catch (err) {
      setError(problem(err));
      setBusy(false);
    }
  };
  return (
    <AppPage
      hasTabBar={false} glow="right"
      header={<PageHeader variant="inner" title={again ? 'Our rules have changed' : 'Join the community?'} subtitle={again ? undefined : 'Share your workouts and cheer others on. There are no messages between members.'} onBack={onBack} />}
    >
      {again ? null : (
        <Card style={{ gap: 8 }}>
          <Text style={styles.body}><Text style={{ fontWeight: '700' }}>Others see: </Text>your nickname, your posts, your comments, and how many people reacted</Text>
          <Text style={styles.body}><Text style={{ fontWeight: '700' }}>Never shown: </Text>your age, gender, where you live, level, plan, points, picture or health answers</Text>
          <Text style={styles.small}>For ages 18 and over for now.</Text>
        </Card>
      )}
      <Card style={{ gap: 16 }}>
        <Rules rules={me.rules} />
        {again ? null : (
          <View>
            <Field label="Nickname" value={nickname} onChangeText={(v) => { setNickname(v); setError(null); }} maxLength={20} autoCapitalize="none" returnKeyType="done" editable={!busy} />
            <Text style={[styles.small, { marginTop: 8 }]}>The same nickname as on the leaderboard. Anyone can report a rude one.</Text>
          </View>
        )}
        <Tick label="I agree to the community rules" checked={agreed} onToggle={() => setAgreed((v) => !v)} disabled={busy} />
        {error ? <Note text={error} /> : null}
        <LiquidButton label={again ? 'Carry on' : 'Join'} busy={busy} disabled={!agreed} onPress={join} />
        <LiquidButton label="Not now" variant="glass" disabled={busy} onPress={onBack} />
      </Card>
    </AppPage>
  );
}

function FeedPage({ token, me, navigation, onBack, onStale }: { token: string; me: CommunityMembership; navigation: any; onBack: () => void; onStale: () => void }) {
  const [tab, setTab] = useState<Tab>('everyone');
  const [feed, setFeed] = useState<(Feed & { tab: Tab }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [more, setMore] = useState<Target | null>(null);
  const latest = useRef(0);
  const muted = me.member?.muted_until ?? null;

  const load = useCallback(async () => {
    const mine = ++latest.current; // a slow answer for the other tab is dropped
    setError(null);
    try {
      const next = await fetchFeed(token, tab);
      if (latest.current !== mine) return;
      setFeed({ ...next, tab });
      void markSeen(token);
    } catch (err) {
      if (latest.current === mine) setError(problem(err));
    }
  }, [tab, token]);
  useEffect(() => {
    void load();
    return () => { latest.current += 1; };
  }, [load, me]);

  const shown = feed?.tab === tab ? feed : null;
  const older = async () => {
    if (!shown?.next || busy) return;
    setBusy(true);
    try {
      const next = await fetchFeed(token, tab, shown.next);
      setFeed((f) => (f && f.tab === tab ? { ...f, next: next.next, posts: [...f.posts, ...next.posts.filter((p) => !f.posts.some((q) => q.id === p.id))] } : f));
    } catch (err) {
      setError(problem(err));
    } finally {
      setBusy(false);
    }
  };
  const put = (post: Post) => setFeed((f) => (f ? { ...f, posts: f.posts.map((p) => (p.id === post.id ? post : p)) } : f));
  const react = async (post: Post, kind: Reaction) => {
    const next = afterReaction(post, kind);
    put(next);
    setError(null);
    try {
      await sendReaction(token, post.id, next.mine);
    } catch (err) {
      put(post);
      setError(problem(err));
    }
  };

  return (
    <AppPage
      hasTabBar={false} glow="right"
      header={<PageHeader variant="inner" title="Community" onBack={onBack} right={<TextLink label="Settings" onPress={() => navigation.navigate('CommunitySettings')} />} />}
    >
      <Segmented options={[{ value: 'everyone', label: 'Everyone' }, { value: 'group', label: 'My group' }]} value={tab} onChange={(v) => { setTab(v); setInfo(null); }} accessibilityLabel="Whose posts" />
      {muted ? <Note kind="info" text={`You can read, but not post, comment or react until ${when(muted)}.`} /> : <LiquidButton label="New post" onPress={() => navigation.navigate('NewPost')} />}
      {info ? <Note kind="info" text={info} /> : null}
      {error ? (
        <Card style={{ gap: 12 }}>
          <Note text={error} />
          <LiquidButton label="Try again" variant="glass" onPress={() => { setError(null); onStale(); }} />
        </Card>
      ) : null}
      {!shown && !error ? <ActivityIndicator color={UI2.accent} accessibilityLabel="Loading" /> : null}
      {shown && tab === 'group' && shown.group === null ? (
        <Card style={{ gap: 14 }}>
          <Text style={styles.body}>My group shows posts from your leaderboard group of up to 30 people. Join the leaderboard to get one.</Text>
          <LiquidButton label="Join the leaderboard" onPress={() => navigation.navigate('Leaderboard')} />
        </Card>
      ) : null}
      {shown && shown.group !== null ? <Text style={styles.small}>Your group: {shown.group === 1 ? '1 person' : `${shown.group} people`}, the same as on the leaderboard.</Text> : null}
      {shown && shown.posts.length === 0 && (tab === 'everyone' || shown.group !== null) ? <Card><Text style={styles.body}>No posts yet. Yours can be the first.</Text></Card> : null}
      {shown?.posts.map((post) => (
        <PostCard
          key={post.id} post={post} onReact={(kind) => { void react(post, kind); }}
          onOpen={() => navigation.navigate('CommunityPost', { id: post.id })}
          onMore={() => setMore({ kind: 'post', id: post.id, author: post.author })}
        />
      ))}
      {shown?.next ? <LiquidButton label="Show older posts" variant="glass" busy={busy} onPress={() => { void older(); }} /> : null}
      {shown?.posts.length ? <Text style={[styles.small, { textAlign: 'center' }]}>Newest first, from the last 30 days. Posts, comments and reactions earn no points.</Text> : null}
      <MoreSheet
        token={token} target={more} onClose={() => setMore(null)}
        onDone={(what, target) => {
          setMore(null);
          setInfo({ deleted: 'Your post is gone.', reported: 'Thank you. You won’t see it any more, and a person on our team checks it.', blocked: `${target.author.nickname} is blocked. You can undo it in Settings.` }[what]);
          void load();
        }}
      />
    </AppPage>
  );
}
