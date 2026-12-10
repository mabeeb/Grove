import { describe, expect, it, vi } from 'vitest';
import { utf8Length, validatePassword } from '../auth';
import { checkSignUp, isTeenDob, teenConsentFor, type SignUpFields } from '../signUp';

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: { getItem: vi.fn(async () => null), setItem: vi.fn(async () => {}), removeItem: vi.fn(async () => {}) },
}));

const today = new Date(2026, 11, 10); // 10 Dec 2026
const adult: SignUpFields = {
  email: ' Ada@Example.com ',
  password: 'Password123',
  dob: '1990-05-01',
  guardianConsent: false,
  guardianName: '',
  guardianEmail: '',
};

describe('sign-up checks (today\'s wording, today\'s order)', () => {
  it('accepts a complete adult form', () => {
    expect(checkSignUp(adult, today)).toBeNull();
    expect(teenConsentFor(adult, today)).toBeUndefined();
  });

  it('checks the email, then the password, then the date of birth', () => {
    expect(checkSignUp({ ...adult, email: 'nope', password: '', dob: '' }, today)).toBe('Please enter a valid email address.');
    expect(checkSignUp({ ...adult, password: 'short', dob: '' }, today)).toBe('Password must be at least 8 characters.');
    expect(checkSignUp({ ...adult, dob: '' }, today)).toBe('Please enter your date of birth.');
  });

  it('refuses passwords the server cannot keep (over 72 bytes)', () => {
    expect(validatePassword('a'.repeat(72))).toBeNull();
    expect(validatePassword('a'.repeat(73))).toBe('Password must be 72 characters or fewer.');
    expect(utf8Length('é')).toBe(2);
    expect(utf8Length('😀')).toBe(4);
    expect(validatePassword('é'.repeat(36))).toBeNull();
    expect(validatePassword('é'.repeat(37))).toBe('Password must be 72 characters or fewer.');
  });

  it('knows who is 13 to 17 on the day', () => {
    expect(isTeenDob('2013-12-10', today)).toBe(true); // 13 today
    expect(isTeenDob('2013-12-11', today)).toBe(false); // 13 tomorrow
    expect(isTeenDob('2008-12-11', today)).toBe(true); // 18 tomorrow
    expect(isTeenDob('2008-12-10', today)).toBe(false); // 18 today
    expect(isTeenDob('', today)).toBe(false);
  });

  it('a teen without consent signs up with sync off; with consent needs the guardian', () => {
    const teen = { ...adult, dob: '2011-03-02' };
    expect(checkSignUp(teen, today)).toBeNull();
    expect(teenConsentFor(teen, today)).toEqual({ given: false, sync_allowed: false });

    const ticked = { ...teen, guardianConsent: true };
    expect(checkSignUp(ticked, today)).toBe("Please enter your parent or guardian's full name.");
    expect(checkSignUp({ ...ticked, guardianName: 'Bisi Ade' }, today)).toBe(
      'Please enter a valid parent or guardian email address.',
    );
    const full = { ...ticked, guardianName: ' Bisi Ade ', guardianEmail: ' Bisi@Example.com ' };
    expect(checkSignUp(full, today)).toBeNull();
    expect(teenConsentFor(full, today)).toEqual({
      given: true,
      guardian_name: 'Bisi Ade',
      guardian_email: 'bisi@example.com',
      consent_date: today.toISOString().split('T')[0],
      sync_allowed: true,
    });
  });
});
