import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Keyboard, Text, View } from 'react-native';
import { problem, styles } from '../components/CommunityBits';
import { AppPage, Card, Field, LiquidButton, Note, OptionCard, PageHeader, Tick, UI2 } from '../components/ui2';
import { CardKind, cardLines, fetchCards, sendPost, ShareCard, TEXT_MAX } from '../utils/community';
import { useUser } from '../utils/UserContext';

/** New post: a progress card made by the server, some words, or both. New wording is a draft. */
export default function NewPostScreen({ navigation, route }: any) {
  const { accessToken } = useUser();
  const [cards, setCards] = useState<ShareCard[] | null>(null);
  const [card, setCard] = useState<CardKind | null>(null);
  const [text, setText] = useState('');
  const [commentsOn, setCommentsOn] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const goBack = () => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Community'));
  const wanted = route.params?.card as CardKind | undefined;

  useEffect(() => {
    if (!accessToken) return;
    let active = true;
    fetchCards(accessToken).then(
      (next) => {
        if (!active) return;
        setCards(next);
        if (wanted && next.some((c) => c.kind === wanted)) setCard(wanted);
      },
      (err) => {
        if (!active) return;
        setCards([]);
        setError(problem(err));
      },
    );
    return () => { active = false; };
  }, [accessToken, wanted]);

  if (!accessToken) return <View style={{ flex: 1, backgroundColor: UI2.bg }} />;
  const send = async () => {
    if (busy) return;
    Keyboard.dismiss();
    setBusy(true);
    setError(null);
    try {
      await sendPost(accessToken, { text, card, comments_on: commentsOn });
      // From "Workout done" too: the post is there to see.
      if (route.params?.card) navigation.replace('Community');
      else goBack();
    } catch (err) {
      setError(problem(err));
      setBusy(false);
    }
  };
  return (
    <AppPage hasTabBar={false} glow="right" header={<PageHeader variant="inner" title="New post" onBack={goBack} />}>
      <Card style={{ gap: 10 }}>
        <Text style={styles.label}>Add a progress card</Text>
        {!cards ? <ActivityIndicator color={UI2.accent} accessibilityLabel="Loading" /> : (
          <>
            {cards.map((c) => (
              <OptionCard key={c.kind} title={c.kind === 'week' ? 'My week so far' : 'My last workout'} note={cardLines(c).line || 'Workout done'} selected={card === c.kind} disabled={busy} onPress={() => setCard(c.kind)} />
            ))}
            {cards.length ? <OptionCard title="No card, just words" selected={card === null} disabled={busy} onPress={() => setCard(null)} /> : <Text style={styles.small}>Finish a planned workout and you can share a card about it here.</Text>}
          </>
        )}
      </Card>
      <Card style={{ gap: 12 }}>
        <Field label={card ? 'Say something (optional)' : 'Say something'} value={text} onChangeText={(v) => { setText(v); setError(null); }} maxLength={TEXT_MAX} multiline autoCapitalize="sentences" editable={!busy} />
        <Text style={styles.small}>{text.length} of {TEXT_MAX} characters. Please leave out health details, like an injury, a condition or a pregnancy.</Text>
        <Tick label="Allow comments. You can't change this after posting." checked={commentsOn} onToggle={() => setCommentsOn((v) => !v)} disabled={busy} />
        {error ? <Note text={error} /> : null}
        <LiquidButton label="Post" busy={busy} disabled={!cards || (!card && !text.trim())} onPress={send} />
        <Text style={styles.small}>Everyone in the community can see it. Posts earn no points.</Text>
      </Card>
    </AppPage>
  );
}
