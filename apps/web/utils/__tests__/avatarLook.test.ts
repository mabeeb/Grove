import { describe, expect, it } from 'vitest';
import { allowedLook, bodiesFor, DEFAULT_LOOK, isAvatarPicture, MAX_PICTURE_LENGTH, readLook, SKIN_TONES, toggleExtra } from '../avatarLook';
import { fromAvatar, toAvatar } from '../avatarTalk';

const PIC = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';

describe('reading a saved avatar', () => {
  it('starts as a mannequin', () => {
    expect(readLook(null)).toEqual(DEFAULT_LOOK);
    expect(readLook('x').tone).toBeNull();
  });
  it('opens an avatar saved before 19 Dec 2026', () => {
    expect(readLook({ tone: 3, hair: 'wrap' })).toMatchObject({ tone: 3, hair: 'headwrap' });
    expect(readLook({ tone: 1, hair: 'braids' })).toMatchObject({ tone: 1, hair: 'braids', top: 'tee' });
  });
  it('puts unknown choices back to the start', () => {
    const look = readLook({ tone: 99, body: '<b>', top: 'constructor', extras: ['watch', '__proto__', 'watch'], topColor: 'teal' });
    expect(look).toMatchObject({ tone: null, body: 'average', top: 'tee', topColor: 'teal', extras: ['watch'] });
  });
  it('keeps only a small JPEG as the picture', () => {
    expect(readLook({ pic: PIC }).pic).toBe(PIC);
    expect(isAvatarPicture('https://example.com/a.jpg')).toBe(false);
    expect(isAvatarPicture('data:image/svg+xml;base64,AAAA')).toBe(false);
    expect(isAvatarPicture('data:image/jpeg;base64,' + 'A'.repeat(MAX_PICTURE_LENGTH))).toBe(false);
  });
  it('never shares the starting list of extras', () => {
    const a = readLook(null); a.extras.push('watch');
    expect(readLook(null).extras).toEqual([]);
  });
});

describe('body shapes', () => {
  const curvy = { ...DEFAULT_LOOK, body: 'curvy', chest: 'fuller' };
  it("offers the extra shapes only to adults with a woman's figure", () => {
    expect(bodiesFor('female', true).length).toBe(10);
    expect(bodiesFor('female', false).length).toBe(5);
    expect(bodiesFor('male', true).length).toBe(5);
  });
  it('puts them back for someone under 18, even if they were saved', () => {
    expect(allowedLook(readLook(curvy), true)).toMatchObject({ body: 'curvy', chest: 'fuller' });
    expect(allowedLook(readLook(curvy), false)).toMatchObject({ body: 'average', chest: 'medium' });
    expect(allowedLook({ ...curvy, figure: 'male' }, true)).toMatchObject({ body: 'average', chest: 'medium' });
  });
});

describe('accessories', () => {
  it('turns on and off, and swaps things worn in the same place', () => {
    expect(toggleExtra([], 'watch')).toEqual(['watch']);
    expect(toggleExtra(['watch'], 'watch')).toEqual([]);
    expect(toggleExtra(['watch', 'glasses'], 'sunglasses')).toEqual(['watch', 'sunglasses']);
  });
});

describe('talking to the avatar page', () => {
  it('sends the look without the saved picture', () => {
    const m = JSON.parse(toAvatar({ type: 'look', look: { ...DEFAULT_LOOK, pic: PIC } }));
    expect(m.to).toBe('grove-avatar');
    expect(m.look.pic).toBeUndefined();
  });
  it('listens only to the avatar, and only to a real picture', () => {
    expect(fromAvatar('{"from":"grove-avatar","type":"ready"}')).toEqual({ type: 'ready' });
    expect(fromAvatar('{"type":"ready"}')).toBeNull();
    expect(fromAvatar('not json')).toBeNull();
    expect(fromAvatar({ from: 'grove-avatar' })).toBeNull();
    expect(fromAvatar(JSON.stringify({ from: 'grove-avatar', type: 'snap', id: 1, picture: PIC }))).toEqual({ type: 'snap', id: 1, picture: PIC });
    expect(fromAvatar(JSON.stringify({ from: 'grove-avatar', type: 'snap', id: 1, picture: 'javascript:alert(1)' }))).toEqual({ type: 'snap', id: 1, picture: null });
  });
});

describe('skin tones', () => {
  it('each has its own number, with none left out, because the number is what is saved', () => {
    expect(SKIN_TONES.map((t) => Number(t.id)).sort((a, b) => a - b)).toEqual(SKIN_TONES.map((_, i) => i));
    expect(new Set(SKIN_TONES.map((t) => t.hex)).size).toBe(12);
    expect(readLook({ tone: 11 }).tone).toBe(11);
  });
});
