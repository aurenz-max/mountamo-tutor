'use client';

/**
 * Stored pictures for the words an activity shows (backend `picture_library.py`, design in backend/docs/PICTURE_LIBRARY.md).
 *
 * Three rules keep a picture from teaching or giving away something it should not:
 *  - all or none: a set of cards shows pictures only when every card has one, since one photo among three emoji is a hint.
 *    One form for all is best. Photos may sit beside cut-outs, which are photos too, but never beside drawings;
 *  - no swapping: once a child has seen an item it keeps what it was shown with;
 *  - no waiting: a picture that is not here within WAIT_MS leaves the emoji in place. A lesson written around stored
 *    pictures waits longer, because no emoji shows an excavator and the stand-in is a poor one.
 *
 * A word the library lacks is made and kept by the backend while the activity runs, so a later item or the next lesson has it.
 */
import { useEffect, useMemo, useState } from 'react';
import { movingFile, type MovingFile, type Moves } from '../things/moving';
import { drawnSet, lessonPart, namesColour, type DrawnThing } from '../things/things';

/**
 * `moving` is a drawing that animates by itself. A set shows drawings still, so a child can think; `LuminaPicture` lets one move
 * once its question is done, or when it is the lesson's main picture (`moves`). An activity asks for `moving` itself only when the motion is the lesson.
 */
export type PictureForm = 'photo' | 'cutout' | 'drawing' | 'moving';
interface PictureFile { path: string; width: number; height: number }
export type StoredPicture = { id: string } & Partial<Record<PictureForm, PictureFile>>;
/** `exact`: the sounds of this very word are the lesson, so its picture may not be one a child would call something else.
 *  `picture`: the lesson was written around this stored picture, so it is not looked up. */
export interface PictureWord { word: string; emoji?: string; picture?: StoredPicture; exact?: boolean }

/** What a set of cards shows. `waiting` is short: see the waits below. */
export type PictureSet =
  | { state: 'waiting' }
  /** `drawn`: Lumina's own drawings for the emoji, when every one of them has one. */
  | { state: 'emoji'; drawn?: ReadonlyMap<string, DrawnThing> | null }
  | { state: 'pictures'; formOf: (word: string) => PictureForm; srcOf: (word: string) => string;
      /** The moving form of a drawing on show, when there is one. */
      movingOf?: (word: string, moves: Moves) => MovingFile & { ratio: number } | undefined };

const WAIT_MS = 900;
const WRITTEN_FOR_WAIT_MS = 6000;
const MAX_ASK = 60;
const API = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';
const keyOf = (w: PictureWord) => `${w.word.trim().toLowerCase()}|${w.emoji ?? ''}|${w.exact ? 'exact' : ''}`;

/** In a lesson about excavators "bucket" is the excavator's own, which `drawnSet` shows. Where the sounds of the word are the lesson, any bucket is right. */
const partOf = (w: PictureWord) => (w.exact ? null : lessonPart(w.word));

interface Ask { key: string; word: PictureWord; done: (p: StoredPicture | null) => void }
const known = new Map<string, Promise<StoredPicture | null>>();
let queue: Ask[] = [];

async function ask(batch: Ask[]): Promise<void> {
  try {
    // Loaded here because the sign-in library refuses to start without its settings, and an activity must open without pictures.
    const { authApi } = await import('@/lib/authApiClient');
    const items = batch.map(q => ({ word: q.word.word, emoji: q.word.emoji, exact: q.word.exact }));
    const { pictures, making, wanted } = await authApi.post<{ pictures: Array<StoredPicture | null>; making?: boolean[]; wanted?: boolean[] }>('/api/pictures/find', { items });
    // Making takes most of a minute and nothing here waits for it. It is a request of its own, because the hosted backend works only while one is open.
    if (wanted?.some(Boolean)) void authApi.post('/api/pictures/make', { items: items.filter((_, i) => wanted[i]) }).catch(() => {});
    // One that is being made is asked for again when its item opens.
    batch.forEach((q, i) => { if (!pictures[i] && making?.[i]) known.delete(q.key); q.done(pictures[i] ?? null); });
  } catch {
    // Signed out, or the backend is away: emoji now, and ask again next time.
    batch.forEach(q => { known.delete(q.key); q.done(null); });
  }
}

/**
 * One stored picture, or null. Words asked for in the same moment go in one request. Within one `activity` a word keeps its
 * picture; another activity on the same word gets a different one when the library has several.
 */
export function findPicture(word: PictureWord, activity = ''): Promise<StoredPicture | null> {
  if (word.picture) return Promise.resolve(word.picture);
  // The set was given our own drawing of one part (":excavator/bucket"): the library's bucket for water is another thing.
  if (word.emoji?.startsWith(':') && word.emoji.includes('/')) return Promise.resolve(null);
  if (partOf(word)) return Promise.resolve(null);
  const key = `${activity}|${keyOf(word)}`;
  let found = known.get(key);
  if (!found) {
    found = new Promise(done => {
      if (!queue.length) queueMicrotask(() => { const all = queue; queue = []; for (let i = 0; i < all.length; i += MAX_ASK) void ask(all.slice(i, i + MAX_ASK)); });
      queue.push({ key, word, done });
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

const PHOTOGRAPHED: readonly PictureForm[] = ['photo', 'cutout'];
const FORMS: Record<PictureForm, readonly PictureForm[]> = {
  photo: ['photo', 'cutout', 'drawing'], cutout: ['cutout', 'drawing', 'photo'], drawing: ['drawing', 'cutout', 'photo'],
  moving: ['moving', 'drawing', 'cutout', 'photo'],
};

/** `thing` and `ratio` (width over height) are there for a drawing, which may have a moving form. */
export interface ShownPicture { form: PictureForm; src: string; thing?: string; ratio?: number; /** The moving form's file. */ moving?: string }

/** The pictures for one set of cards, already loaded, or null. */
export async function findPictureSet(words: PictureWord[], prefer: PictureForm, activity = ''): Promise<Map<string, ShownPicture> | null> {
  const pictures = await Promise.all(words.map(w => findPicture(w, activity)));
  // Two words with the same picture could not be told apart.
  if (!words.length || new Set(pictures.map(p => p?.id)).size !== new Set(words.map(w => w.word.trim().toLowerCase())).size) return null;
  const forAll = FORMS[prefer].find(form => pictures.every(p => p?.[form]));
  const shown = new Map<string, ShownPicture>();
  for (let i = 0; i < words.length; i++) {
    const picture = pictures[i], form = forAll ?? PHOTOGRAPHED.find(f => picture?.[f]);
    if (!picture || !form) return null;
    shown.set(words[i].word, { form, src: API + picture[form]!.path, ...(form === 'drawing' ? { thing: picture.id.replace(/-drawing$/, ''), ratio: picture.drawing!.width / picture.drawing!.height, moving: picture.moving && API + picture.moving.path } : {}) });
  }
  return (await Promise.all(Array.from(shown.values(), s => loaded(s.src)))).every(Boolean) ? shown : null;
}

/** What to show for the words on screen together. */
export function usePictureSet(words: PictureWord[], prefer: PictureForm = 'photo', activity = ''): PictureSet {
  const key = `${activity}:${prefer}:${words.map(keyOf).join(',')}`;
  const [shown, setShown] = useState<{ key: string; set: PictureSet } | null>(null);
  useEffect(() => {
    if (!words.length) return;
    let open = true;
    const settle = (set: PictureSet) => { if (open) { open = false; setShown({ key, set }); } };
    const timer = setTimeout(() => settle({ state: 'emoji' }), words.some(w => w.picture) ? WRITTEN_FOR_WAIT_MS : WAIT_MS);
    findPictureSet(words, prefer, activity).then(
      found => settle(found ? { state: 'pictures', formOf: w => found.get(w)?.form ?? prefer, srcOf: w => found.get(w)?.src ?? '', movingOf: (w, moves) => { const p = found.get(w), it = movingFile(p?.thing, 'drawing', moves); return it && p?.ratio && p.moving ? { ...it, src: p.moving, ratio: p.ratio } : undefined; } } : { state: 'emoji' }),
      () => settle({ state: 'emoji' }));
    return () => { open = false; clearTimeout(timer); };
    // `key` names the words and the form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  if (!words.length) return { state: 'emoji' };
  if (shown?.key !== key) return { state: 'waiting' };
  return shown.set.state === 'emoji' ? { state: 'emoji', drawn: namesColour(words.map(w => w.word)) ? null : drawnSet(words.map(w => w.emoji ?? ''), words.map(w => (w.exact ? undefined : w.word))) } : shown.set;
}

/**
 * The stored picture of one thing we have not drawn ("sea otter"), or null while there is none. A missing one is made and
 * kept (in the bucket too) while the lesson goes on, so a later lesson has it; nothing waits for it.
 */
export function useStoredPicture(word: string | undefined, activity = ''): string | null {
  const words = useMemo(() => (word?.trim() ? [{ word: word.trim() }] : []), [word]);
  const set = usePictureSet(words, 'photo', activity);
  return word?.trim() && set.state === 'pictures' ? set.srcOf(word.trim()) : null;
}

/** The pictures of the open item, and a first request for those of the later ones, so that they are here when those open. */
export function useActivityPictures(activity: string, open: PictureWord[], all: PictureWord[]): PictureSet {
  const set = usePictureSet(open, 'photo', activity);
  const key = all.map(keyOf).join(',');
  useEffect(() => {
    all.forEach(w => { void findPicture(w, activity); });
    // `key` names the words.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activity, key]);
  return set;
}
