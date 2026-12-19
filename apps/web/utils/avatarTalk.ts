// The words the app and the avatar's own page say to each other. The page has no internet access and
// is given only the look, never a name, an email or a health answer.
import { isAvatarPicture, type AvatarLook } from './avatarLook';

export type AvatarView = 'full' | 'upper' | 'face' | 'feet';
export type FromAvatar = { type: 'ready' } | { type: 'failed' } | { type: 'snap'; id: number; picture: string | null };
export interface AvatarStageHandle { snap: () => Promise<string | null> }
export interface AvatarStageProps { look: AvatarLook; view: AvatarView; onReady?: () => void; onFailed?: () => void }

export function toAvatar(message: { type: 'look'; look: AvatarLook; instant?: boolean } | { type: 'view'; view: AvatarView } | { type: 'snap'; id: number }): string {
  if (message.type === 'look') { const { pic, ...look } = message.look; void pic; return JSON.stringify({ to: 'grove-avatar', ...message, look }); }
  return JSON.stringify({ to: 'grove-avatar', ...message });
}

export function fromAvatar(text: unknown): FromAvatar | null {
  if (typeof text !== 'string' || text.length > 400_000) return null;
  let m: any;
  try { m = JSON.parse(text); } catch { return null; }
  if (!m || m.from !== 'grove-avatar') return null;
  if (m.type === 'ready' || m.type === 'failed') return { type: m.type };
  if (m.type === 'snap' && Number.isInteger(m.id)) return { type: 'snap', id: m.id, picture: isAvatarPicture(m.picture) ? m.picture : null };
  return null;
}
