import { afterEach, describe, expect, it, vi } from 'vitest';
import { onClosedAccount, readClosedAccount, sendAppeal, tellClosedAccount } from '../appeal';

const CLOSED = { token: 'key', reason: 'fake', delete_at: 1798000000, selfie: true, status: null };

describe('a closed account', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('reads what the server says, and nothing made up', () => {
    expect(readClosedAccount(CLOSED)).toEqual(CLOSED);
    expect(readClosedAccount({ ...CLOSED, status: 'weird' })?.status).toBeNull();
    for (const bad of [null, 'x', {}, { ...CLOSED, token: 5 }, { ...CLOSED, reason: 'asked' }, { ...CLOSED, delete_at: 'soon' }]) expect(readClosedAccount(bad)).toBeNull();
  });
  it('tells the page that listens', () => {
    const heard = vi.fn();
    const stop = onClosedAccount(heard);
    tellClosedAccount(CLOSED);
    tellClosedAccount({});
    stop();
    tellClosedAccount(CLOSED);
    expect(heard).toHaveBeenCalledTimes(1);
  });
  it('sends the words with the key, and a selfie only when one is asked for', async () => {
    const fetched = vi.fn(async () => ({ ok: true, json: async () => ({}) }));
    vi.stubGlobal('fetch', fetched);
    const closed = readClosedAccount(CLOSED)!;
    expect((await sendAppeal(closed, '  I am real.  ', 'abc')).status).toBe('open');
    await sendAppeal({ ...closed, selfie: false }, 'I am 25.', 'abc');
    const [first, second] = fetched.mock.calls.map((c: any[]) => [c[1].headers.Authorization, JSON.parse(c[1].body)]);
    expect(first).toEqual(['Bearer key', { text: 'I am real.', selfie: 'abc' }]);
    expect(second[1].selfie).toBeNull();
  });
  it('passes on the reason when it is refused', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 409, json: async () => ({ detail: { message: "You've already asked us to look again." } }) })));
    await expect(sendAppeal(readClosedAccount(CLOSED)!, 'Please look again.', 'abc')).rejects.toThrow('already asked');
  });
});
