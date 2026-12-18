// The leaderboard (build queue item 6): adults only, opt-in. The server works out every point and rank
// (`apps/api/leaderboard.py`); the app only shows what it answers. Nothing is kept on the phone.
import COUNTRIES from '../data/countries.json';
import { authFetch, AuthApiError } from './auth';
import { syncNow } from './cloudSync';
import { ageOn, API_BASE_URL } from './planEngine';

export type Board = 'group' | 'country' | 'everyone';
export type Period = 'week' | 'month';

export interface LeaderboardRow {
  id: string;
  rank: number | null; // null: no points yet
  nickname: string | null; // null: this person reported it
  country: string | null;
  points: number;
  streak: number;
  you: boolean;
}

export interface LeaderboardResult {
  board: Board;
  period: Period;
  country: string | null;
  people: number;
  you: { rank: number | null; points: number };
  rows: LeaderboardRow[];
}

export interface Membership {
  member: { nickname: string; country: string | null } | null;
  suggested_nickname: string;
  /** What a moderator decided, so the person isn't left guessing. */
  notice?: 'nickname_reset' | 'hidden' | null;
  /** Joined before members could open each other's profile, and hasn't answered yet. */
  ask_to_show_profile?: boolean;
}

export type ReportKind = 'nickname' | 'picture' | 'bio';

/** Another member, as they chose to be seen. Null: they don't show it, or this person reported it. */
export interface MemberProfile {
  id: string;
  nickname: string | null;
  bio: string | null;
  photo: string | null;
  country: string | null;
  streak: number;
  joined: number;
  you: boolean;
}

/** The design's quick choices; every other country is behind "Another country". */
export const QUICK_COUNTRIES = ['NG', 'GH', 'GB', 'US'];
const NAMES = new Map(COUNTRIES.map((c) => [c.code, c.name]));

export function countryName(code: string | null): string {
  return (code && NAMES.get(code)) || '';
}

export const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

/** Countries whose name has a word starting with what was typed ("cote" finds Côte d'Ivoire). */
export function findCountries(text: string, limit = 6): { code: string; name: string }[] {
  const wanted = plain(text);
  if (!wanted) return [];
  const starts = COUNTRIES.filter((c) => plain(c.name).startsWith(wanted));
  const inside = COUNTRIES.filter((c) => !starts.includes(c) && plain(c.name).includes(` ${wanted}`));
  return [...starts, ...inside].slice(0, limit);
}

/** 18 or over by the account's date of birth. The server checks it again on every call. */
export function isAdult(dateOfBirth: string, today: Date = new Date()): boolean {
  try {
    return ageOn(dateOfBirth, today) >= 18;
  } catch {
    return false;
  }
}

/** One or two letters for the round badge: "Tunde_runs" is TR, "Chi" is C. */
export function initials(nickname: string): string {
  const words = nickname.split(/[\s_.\-]+/).filter(Boolean);
  return words.slice(0, 2).map((w) => [...w][0].toUpperCase()).join('');
}

/** 1st, 2nd, 3rd, 4th, 11th, 212th, 3,320th. */
export function ordinal(n: number): string {
  const tens = n % 100;
  const suffix = tens >= 11 && tens <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th';
  return `${withCommas(n)}${suffix}`;
}

export function withCommas(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

async function call<T>(path: string, token: string, init?: RequestInit): Promise<T> {
  const response = await authFetch(`${API_BASE_URL}/v1/leaderboard/${path}`, token, init);
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = body?.detail;
    const fallback = response.status === 429 ? 'Too many tries. Please wait a minute and try again.' : 'Could not load the leaderboard. Please try again.';
    throw new AuthApiError(detail?.code ?? `http_${response.status}`, detail?.message ?? fallback, response.status);
  }
  return body as T;
}

const json = (method: string, body: object): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export const fetchMembership = (token: string) => call<Membership>('membership', token);

export const saveMembership = (token: string, nickname: string, country: string | null) =>
  call<Membership>('membership', token, json('POST', { nickname, country }));

export const leaveLeaderboard = (token: string) => call<unknown>('membership', token, { method: 'DELETE' });

export const fetchPerson = (token: string, memberId: string) => call<MemberProfile>(`people/${memberId}`, token);

export const reportMember = (token: string, memberId: string, kind: ReportKind) =>
  call<unknown>('reports', token, json('POST', { member_id: memberId, kind }));

/** Sends points still waiting on this phone first, so a workout that just finished shows. */
export async function fetchBoard(token: string, board: Board, period: Period): Promise<LeaderboardResult> {
  await syncNow().catch(() => {});
  return call<LeaderboardResult>(`${board}?period=${period}`, token);
}
