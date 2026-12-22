'use client';

/**
 * Stored pictures for the words an activity shows (backend `picture_library.py`, design in backend/docs/PICTURE_LIBRARY.md).
 *
 * Three rules keep a picture from teaching or giving away something it should not:
 *  - all or none: a set of cards shows pictures only when every card has one, since one photo among three emoji is a hint;
 *  - no swapping: once a child has seen an item it keeps what it was shown with;
 *  - no waiting: a picture that is not here within WAIT_MS leaves the emoji in place.
 */
import { useEffect, useState } from 'react';

export interface PictureWord { word: string; emoji?: string }
export type PictureForm = 'photo' | 'cutout';
interface PictureFile { path: string; width: number; height: number }
type StoredPicture = { id: string } & Partial<Record<PictureForm, PictureFile>>;

/** What a set of cards shows. `waiting` lasts WAIT_MS at most. */
export type PictureSet =
  | { state: 'waiting' }
  | { state: 'emoji' }
  | { state: 'pictures'; form: PictureForm; srcOf: (word: string) => string };

const WAIT_MS = 900;
const MAX_ASK = 60;
const API = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';
const keyOf = (w: PictureWord) => `${w.word.trim().toLowerCase()}|${w.emoji ?? ''}`;

const known = new Map<string, Promise<StoredPicture | null>>();
let queue: Array<{ word: PictureWord; done: (p: StoredPicture | null) => void }> = [];

async function ask(batch: typeof queue): Promise<void> {
  try {
    // Loaded here because the sign-in library refuses to start without its settings, and an activity must open without pictures.
    const { authApi } = await import('@/lib/authApiClient');
    const { pictures } = await authApi.post<{ pictures: Array<StoredPicture | null> }>('/api/pictures/find',
      { items: batch.map(q => ({ word: q.word.word, emoji: q.word.emoji })) });
    batch.forEach((q, i) => q.done(pictures[i] ?? null));
  } catch {
    // Signed out, or the backend is away: emoji now, and ask again next time.
    batch.forEach(q => { known.delete(keyOf(q.word)); q.done(null); });
  }
}

/** One stored picture, or null. Words asked for in the same moment go in one request. */
export function findPicture(word: PictureWord): Promise<StoredPicture | null> {
  const key = keyOf(word);
  let found = known.get(key);
  if (!found) {
    found = new Promise(done => {
      if (!queue.length) queueMicrotask(() => { const all = queue; queue = []; for (let i = 0; i < all.length; i += MAX_ASK) void ask(all.slice(i, i + MAX_ASK)); });
      queue.push({ word, done });
    });
    known.set(key, found);
  }
  return found;
}

const loaded = (src: string) => new Promise<boolean>(done => {
  const img = new Image();
  img.onload = () => done(true);
  img.onerror = () => done(false);
  img.src = src;
});

/** The pictures for one set of cards, all in one form and already loaded, or null. */
export async function findPictureSet(words: PictureWord[], prefer: PictureForm): Promise<{ form: PictureForm; sources: Map<string, string> } | null> {
  if (!words.length) return null;
  const pictures = await Promise.all(words.map(findPicture));
  for (const form of prefer === 'photo' ? ['photo', 'cutout'] as const : ['cutout', 'photo'] as const) {
    if (!pictures.every(p => p?.[form])) continue;
    // Two words with the same picture could not be told apart.
    if (new Set(pictures.map(p => p!.id)).size !== new Set(words.map(w => w.word.trim().toLowerCase())).size) return null;
    const sources = new Map(words.map((w, i) => [w.word, API + pictures[i]![form]!.path]));
    return (await Promise.all(Array.from(sources.values(), loaded))).every(Boolean) ? { form, sources } : null;
  }
  return null;
}

/** What to show for the words on screen together. */
export function usePictureSet(words: PictureWord[], prefer: PictureForm = 'photo'): PictureSet {
  const key = `${prefer}:${words.map(keyOf).join(',')}`;
  const [shown, setShown] = useState<{ key: string; set: PictureSet } | null>(null);
  useEffect(() => {
    let open = true;
    const settle = (set: PictureSet) => { if (open) { open = false; setShown({ key, set }); } };
    const timer = setTimeout(() => settle({ state: 'emoji' }), WAIT_MS);
    findPictureSet(words, prefer).then(
      found => settle(found ? { state: 'pictures', form: found.form, srcOf: w => found.sources.get(w) ?? '' } : { state: 'emoji' }),
      () => settle({ state: 'emoji' }));
    return () => { open = false; clearTimeout(timer); };
    // `key` names the words and the form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  if (!words.length) return { state: 'emoji' };
  return shown?.key === key ? shown.set : { state: 'waiting' };
}
