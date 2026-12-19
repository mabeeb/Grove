import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, OptionCard } from '../components/Guided';
import { Card, Eyebrow, Note, Page, Pill } from '../components/ui';
import { Lesson, loadLessons } from '../data/exercisesData';
import { lessonText } from '../utils/lessonText';
import { useTokens, type } from '../theme';
import { recordQuizScore } from '../utils/lessonProgress';

export default function LessonQuizScreen({ navigation, route }: any) {
  const t = useTokens();
  const insets = useSafeAreaInsets();
  const lessonId = typeof route?.params?.lessonId === 'string' ? route.params.lessonId : '';
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const recorded = useRef(false);

  useEffect(() => {
    let active = true;
    loadLessons()
      .then((data) => {
        const found = data?.lessons.find((item) => item.id === lessonId) || null;
        if (active) {
          setLesson(found);
          setLoading(false);
        }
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

  if (!lesson || lesson.quiz.length === 0) {
    return (
      <Page padTop={insets.top + 18}>
        <Note tone="warn">This lesson has no quiz yet.</Note>
        <Button label="Back to Library" onPress={() => navigation.navigate('Home', { screen: 'Library' })} />
      </Page>
    );
  }

  const question = lesson.quiz[Math.min(index, lesson.quiz.length - 1)];
  const correct = selected === question.answer_id;

  const check = () => {
    if (!selected || revealed) return;
    setRevealed(true);
    if (correct) setScore((value) => value + 1);
  };

  const next = async () => {
    if (index + 1 >= lesson.quiz.length) {
      if (!recorded.current) {
        recorded.current = true;
        await recordQuizScore(lesson.id, score, lesson.quiz.length);
      }
      setFinished(true);
      return;
    }
    setIndex((value) => value + 1);
    setSelected(null);
    setRevealed(false);
  };

  if (finished) {
    return (
      <Page padTop={insets.top + 18}>
        <Eyebrow>Quiz complete</Eyebrow>
        <Text style={[type.title, { color: t.text }]}>{lesson.title}</Text>
        <Card>
          <Pill tone="soft" label={`${score} of ${lesson.quiz.length} correct`} />
          <Text style={[type.bodySmall, { color: t.text2 }]}>The explanations stay with each question so you can revisit them.</Text>
        </Card>
        <Button label="Retake quiz" onPress={() => {
          setIndex(0);
          setSelected(null);
          setRevealed(false);
          setScore(0);
          setFinished(false);
          recorded.current = false;
        }} />
        <Button variant="ghost" label="Back to lesson" onPress={() => navigation.navigate('Lesson', { lessonId: lesson.id })} />
      </Page>
    );
  }

  return (
    <Page padTop={insets.top + 18}>
      <Eyebrow>{lesson.title}</Eyebrow>
      <Pill tone="soft" label={`Question ${index + 1} of ${lesson.quiz.length}`} />
      <Card>
        <Text style={[type.heading, { color: t.text }]}>{question.question}</Text>
        <View style={{ gap: 10 }}>
          {question.options.map((option) => (
            <OptionCard
              key={option.id}
              title={option.text}
              selected={selected === option.id}
              onPress={() => { if (!revealed) setSelected(option.id); }}
            />
          ))}
        </View>
        {revealed ? (
          <Note tone={correct ? 'ok' : 'warn'} title={correct ? 'Correct' : `Correct answer: ${question.answer_id}`}>
            {lessonText(question.explanation).text}
          </Note>
        ) : null}
        {!revealed ? (
          <Button label="Check answer" disabled={!selected} onPress={check} />
        ) : (
          <Button label={index + 1 >= lesson.quiz.length ? 'See result' : 'Next question'} onPress={next} />
        )}
      </Card>
    </Page>
  );
}
