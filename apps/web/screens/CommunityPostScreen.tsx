import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Keyboard, Text, View } from 'react-native';
import { MoreSheet, PostCard, problem, styles, type Target, WhoLine } from '../components/CommunityBits';
import { AppPage, Card, Field, LiquidButton, Note, PageHeader, UI2 } from '../components/ui2';
import { afterReaction, fetchPost, PostWithComments, Reaction, sendComment, sendReaction, TEXT_MAX } from '../utils/community';
import { useUser } from '../utils/UserContext';

/** One post with its comments. New wording is a draft for the owner's OK. */
export default function CommunityPostScreen({ navigation, route }: any) {
  const { accessToken } = useUser();
  const id = String(route.params?.id ?? '');
  const [post, setPost] = useState<PostWithComments | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [more, setMore] = useState<Target | null>(null);
  const goBack = () => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Community'));

  const load = useCallback(async () => {
    if (!accessToken) return;
    try {
      setPost(await fetchPost(accessToken, id));
    } catch (err) {
      setPost(null);
      setError(problem(err));
    }
  }, [accessToken, id]);
  useEffect(() => { void load(); }, [load]);

  if (!accessToken) return <View style={{ flex: 1, backgroundColor: UI2.bg }} />;
  const react = async (kind: Reaction) => {
    if (!post) return;
    const next = { ...post, ...afterReaction(post, kind) };
    setPost(next);
    setError(null);
    try {
      await sendReaction(accessToken, post.id, next.mine);
    } catch (err) {
      setPost(post);
      setError(problem(err));
    }
  };
  const send = async () => {
    if (busy || !text.trim()) return;
    Keyboard.dismiss();
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await sendComment(accessToken, id, text);
      setText('');
      await load();
    } catch (err) {
      setError(problem(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppPage hasTabBar={false} glow="right" header={<PageHeader variant="inner" title="A post" onBack={goBack} />}>
      {info ? <Note kind="info" text={info} /> : null}
      {!post ? (error ? <Card><Note text={error} /></Card> : <ActivityIndicator color={UI2.accent} accessibilityLabel="Loading" />) : (
        <>
          <PostCard post={post} onReact={(kind) => { void react(kind); }} onMore={() => setMore({ kind: 'post', id: post.id, author: post.author })} />
          {post.thread.length ? (
            <Card style={{ gap: 16 }}>
              <Text style={styles.label}>{post.thread.length === 1 ? '1 comment' : `${post.thread.length} comments`}</Text>
              {post.thread.map((c) => (
                <View key={c.id} style={{ gap: 4 }}>
                  <WhoLine small author={c.author} at={c.at} what="comment" onMore={() => setMore({ kind: 'comment', id: c.id, author: c.author })} />
                  <Text style={styles.body}>{c.text}</Text>
                  {c.checking ? <Text style={styles.small}>A moderator is checking this. Only you can see it for now.</Text> : null}
                </View>
              ))}
            </Card>
          ) : null}
          {error ? <Note text={error} /> : null}
          {post.comments_on ? (
            <Card style={{ gap: 12 }}>
              <Field label="Your comment" value={text} onChangeText={(v) => { setText(v); setError(null); }} maxLength={TEXT_MAX} multiline autoCapitalize="sentences" editable={!busy} />
              <Text style={styles.small}>Be kind. {text.length} of {TEXT_MAX} characters.</Text>
              <LiquidButton label="Send" busy={busy} disabled={!text.trim()} onPress={send} />
            </Card>
          ) : null}
        </>
      )}
      <MoreSheet
        token={accessToken} target={more} onClose={() => setMore(null)}
        onDone={(what, target) => {
          setMore(null);
          if (target.kind === 'post' || (what === 'blocked' && target.author.id === post?.author.id)) {
            goBack();
            return;
          }
          setInfo({ deleted: 'Your comment is gone.', reported: 'Thank you. You won’t see it any more, and a person on our team checks it.', blocked: `${target.author.nickname} is blocked. You can undo it in Community settings.` }[what]);
          void load();
        }}
      />
    </AppPage>
  );
}
