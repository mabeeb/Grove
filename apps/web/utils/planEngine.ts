import { saveData } from './storage';

export const PLAN_CACHE_KEY = '@workout_app_verified_plan';
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

const LEVEL_NAMES: Record<string, string> = {
  g: 'Gentle',
  m: 'Moderate',
  c: 'Challenging',
};

function getLocalIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function normalizeAnswersPayload(rawAnswers: Record<string, any>): Record<string, any> {
  const answers = { ...rawAnswers };
  if (typeof answers.focus_area === 'string') {
    answers.focus_area = answers.focus_area.trim() ? [answers.focus_area.trim()] : [];
  }
  if (Array.isArray(answers.goals) && answers.goals.includes('shape_area')) {
    if (!answers.focus_mode) {
      answers.focus_mode = 'balanced';
    }
  }
  return answers;
}

export async function generatePlan(rawAnswers: Record<string, any>) {
  const answers = normalizeAnswersPayload(rawAnswers);
  const local_date = getLocalIsoDate();

  const response = await fetch(`${API_BASE_URL}/v1/plan/pick`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ answers, local_date }),
  });

  if (!response.ok) {
    throw new Error(`Plan API returned HTTP ${response.status}`);
  }

  const data = await response.json();

  if (data.status === 'plan') {
    const familyLabel = data.plan_id?.startsWith('older') ? '65+ Supported' : 'Standard';
    const levelLabel = LEVEL_NAMES[data.level] || data.level || 'Gentle';
    const formatted = {
      status: 'plan',
      plan_id: data.plan_id,
      family: familyLabel,
      level: levelLabel,
      days: answers.days || data.formatted_schedule?.length || 3,
      minutes: data.minutes || answers.minutes || 20,
      focus_mode: data.focus_mode || null,
      focus_area: data.focus_area || [],
      summary: Array.isArray(data.why) && data.why.length > 0 ? data.why.join('; ') + '.' : '',
      schedule: data.formatted_schedule || [],
      notes: data.notes || [],
      raw: data,
    };
    await saveData(PLAN_CACHE_KEY, formatted);
    return formatted;
  }

  // The engine's "Missing answers: red_flags, floor_ok" names are for developers; say it plainly.
  const message =
    data.status === 'incomplete_answers'
      ? "Some questions aren't answered yet, so we can't make your personal plan. " +
        'The exercise library stays open. Tap "Update Questionnaire Answers" to finish them.'
      : data.message || 'Personalized plan unavailable.';

  // Pass through safety gates AND focus_unavailable (with reasons & explicit alternatives) untouched
  return {
    status: data.status,
    message,
    reasons: Array.isArray(data.reasons) ? data.reasons : [],
    alternatives: Array.isArray(data.alternatives) ? data.alternatives : [],
    raw: data,
  };
}