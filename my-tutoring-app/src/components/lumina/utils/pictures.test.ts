// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';

const post = vi.hoisted(() => vi.fn());
vi.mock('@/lib/authApiClient', () => ({ authApi: { post } }));

const file = (path: string) => ({ path: `/api/pictures/file/${path}.webp`, width: 9, height: 6 });
const LIBRARY: Record<string, object> = {
  'dump truck': { id: 'dump-truck', photo: file('d1'), cutout: file('d2') },
  excavator: { id: 'excavator', photo: file('e1'), cutout: file('e2') },
  digger: { id: 'excavator', photo: file('e1'), cutout: file('e2') },
  apple: { id: 'apple', cutout: file('a2') },
};
let loads = true;

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  loads = true;
  post.mockReset().mockImplementation(async (_url: string, body: { items: Array<{ word: string }> }) => ({ pictures: body.items.map(i => LIBRARY[i.word] ?? null) }));
  vi.stubGlobal('Image', class { onload?: () => void; onerror?: () => void; set src(_: string) { queueMicrotask(() => (loads ? this.onload : this.onerror)?.()); } });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const words = (...w: string[]) => w.map(word => ({ word, emoji: '🚚' }));
async function shown(...w: string[]) {
  const { usePictureSet } = await import('./pictures');
  const hook = renderHook(({ list }) => usePictureSet(list), { initialProps: { list: words(...w) } });
  const first = hook.result.current;
  await act(async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); });
  return { hook, first };
}

it('waits, then shows every card as a photo, from one request', async () => {
  const { hook, first } = await shown('dump truck', 'excavator');
  expect(first.state).toBe('waiting');
  const set = hook.result.current;
  expect(set).toMatchObject({ state: 'pictures', form: 'photo' });
  expect(set.state === 'pictures' && set.srcOf('excavator')).toMatch(/file\/e1\.webp$/);
  expect(post).toHaveBeenCalledTimes(1);
});

it('uses one form for the whole set', async () => {
  expect((await shown('excavator', 'apple')).hook.result.current).toMatchObject({ state: 'pictures', form: 'cutout' });
});

it.each([
  ['one card has no picture', ['excavator', 'cat']],
  ['two words share a picture', ['excavator', 'digger']],
])('keeps emoji for every card when %s', async (_why, list) => {
  expect((await shown(...list)).hook.result.current.state).toBe('emoji');
});

it('keeps emoji when a file does not load or the lookup fails, and asks again after a failure', async () => {
  loads = false;
  expect((await shown('excavator')).hook.result.current.state).toBe('emoji');
  post.mockRejectedValueOnce(new Error('signed out'));
  expect((await shown('dump truck')).hook.result.current.state).toBe('emoji');
  loads = true;
  expect((await shown('dump truck')).hook.result.current.state).toBe('pictures');
});

it('never swaps a set the child has already seen as emoji', async () => {
  let answer: (v: unknown) => void = () => {};
  post.mockImplementationOnce(() => new Promise(done => { answer = done; }));
  const { hook } = await shown('excavator');
  act(() => { vi.advanceTimersByTime(1000); });
  expect(hook.result.current.state).toBe('emoji');
  await act(async () => { answer({ pictures: [LIBRARY.excavator] }); for (let i = 0; i < 20; i++) await Promise.resolve(); });
  expect(hook.result.current.state).toBe('emoji');
});
