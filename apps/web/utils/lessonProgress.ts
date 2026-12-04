import { localIsoDate } from './planEngine';
import { awardLessonRead, awardQuizPass, isQuizPass } from './points';
import { getData, removeData, saveData, STORAGE_KEYS } from './storage';
import { weekKeyForDate } from './weeklyReview';

export interface QuizScore {
  correct: number;
  total: number;
  completed_at: string;
}

export interface LessonProgress {
  read: string[];
  quiz_scores: Record<string, QuizScore>;
}

export interface PendingHarderRequest {
  requested_at: string;
  week_key: string;
}

const GATE_LESSON_ID = /^l(01|03)[-_]/;

export async function getLessonProgress(): Promise<LessonProgress> {
  const saved = await getData<LessonProgress>(STORAGE_KEYS.LESSON_PROGRESS).catch(() => null);
  return {
    read: Array.isArray(saved?.read) ? saved.read : [],
    quiz_scores: saved?.quiz_scores && typeof saved.quiz_scores === 'object' ? saved.quiz_scores : {},
  };
}

async function saveLessonProgress(progress: LessonProgress): Promise<void> {
  await saveData(STORAGE_KEYS.LESSON_PROGRESS, progress).catch(() => {});
}

export async function markLessonRead(lessonId: string): Promise<LessonProgress> {
  const progress = await getLessonProgress();
  if (!progress.read.includes(lessonId)) {
    progress.read = [...progress.read, lessonId];
    await saveLessonProgress(progress);
    // First read only (approved points table): reading it again earns nothing.
    await awardLessonRead(lessonId).catch(() => null);
  }
  return progress;
}

export async function recordQuizScore(lessonId: string, correct: number, total: number): Promise<LessonProgress> {
  const progress = await getLessonProgress();
  const earlier = progress.quiz_scores[lessonId];
  const passedBefore = Boolean(earlier && isQuizPass(earlier.correct, earlier.total));
  progress.quiz_scores = {
    ...progress.quiz_scores,
    [lessonId]: { correct, total, completed_at: new Date().toISOString() },
  };
  await saveLessonProgress(progress);
  // First pass only; retakes stay unlimited but never earn again.
  if (!passedBefore && isQuizPass(correct, total)) await awardQuizPass(lessonId).catch(() => null);
  return progress;
}

export function isHarderGateUnlocked(progress: LessonProgress): boolean {
  const gateIds = progress.read.filter((id) => GATE_LESSON_ID.test(id));
  return new Set(gateIds.map((id) => id.split('-')[0])).size >= 2;
}

export async function hasHarderGate(): Promise<boolean> {
  return isHarderGateUnlocked(await getLessonProgress());
}

export async function getPendingHarder(): Promise<PendingHarderRequest | null> {
  return getData<PendingHarderRequest>(STORAGE_KEYS.PENDING_HARDER).catch(() => null);
}

export async function requestHarder(): Promise<PendingHarderRequest> {
  const request = { requested_at: new Date().toISOString(), week_key: weekKeyForDate(localIsoDate()) };
  await saveData(STORAGE_KEYS.PENDING_HARDER, request).catch(() => {});
  return request;
}

export async function clearPendingHarder(): Promise<void> {
  await removeData(STORAGE_KEYS.PENDING_HARDER).catch(() => {});
}
