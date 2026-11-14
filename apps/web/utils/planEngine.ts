// Rule-based plan generator matching the project specs

export interface UserAnswers {
  nickname?: string;
  date_of_birth?: string;
  gender?: string;
  activity?: string;
  floor_ok?: boolean;
  start_intensity?: string;
  days?: number;
  minutes?: number;
  [key: string]: any;
}

export function calculateAge(dobString: string): number {
  if (!dobString) return 30; // default adult age if missing
  const today = new Date();
  const birthDate = new Date(dobString);
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
}

export function generatePlan(answers: UserAnswers) {
  const age = calculateAge(answers.date_of_birth || '');
  const family = age >= 65 ? '65+ (Seated & Balance)' : 'Standard Bodyweight';
  
  // Determine level based on activity and start intensity
  let level = 'Moderate';
  if (answers.start_intensity === 'very_gentle' || answers.activity === 'barely' || answers.activity === 'light') {
    level = 'Gentle';
  } else if (answers.start_intensity === 'challenging' || answers.activity === 'regular') {
    level = 'Challenging';
  }

  const days = answers.days || 3;
  const minutes = answers.minutes || 20;

  // Mocking session titles based on days and family rules
  let sessions: string[] = [];
  if (days === 1) {
    sessions = ['Full Body Session'];
  } else if (days === 2) {
    sessions = ['Full Body A', 'Full Body B'];
  } else if (days === 3) {
    sessions = ['Full Body A', 'Full Body B', 'Cardio & Full Body'];
  } else if (days === 4) {
    sessions = ['Push Day', 'Legs Day', 'Pull & Core', 'Cardio & Full Body'];
  } else {
    sessions = ['Push Day', 'Legs Day', 'Active Recovery & Core', 'Pull & Core', 'Cardio & Full Body'];
  }

  return {
    family,
    level,
    days,
    minutes,
    sessions,
    summary: `${level} plan tailored for ${days} days a week (${minutes} mins/session).`
  };
}