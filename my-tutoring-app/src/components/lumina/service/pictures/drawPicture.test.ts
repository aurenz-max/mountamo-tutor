import { beforeEach, describe, expect, it, vi } from 'vitest';

const generateContent = vi.fn();
const backend = vi.fn();
vi.mock('../aiClient', () => ({ ai: { models: { generateContent: (p: unknown) => generateContent(p) } } }));
vi.mock('../generation/generationRequest', () => ({ backend: (...a: unknown[]) => backend(...a) }));
import { drawPicture } from './drawPicture';

/** A backend that keeps what it is given. */
const shelf = new Map<string, string>();
const keeps = async (path: string, body: { key: string; jpeg?: string }) => {
  if (path.endsWith('/keep')) { shelf.set(body.key, body.jpeg!); return { kept: true }; }
  return { jpeg: shelf.get(body.key) ?? null };
};

beforeEach(() => {
  shelf.clear();
  backend.mockReset().mockImplementation(keeps);
  let n = 0;
  generateContent.mockReset().mockImplementation(async () => ({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/jpeg', data: `PIC${++n}` } }] } }] }));
});

describe('a lesson picture', () => {
  it('is drawn once, and the same request gets it back', async () => {
    const first = await drawPicture({ show: 'a red barn' });
    expect(await drawPicture({ show: 'a red barn' })).toBe(first);
    expect(first).toBe('data:image/jpeg;base64,PIC1');
    expect(generateContent).toHaveBeenCalledTimes(1);
  });
  it('is another picture when anything that decides it differs', async () => {
    await drawPicture({ show: 'a red barn' });
    await drawPicture({ show: 'a red barn', view: 'inside' });
    await drawPicture({ show: 'a red barn', aspectRatio: '1:1' });
    await drawPicture({ show: 'a red barn', like: 'data:image/jpeg;base64,PIC1' });
    expect(shelf.size).toBe(4);
  });
  it('is drawn all the same when the backend is away', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    backend.mockRejectedValue(new Error('refused'));
    expect(await drawPicture({ show: 'a red barn' })).toBe('data:image/jpeg;base64,PIC1');
  });
  it('is not kept when it still has to be checked', async () => {
    await drawPicture({ show: 'six counters', keep: false });
    expect(backend).not.toHaveBeenCalled();
  });
});
