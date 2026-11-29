// The illness answer and what follows it, shared by the daily check-in (CheckinScreen) and the question
// before a focus workout (FocusWorkoutScreen), so both always say the same thing.
// Approved by the doctor on 29 Nov 2026 (the owner filled in the doctor's review), with "malaria" taken out:
// having malaria doesn't by itself mean rest, and people can work out once they've recovered. A fever or
// feeling ill today still means rest (confirmed by the owner, 29 Nov 2026).
export const FEELING_FINE = 'Feeling fine and ready';
export const ILL_ANSWER = 'Fever or feeling ill · rest today';
export const ILL_REST_MESSAGE =
  "You said you have a fever or feel ill. Rest today, and skip exercise until you feel well again. See a doctor if you're worried.";
export const EMERGENCY_LINE = 'Chest pain, fainting or trouble breathing? Call emergency services now (112 in Nigeria).';
