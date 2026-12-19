// The community (build queue item 8): adults only. The server checks everything and makes the cards
// (`apps/api/community.py`); the app shows what it answers. Nothing is kept on the phone.
import { useCallback, useEffect, useState } from 'react';
import { useAppConfig } from './appConfig';
import { authFetch, AuthApiError } from './auth';
import { syncNow } from './cloudSync';
import { isAdult } from './leaderboard';
import { triggerSync } from './offlineQueue';
import { API_BASE_URL } from './planEngine';
import { useUser } from './UserContext';

export type Reaction = 'well_done' | 'strong' | 'keep_going';
export type Tab = 'everyone' | 'group';
export type CardKind = 'workout' | 'week';
export interface ShareCard { kind: CardKind; name?: string | null; minutes?: number | null; moves?: number; done?: number; planned?: number }
export interface Author { id: string; nickname: string; you: boolean }
export interface Post {
  id: string;
  author: Author;
  at: number;
  card: ShareCard | null;
  text: string;
  comments_on: boolean;
  reactions: Record<Reaction, number>;
  mine: Reaction | null;
  comments: number;
  /** Reported by several people: only its writer still sees it, until a moderator looks. */
  checking: boolean;
  new_comments: boolean;
}
export interface Comment { id: string; author: Author; at: number; text: string; checking: boolean }
export interface PostWithComments extends Post { thread: Comment[] }
export interface Feed { posts: Post[]; next: string | null; group: number | null }
export interface CommunityMembership {
  member: { nickname: string; dot_on: boolean; muted_until: number | null; new_rules: boolean } | null;
  removed: boolean;
  suggested_nickname: string;
  on_leaderboard: boolean;
  new_comments: number;
  notices: number;
  rules: string[];
  rules_version: string;
}
export interface Notice {
  id: string;
  action: 'remove' | 'mute' | 'remove_member' | 'danger' | 'nickname' | 'let_back' | 'restored' | 'kept_removed';
  kind: 'post' | 'comment' | 'member';
  rule: number | null;
  rule_text: string | null;
  text: string;
  posted_at: number | null;
  can_appeal: boolean;
}

export const REACTIONS: { kind: Reaction; label: string }[] = [
  { kind: 'well_done', label: 'Well done' }, { kind: 'strong', label: 'Strong' }, { kind: 'keep_going', label: 'Keep going' },
];
/** The order in the spec (section 6). The server has the same keys. */
export const REASONS: { key: string; label: string }[] = [
  { key: 'rude', label: 'Rude or bullying' }, { key: 'hate', label: 'Hate or harassment' }, { key: 'unsafe', label: 'Unsafe exercise or health advice' },
  { key: 'spam', label: 'Selling or spam' }, { key: 'private', label: "Someone's private details" }, { key: 'sexual', label: 'Sexual content' }, { key: 'other', label: 'Something else' },
];
export const TEXT_MAX = 280;

const many = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

export function cardLines(card: ShareCard): { title: string; line: string } {
  if (card.kind === 'week') return { title: 'This week', line: `${card.done} of ${many(card.planned ?? 0, 'session')} done` };
  const line = [card.name, card.minutes ? `${card.minutes} min` : '', card.moves ? many(card.moves, 'move') : ''].filter(Boolean).join(' · ');
  return { title: 'Workout done', line };
}

/** 5 min, 3 h, Yesterday, 12 Dec. */
export function ago(at: number, now: Date = new Date()): string {
  const minutes = Math.max(0, Math.floor((now.getTime() / 1000 - at) / 60));
  if (minutes < 1) return 'Now';
  if (minutes < 60) return `${minutes} min`;
  const then = new Date(at * 1000);
  const days = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - new Date(then.getFullYear(), then.getMonth(), then.getDate()).getTime()) / 86400000);
  if (days <= 0) return `${Math.floor(minutes / 60)} h`;
  if (days === 1) return 'Yesterday';
  return then.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/** The same post after tapping a reaction: another one changes it, the same one takes it back. */
export function afterReaction(post: Post, tapped: Reaction): Post {
  const reactions = { ...post.reactions };
  if (post.mine) reactions[post.mine] = Math.max(0, reactions[post.mine] - 1);
  const mine = post.mine === tapped ? null : tapped;
  if (mine) reactions[mine] += 1;
  return { ...post, reactions, mine };
}

async function call<T>(path: string, token: string, method = 'GET', body?: object): Promise<T> {
  const response = await authFetch(`${API_BASE_URL}/v1/community/${path}`, token, {
    method, ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}),
  }).catch(() => { throw new AuthApiError('offline', "Can't reach Grove right now. Please check your connection.", 0); });
  const answer = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = answer?.detail;
    throw new AuthApiError(detail?.code ?? `http_${response.status}`,
      detail?.message ?? (response.status === 429 ? 'Too many tries. Please wait a minute.' : 'That did not work. Please try again.'), response.status);
  }
  return answer as T;
}

export const fetchCommunity = (token: string) => call<CommunityMembership>('membership', token);
export const joinCommunity = (token: string, nickname: string, rules_version: string) => call<CommunityMembership>('membership', token, 'POST', { nickname, rules_version });
export const changeCommunity = (token: string, change: { nickname?: string; dot_on?: boolean }) => call<CommunityMembership>('membership', token, 'PUT', change);
export const leaveCommunity = (token: string) => call<unknown>('membership', token, 'DELETE');
export const markSeen = (token: string) => call<unknown>('seen', token, 'POST').catch(() => null);
export const fetchFeed = (token: string, tab: Tab, cursor = '') => call<Feed>(`feed?tab=${tab}&cursor=${encodeURIComponent(cursor)}`, token);
export const fetchPost = (token: string, id: string) => call<PostWithComments>(`posts/${id}`, token);
export const sendPost = (token: string, post: { text: string; card: CardKind | null; comments_on: boolean }) => call<{ id: string }>('posts', token, 'POST', post);
export const deletePost = (token: string, id: string) => call<unknown>(`posts/${id}`, token, 'DELETE');
export const sendComment = (token: string, postId: string, text: string) => call<{ id: string }>(`posts/${postId}/comments`, token, 'POST', { text });
export const deleteComment = (token: string, id: string) => call<unknown>(`comments/${id}`, token, 'DELETE');
export const sendReaction = (token: string, postId: string, kind: Reaction | null) => call<unknown>(`posts/${postId}/reaction`, token, 'PUT', { kind });
export const sendReport = (token: string, report: { kind: 'post' | 'comment'; id: string; reason: string; note: string; block: boolean }) => call<unknown>('reports', token, 'POST', report);
export const fetchBlocked = (token: string) => call<{ people: { id: string; nickname: string }[] }>('blocks', token).then((r) => r.people);
export const blockMember = (token: string, member_id: string) => call<unknown>('blocks', token, 'POST', { member_id });
export const unblockMember = (token: string, id: string) => call<unknown>(`blocks/${id}`, token, 'DELETE');
export const fetchNotices = (token: string) => call<{ notices: Notice[] }>('notices', token).then((r) => r.notices);
export const closeNotice = (token: string, id: string) => call<unknown>(`notices/${id}/close`, token, 'POST');
export const askAgain = (token: string, id: string, text: string) => call<unknown>(`notices/${id}/appeal`, token, 'POST', { text });

/** Sends what's still waiting on this phone first, so a workout that just finished can be shared. */
export async function fetchCards(token: string): Promise<ShareCard[]> {
  await Promise.all([syncNow().catch(() => {}), triggerSync().catch(() => {})]);
  return (await call<{ cards: ShareCard[] }>('cards', token)).cards;
}

/** May this person open the community at all? Teens never see it. The server checks it again every time. */
export function useCommunityOpen(): boolean {
  const { accountUser, accessToken } = useUser();
  const { community } = useAppConfig();
  return community && Boolean(accessToken) && Boolean(accountUser) && isAdult(accountUser!.date_of_birth);
}

/** What's waiting, for the dot in Me and the card on Today. `again` changes when the page is opened again. */
export function useCommunityNews(again: unknown): { comments: number; notices: number } {
  const { accessToken } = useUser();
  const open = useCommunityOpen();
  const [news, setNews] = useState({ comments: 0, notices: 0 });
  const load = useCallback(() => {
    let active = true;
    if (!open || !accessToken) {
      setNews({ comments: 0, notices: 0 });
      return undefined;
    }
    fetchCommunity(accessToken).then((m) => { if (active) setNews({ comments: m.new_comments, notices: m.notices }); }, () => {});
    return () => { active = false; };
  }, [accessToken, open]);
  useEffect(load, [load, again]);
  return news;
}
