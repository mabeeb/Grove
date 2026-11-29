import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Guided';
import { Card, Eyebrow, Note, Page, Pill } from '../components/ui';
import { Lesson, loadLessons } from '../data/exercisesData';
import { useTokens, type } from '../theme';
import { markLessonRead } from '../utils/lessonProgress';

export default function LessonScreen({ navigation, route }: any) {
  const t = useTokens();
  const insets = useSafeAreaInsets();
  const lessonId = typeof route?.params?.lessonId === 'string' ? route.params.lessonId : '';
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    loadLessons()
      .then((data) => {
        const found = data?.lessons.find((item) => item.id === lessonId) || null;
        if (active) {
          setLesson(found);
          setLoading(false);
        }
        if (found) markLessonRead(found.id).catch(() => {});
      })
      .catch(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [lessonId]);

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={t.primary} />
      </View>
    );
  }

  if (!lesson) {
    return (
      <Page padTop={insets.top + 18}>
        <Note tone="warn">We couldn't find this lesson.</Note>
        <Button label="Back to Library" onPress={() => navigation.navigate('Home', { screen: 'Library' })} />
      </Page>
    );
  }

  return (
    <Page padTop={insets.top + 18}>
      <Eyebrow>{lesson.module}</Eyebrow>
      <Text style={[type.title, { color: t.text }]}>{lesson.title}</Text>
      <Pill tone="lighter" label="Draft for content and professional review" />
      {lesson.subtopics.map((subtopic, index) => (
        <Card key={`${lesson.id}-${index}`}>
          <Text style={[type.heading, { color: t.text }]}>{subtopic.title}</Text>
          <Text style={[type.bodySmall, { color: t.text2 }]}>{subtopic.text}</Text>
        </Card>
      ))}
      <Button icon="check" label={`Take the ${lesson.quiz.length}-question quiz`}
        onPress={() => navigation.navigate('LessonQuiz', { lessonId: lesson.id })} />
      <Button variant="ghost" label="Back to Library" onPress={() => navigation.navigate('Home', { screen: 'Library' })} />
    </Page>
  );
}
