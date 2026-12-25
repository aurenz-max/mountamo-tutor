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
  expect(set).toMatchObject({ state: 'pictures' });
  expect(set.state === 'pictures' && set.formOf('excavator')).toBe('photo');
  expect(set.state === 'pictures' && set.srcOf('excavator')).toMatch(/file\/e1\.webp$/);
  expect(post).toHaveBeenCalledTimes(1);
});

it('uses one form for the whole set when one covers it', async () => {
  const set = (await shown('excavator', 'apple')).hook.result.current;
  expect(set.state === 'pictures' && set.formOf('excavator')).toBe('cutout');
});

it('shows drawings still, and knows which of them can move', async () => {
  LIBRARY.tiger = { id: 'tiger-drawing', drawing: file('c1'), moving: file('c2') };
  LIBRARY.hammer = { id: 'hammer-drawing', drawing: file('h1') };
  const set = (await shown('tiger', 'hammer')).hook.result.current;
  if (set.state !== 'pictures') throw new Error(set.state);
  expect(set.srcOf('tiger')).toMatch(/c1\.webp$/);
  expect(set.movingOf?.('tiger', true)?.src).toMatch(/c2\.webp$/);
  expect(set.movingOf?.('hammer', true)).toBeUndefined();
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

it('shows a photo beside a cut-out when no form covers the set', async () => {
  LIBRARY.barn = { id: 'barn-1', photo: file('b1') };
  const set = (await shown('barn', 'apple')).hook.result.current;
  expect(set.state === 'pictures' && [set.formOf('barn'), set.formOf('apple')]).toEqual(['photo', 'cutout']);
});

it('keeps emoji rather than put a drawing beside a photo', async () => {
  LIBRARY.barn = { id: 'barn-1', photo: file('b1') };
  LIBRARY.kite = { id: 'kite', drawing: file('k1') };
  expect((await shown('barn', 'kite')).hook.result.current.state).toBe('emoji');
});

it('asks again for a picture that is being made, and keeps a word on one picture within an activity', async () => {
  const { findPicture } = await import('./pictures');
  post.mockResolvedValueOnce({ pictures: [null], making: [true] }).mockResolvedValueOnce({ pictures: [{ id: 'crane-1' }] })
    .mockResolvedValueOnce({ pictures: [{ id: 'crane-2' }] });
  const [crane] = words('crane');
  expect(await findPicture(crane, 'one')).toBeNull();
  expect(await findPicture(crane, 'one')).toMatchObject({ id: 'crane-1' });
  expect(await findPicture(crane, 'one')).toMatchObject({ id: 'crane-1' });
  expect(await findPicture(crane, 'two')).toMatchObject({ id: 'crane-2' });
});

it('sends what the library lacks to be made, and shows emoji without waiting for it', async () => {
  post.mockImplementation((url: string) => (url.endsWith('/make') ? new Promise(() => {})
    : Promise.resolve({ pictures: [LIBRARY.excavator, null], making: [false, true], wanted: [false, true] })));
  expect((await shown('excavator', 'crab')).hook.result.current.state).toBe('emoji');
  expect(post.mock.calls.map(([url, body]) => [url, body.items.length])).toEqual([['/api/pictures/find', 2], ['/api/pictures/make', 1]]);
  expect(post.mock.calls[1][1].items[0].word).toBe('crab');
});
