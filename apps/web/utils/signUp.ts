// Sign-up checks for the pencil-and-wood sign-up on the welcome screens (SignUpForm.tsx). The wording
// and order are those of the old plain sign-up in AccountScreen.tsx (removed 10 Dec 2026; spec 05,
// section 11.15: "kept exactly"). Password reset uses the same password rule (auth.ts).
import { isValidEmail, validatePassword, type RegisterTeenConsent } from './auth';

export interface SignUpFields {
  email: string;
  password: string;
  dob: string; // YYYY-MM-DD from DatePicker, or '' until the date is complete
  guardianConsent: boolean;
  guardianName: string;
  guardianEmail: string;
}

/** True for ages 13 to 17 on the given day (guardian consent is asked only then). */
export function isTeenDob(dob: string, today: Date = new Date()): boolean {
  const parts = dob.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return false;
  const [y, m, d] = parts;
  let age = today.getFullYear() - y;
  const monthDiff = today.getMonth() + 1 - m;
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < d)) age -= 1;
  return age >= 13 && age < 18;
}

/** The first problem with the form, in today's order and words, or null when it can be sent. */
export function checkSignUp(fields: SignUpFields, today: Date = new Date()): string | null {
  if (!isValidEmail(fields.email.trim().toLowerCase())) return 'Please enter a valid email address.';
  const pwErr = validatePassword(fields.password);
  if (pwErr) return pwErr;
  if (!fields.dob) return 'Please enter your date of birth.';
  if (isTeenDob(fields.dob, today) && fields.guardianConsent) {
    if (!fields.guardianName.trim()) return "Please enter your parent or guardian's full name.";
    if (!isValidEmail(fields.guardianEmail)) return 'Please enter a valid parent or guardian email address.';
  }
  return null;
}

/**
 * What the server is told about guardian consent: nothing for adults; for ages 13 to 17, either the
 * guardian's details (and sync on) or "not given" (and sync off, so the account stays on this phone).
 */
export function teenConsentFor(fields: SignUpFields, today: Date = new Date()): RegisterTeenConsent | undefined {
  if (!isTeenDob(fields.dob, today)) return undefined;
  if (!fields.guardianConsent) return { given: false, sync_allowed: false };
  return {
    given: true,
    guardian_name: fields.guardianName.trim(),
    guardian_email: fields.guardianEmail.trim().toLowerCase(),
    consent_date: today.toISOString().split('T')[0],
    sync_allowed: true,
  };
}
