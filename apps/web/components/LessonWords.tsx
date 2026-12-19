import React from 'react';
import { Linking, Text } from 'react-native';
import { type, useTokens } from '../theme';
import { lessonText } from '../utils/lessonText';

/** A lesson's paragraph, with its sources as links underneath. */
export function LessonWords({ raw }: { raw: string }) {
  const t = useTokens();
  const { text, sources } = lessonText(raw);
  return (
    <>
      <Text style={[type.body, { color: t.text2, lineHeight: 25 }]}>{text}</Text>
      {sources.map((url) => (
        <Text key={url} accessibilityRole="link" onPress={() => void Linking.openURL(url).catch(() => {})} style={[type.note, { color: t.primaryText, fontWeight: '700', paddingVertical: 8 }]}>
          Source: {url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]}
        </Text>
      ))}
    </>
  );
}
