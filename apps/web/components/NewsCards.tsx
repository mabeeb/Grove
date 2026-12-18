// Announcements on Today. Draft wording (18 Dec 2026), waiting for the owner's OK.
import React, { useEffect, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { Button } from './Guided';
import { Card, Eyebrow, Note } from './ui';
import { type, useTokens } from '../theme';
import { closeNews, newsWasSeen, turnNews, useNews } from '../utils/news';

export function NewsCards({ accessToken }: { accessToken: string | null }) {
  const t = useTokens();
  const { cards, on } = useNews();
  const [refused, setRefused] = useState(false);
  const top = cards[0]; // one at a time, newest first
  useEffect(() => {
    if (top && accessToken) newsWasSeen(top.id, accessToken);
  }, [top?.id, accessToken]);
  if (!top || !accessToken) return null;
  return (
    <Card>
      <Eyebrow>From the Grove team</Eyebrow>
      <Text style={[type.subheading, { color: t.text }]}>{top.title}</Text>
      <Text style={[type.body, { color: t.text2 }]}>{top.body}</Text>
      {refused ? <Note tone="warn">Notifications are off in your phone’s settings.</Note> : null}
      <View style={{ gap: 8 }}>
        <Button label="Got it" onPress={() => { void closeNews(top.id, accessToken); }} />
        {Platform.OS !== 'web' && !on ? (
          <Button ghost label="Send news like this to my phone" onPress={async () => setRefused(!(await turnNews(true, accessToken)))} />
        ) : null}
      </View>
    </Card>
  );
}
