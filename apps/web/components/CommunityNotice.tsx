// On Today: a moderator did something, so the person isn't left guessing. The words are in Community.
import React, { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { Button } from './Guided';
import { Card, Eyebrow } from './ui';
import { type, useTokens } from '../theme';
import { useCommunityNews } from '../utils/community';

export function CommunityNotice({ navigation }: { navigation: any }) {
  const t = useTokens();
  const [opened, setOpened] = useState(0);
  useEffect(() => navigation.addListener('focus', () => setOpened((n) => n + 1)), [navigation]);
  const { notices } = useCommunityNews(opened);
  if (!notices) return null;
  return (
    <Card>
      <Eyebrow>Community</Eyebrow>
      <Text style={[type.subheading, { color: t.text }]}>There's a message from our moderators</Text>
      <Button label="Read it" onPress={() => navigation.navigate('Community')} />
    </Card>
  );
}
