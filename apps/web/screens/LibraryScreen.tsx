import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Adire, Card, Eyebrow, Icon, IconWell, Note, Page } from '../components/ui';
import { Chip } from '../components/Guided';
import { radius, type, useTokens } from '../theme';
import { loadExerciseLibrary, loadLessons, Exercise, Lesson, LessonsData } from '../data/exercisesData';
import { getLessonProgress, LessonProgress } from '../utils/lessonProgress';
import { loadFocusList, FocusList } from '../utils/focusWorkouts';

const SECTIONS = ['Exercises', 'Lessons', 'Focus workouts'] as const;
type LibrarySection = typeof SECTIONS[number];

const EQUIPMENT_FILTERS = [
  { id: 'sturdy_chair', label: 'Sturdy chair' },
  { id: 'wall', label: 'Wall' },
  { id: 'table_or_counter', label: 'Table or counter' },
  { id: 'doorway', label: 'Doorway' },
  { id: 'stable_step', label: 'Step or stairs' },
  { id: 'backpack', label: 'Backpack' },
];

export default function LibraryScreen({ navigation }: any) {
  const t = useTokens();
  const insets = useSafeAreaInsets();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [section, setSection] = useState<LibrarySection>('Exercises');
  const [equipmentFilter, setEquipmentFilter] = useState<string | null>(null);
  const [focus, setFocus] = useState<FocusList | null>(null);
  const [lessons, setLessons] = useState<LessonsData | null>(null);
  const [lessonProgress, setLessonProgress] = useState<LessonProgress>({ read: [], quiz_scores: {} });

  useEffect(() => {
    let active = true;
    loadExerciseLibrary().then((list) => {
      if (active) {
        setExercises(list);
        setLoading(false);
      }
    });
    loadFocusList().then((list) => {
      if (active) setFocus(list);
    });
    loadLessons().then((data) => {
      if (active) setLessons(data);
    });
    getLessonProgress().then((progress) => {
      if (active) setLessonProgress(progress);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      getLessonProgress().then(setLessonProgress).catch(() => undefined);
    });
    return unsubscribe;
  }, [navigation]);

  const query = search.toLowerCase();
  const filteredExercises = exercises.filter(
    (ex) =>
      (!equipmentFilter || ex.equipment.includes(equipmentFilter)) &&
      (ex.name.toLowerCase().includes(query) ||
        ex.primaryArea.toLowerCase().includes(query) ||
        ex.category.toLowerCase().includes(query))
  );

  const courseLessons = lessons?.lessons.slice(0, 5) || [];
  const otherLessons = lessons?.lessons.slice(5) || [];
  const courseDone = courseLessons.filter((lesson) => lessonProgress.read.includes(lesson.id)).length;
  const modules = Array.from(new Set(otherLessons.map((lesson) => lesson.module))).map((module) => ({
    module,
    lessons: otherLessons.filter((lesson) => lesson.module === module),
  }));

  const lessonRow = (lesson: Lesson, idx: number) => {
    const read = lessonProgress.read.includes(lesson.id);
    return (
      <Pressable
        key={lesson.id}
        accessibilityRole="button"
        accessibilityLabel={`${lesson.title} lesson`}
        style={({ pressed }) => [styles.row, { borderTopColor: t.line }, idx === 0 && { borderTopWidth: 0 }, pressed && { opacity: 0.7 }]}
        onPress={() => navigation.navigate('Lesson', { lessonId: lesson.id })}
      >
        <IconWell name="book" bg={t.primarySoft} color={t.primary} size={40} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[type.bodySmall, { color: t.text, fontWeight: '600' }]}>{lesson.title}</Text>
          <Text style={[type.note, { color: t.text3 }]}>
            {read ? 'Read' : 'Not read'} · {lesson.quiz.length} questions
          </Text>
        </View>
        <Icon name="chevron" color={t.text3} size={18} />
      </Pressable>
    );
  };

  // Each focus workout gets its own colour; the first sits on forest.
  const tileLooks = [
    { bg: '', fg: t.onForest, sub: t.mint },
    { bg: t.mint, fg: t.onMint, sub: t.onMint },
    { bg: t.gold, fg: t.onGold, sub: t.onGold },
    { bg: t.infoSoft, fg: t.info, sub: t.info },
    { bg: t.flameSoft, fg: t.flameInk, sub: t.flameInk },
  ];

  return (
    <Page padTop={insets.top + 18}>
      <Text style={[type.title, { color: t.text }]}>Library</Text>
      <View style={styles.chips}>
        {SECTIONS.map((item) => (
          <Chip key={item} label={item} selected={section === item} onPress={() => setSection(item)} />
        ))}
      </View>

      {section === 'Exercises' ? (
        <View style={{ gap: 10 }}>
          <View style={[styles.search, { backgroundColor: t.surface, borderColor: t.line }]}>
            <Icon name="search" color={t.text3} size={20} />
            <TextInput
              style={[type.body, styles.searchInput, { color: t.text }]}
              placeholder="Search by name, body area or type"
              placeholderTextColor={t.text3}
              value={search}
              onChangeText={setSearch}
              accessibilityLabel="Search exercises"
            />
          </View>
          <Text style={[type.note, { color: t.text3 }]}>
            {loading ? 'Loading approved exercises…' : `${filteredExercises.length} of ${exercises.length} trainer-approved moves`}
          </Text>
          <View style={styles.chips}>
            {EQUIPMENT_FILTERS.map((item) => (
              <Chip
                key={item.id}
                label={`${item.label} · ${exercises.filter((ex) => ex.equipment.includes(item.id)).length}`}
                selected={equipmentFilter === item.id}
                onPress={() => setEquipmentFilter((current) => (current === item.id ? null : item.id))}
              />
            ))}
          </View>
          <Text style={[type.heading, { color: t.text, marginTop: 6 }]}>Exercises</Text>
          {loading ? (
            <ActivityIndicator size="large" color={t.primary} style={{ marginTop: 40 }} />
          ) : exercises.length === 0 ? (
            <Note tone="warn">Could not load exercises. Check that the server is running on port 8000.</Note>
          ) : (
            <Card style={{ gap: 0, paddingVertical: 4 }}>
              {filteredExercises.map((ex: Exercise, idx: number) => (
                <Pressable
                  key={ex.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${ex.name}, ${ex.primaryArea}`}
                  style={({ pressed }) => [styles.row, { borderTopColor: t.line }, idx === 0 && { borderTopWidth: 0 }, pressed && { opacity: 0.7 }]}
                  onPress={() => navigation.navigate('ExerciseDetail', { exerciseId: ex.id })}>
                  <IconWell name="person" bg={t.primarySoft} color={t.primary} size={40} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[type.bodySmall, { color: t.text, fontWeight: '600' }]}>{ex.name}</Text>
                    <Text style={[type.note, { color: t.text3 }]}>{ex.primaryArea} · {ex.level} · {ex.category}</Text>
                  </View>
                  <Icon name="chevron" color={t.text3} size={18} />
                </Pressable>
              ))}
            </Card>
          )}
        </View>
      ) : null}

      {section === 'Lessons' ? (
        <View style={{ gap: 10 }}>
          {lessons && lessons.lessons.length > 0 ? (
            <>
              <View style={styles.rowBetween}>
                <Text style={[type.heading, { color: t.text }]}>Beginner course</Text>
                <Text style={[type.note, { color: t.text3 }]}>{courseDone} of 5 done</Text>
              </View>
              <Card style={{ gap: 0, paddingVertical: 4 }}>
                {courseLessons.map(lessonRow)}
              </Card>
              <Note tone="info">Lessons 1 and 3 unlock “Make it harder” from week 4.</Note>
              <Text style={[type.note, { color: t.text3 }]}>{lessons.lesson_count} lessons · draft</Text>
              {modules.map((group) => (
                <View key={group.module} style={{ gap: 8 }}>
                  <Eyebrow>{group.module}</Eyebrow>
                  <Card style={{ gap: 0, paddingVertical: 4 }}>
                    {group.lessons.map(lessonRow)}
                  </Card>
                </View>
              ))}
            </>
          ) : null}
        </View>
      ) : null}

      {section === 'Focus workouts' ? (
        <View style={{ gap: 10 }}>
          <View style={styles.rowBetween}>
            <Text style={[type.heading, { color: t.text }]}>Focus workouts</Text>
            <Text style={[type.note, { color: t.text3 }]}>10, 20 or 30 min</Text>
          </View>
          {focus && focus.workouts.length > 0 ? (
            focus.available ? (
              <>
                <View style={styles.tiles}>
                  {focus.workouts.map((w, i) => {
                    const look = tileLooks[i % tileLooks.length];
                    const inner = (
                      <>
                        <Text style={[type.heading, { color: look.fg }]}>{w.name}</Text>
                        <Text style={[type.note, { color: look.sub, fontWeight: '600' }]}>Extra workout</Text>
                      </>
                    );
                    return (
                      <Pressable key={w.id} style={styles.tileWrap} accessibilityRole="button" accessibilityLabel={`${w.name} focus workout`}
                        onPress={() => navigation.navigate('FocusWorkout', { workoutId: w.id, name: w.name, blurb: w.blurb })}>
                        {look.bg ? <View style={[styles.tile, { backgroundColor: look.bg }]}>{inner}</View> : <Adire style={styles.tile}>{inner}</Adire>}
                      </Pressable>
                    );
                  })}
                </View>
                <Text style={[type.note, { color: t.text3 }]}>A short extra workout for one area. It doesn't change your weekly plan.</Text>
              </>
            ) : (
              <Note tone="info">Coming soon: waiting for the trainer's review.</Note>
            )
          ) : null}
        </View>
      ) : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, paddingHorizontal: 14, borderRadius: radius.md, borderWidth: 1.5 },
  searchInput: { flex: 1, height: 48 },
  rowBetween: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tileWrap: { width: '48%', flexGrow: 1 },
  tile: { borderRadius: radius.lg, padding: 14, height: 96, justifyContent: 'space-between' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: 1 },
});
