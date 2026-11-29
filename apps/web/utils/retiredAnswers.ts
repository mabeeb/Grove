// Answers that sign-up stopped asking and that could still block someone if kept (29 Nov 2026):
// `sick_today` was saved once at sign-up and never cleared, so a "Yes" on day 1 kept the check-in
// answering "rest" and "Feeling strong" hidden. The daily check-in asks it fresh now.
// Used by `UserContext.tsx` when saved answers are loaded. Returns the answers without it.
export function withoutRetiredAnswers<T extends object>(answers: T): { answers: T; changed: boolean } {
  if (!('sick_today' in answers)) return { answers, changed: false };
  const { sick_today: _retired, ...rest } = answers as T & { sick_today?: unknown };
  return { answers: rest as T, changed: true };
}
