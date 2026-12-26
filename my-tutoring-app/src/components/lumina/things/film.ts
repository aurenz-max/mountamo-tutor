/**
 * Short films made of Lumina's own drawings: the pictures of a narrated story (`media-player`). A film is a list of shots. Each
 * shot has one spoken line and what is seen while it is said: things in a painted place, one thing close up, its named
 * parts, its inside at work, or a change that plays once. The lesson's writer directs it (`FILM_RULES`, `filmLibrary`); this file
 * checks what was written, so a shot that reaches the screen can always be drawn. `ui/LuminaFilm.tsx` shows it.
 *
 * No React here: the server uses it too.
 */
import { changeOf } from './changes';
import changes from './changes.json';
import moving from './moving.json';
import { drawnThing } from './things';
import list from './things-night.json';
import { viewedThing } from './views';

export const FILM_PLACES = ['meadow', 'garden', 'farm', 'forest', 'park', 'beach', 'snow', 'space', 'room', 'bedroom', 'kitchen', 'underwater'] as const;
export type FilmPlace = (typeof FILM_PLACES)[number];
export const FILM_VIEWS = ['scene', 'closeup', 'parts', 'inside', 'change', 'drawn'] as const;
export type FilmView = (typeof FILM_VIEWS)[number];
export const FILM_ACTS = ['stays', 'comes in', 'goes away', 'crosses'] as const;
export type FilmAct = (typeof FILM_ACTS)[number];
export const FILM_SIZES = ['small', 'medium', 'large'] as const;
export type FilmSize = (typeof FILM_SIZES)[number];
export const FILM_TIMES = ['day', 'dusk', 'night'] as const;

export interface FilmActor {
  /** An id from the library of things. */
  thing: string;
  act: FilmAct;
  size: FilmSize;
  /** How many of it stand together, 1 to 6. */
  count: number;
  /** In the air or the sky, not on the ground. */
  up?: boolean;
}

export interface FilmShot {
  /** What the tutor says while it is on the screen: one sentence. */
  line: string;
  view: FilmView;
  /** `scene`: where, when, and who is there. The first actor is the one that moves. */
  place?: FilmPlace;
  time?: (typeof FILM_TIMES)[number];
  weather?: 'rain' | 'snow';
  actors?: FilmActor[];
  /** The one thing of a `closeup`, `parts` or `inside`, or the id of a `change`. */
  thing?: string;
}

interface Row { words: string[]; group?: boolean }
const rows = list as unknown as Record<string, Row>;
const films = moving as unknown as Record<string, { file?: string; inside?: unknown }>;

/** Drawings with nothing to do in a story: faceless figures, and copies that differ only in a detail their name does not tell. */
const LEFT_OUT = /^(blank|builder-bare|curly)-|^(angry|disappointed|happy|laughing|sad|scared|surprised|worried)-(boy|girl)-|^zzz$/;
/** People drawn from the chest up. They are near the child, at the bottom edge of the picture: on the grass they look buried in it. */
const CHEST_UP = /-(face|hands|hand|child)$|^(baby|baker|bearded-man|builder|cold-face|doctor|driver|farmer|firefighter|grandfather|grandmother|haircut|hug|king|mail-carrier|man|mechanic|painter|person|person-medium-dark|queen|quiet|sleep|talking|vet|woman)$|^(boy|girl|child)(-(dark|light|medium|medium-dark|medium-light|with-hands))?$/;
export const filmThings = (): string[] => Object.keys(rows).filter(id => !LEFT_OUT.test(id));

const has = (id: string, view: 'parts' | 'inside') => !!viewedThing(id)?.views[view];

/** Drawings that show something other than what their name suggests. */
const SHOWS: Record<string, string> = { fire: 'a campfire', soil: 'a block cut out of the ground', hole: 'a hole in grass with a spade', fog: 'a foggy city', beach: 'a small island of sand', nest: 'with eggs in it' };

/** The library as the lesson's writer reads it. `*` moves by itself, `+` can be opened to see inside, `=` has named parts. */
export const filmLibrary = (): string => filmThings()
  .map(id => id + (films[id]?.file ? '*' : '') + (has(id, 'inside') ? '+' : '') + (has(id, 'parts') ? '=' : '') + (SHOWS[id] ? ` (${SHOWS[id]})` : '')).join(', ');

export const filmChanges = (): string => Object.entries(changes).map(([id, c]) => `${id} (${c.says})`).join(', ');

// ── Checking what was written ─────────────────────────────────────────────────────────────

/** A shot as a model writes it. Everything may be missing or wrong. */
export interface RawShot {
  line?: string; view?: string; place?: string | null; time?: string | null; weather?: string | null; thing?: string | null;
  actors?: { thing?: string; act?: string; size?: string; count?: number; up?: boolean }[] | null;
}

const oneOf = <T extends string>(all: readonly T[], v: unknown): T | undefined => (all.includes(v as T) ? (v as T) : undefined);
const idOf = (v: unknown): string | undefined => {
  const id = typeof v === 'string' ? v.trim().toLowerCase().replace(/\s*\(.*$/, '').replace(/[*+=]+$/, '').replace(/[\s_]+/g, '-') : '';
  return Object.hasOwn(rows, id) ? id : undefined;
};

/** The most kinds of thing in one scene. More is a crowd, and a child cannot tell which one the tutor means. */
const MOST = 3;

/** The shot, with everything the library cannot show taken out. A shot left with nothing to show is `drawn`: the image model's picture. */
export function readShot(raw: RawShot): FilmShot | null {
  const line = raw.line?.trim();
  if (!line) return null;
  const view = oneOf(FILM_VIEWS, raw.view) ?? 'scene', thing = idOf(raw.thing);
  if (view === 'change') {
    const change = changeOf(raw.thing?.trim() || undefined);
    if (change) return { line, view, thing: change.id };
  }
  if (view === 'parts' || view === 'inside') {
    if (thing && has(thing, view)) return { line, view, thing };
    if (thing) return { line, view: 'closeup', thing };
  }
  if (view === 'closeup' && thing) return { line, view, thing };
  if (view === 'drawn') return { line, view };
  const seen = new Set<string>(), actors: FilmActor[] = [];
  for (const a of raw.actors ?? []) {
    const id = idOf(a.thing);
    if (!id || seen.has(id) || actors.length >= MOST) continue;
    seen.add(id);
    actors.push({
      thing: id, act: oneOf(FILM_ACTS, a.act) ?? 'stays', size: oneOf(FILM_SIZES, a.size) ?? 'medium',
      // A drawing that already shows several of the thing never stands for a number of them.
      count: rows[id].group ? 1 : Math.max(1, Math.min(6, Math.round(Number(a.count) || 1))), ...(a.up ? { up: true } : {}),
    });
  }
  const place = oneOf(FILM_PLACES, raw.place);
  if (!actors.length) return thing ? { line, view: 'closeup', thing } : { line, view: 'drawn' };
  const weather = oneOf(['rain', 'snow'] as const, raw.weather), time = oneOf(FILM_TIMES, raw.time);
  return { line, view: 'scene', place: place ?? 'meadow', actors, ...(time ? { time } : {}), ...(weather ? { weather } : {}) };
}

export const readShots = (raw: readonly RawShot[] | null | undefined): FilmShot[] => (raw ?? []).map(readShot).filter((s): s is FilmShot => !!s);

const plain = (s: string) => ` ${s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;
const names = (id: string) => [id.replace(/-/g, ' '), ...(rows[id]?.words ?? [])];
const says = (text: string, id: string) => names(id).some(w => plain(text).includes(plain(w)) || plain(text).includes(plain(`${w}s`)));

/**
 * Things the film may not show before its question is answered, because seeing one is the answer: the right choice names it
 * and no wrong choice's thing is in the film. The question tests what the child heard. A thing the question itself names is no secret.
 */
export function secretsOf(shots: readonly FilmShot[], check: { question: string; options: readonly string[]; correctOptionIndex: number }): string[] {
  const shown = Array.from(new Set(shots.flatMap(s => [...(s.actors ?? []).map(a => a.thing), ...(s.thing && s.view !== 'change' ? [s.thing] : [])])));
  const right = check.options[check.correctOptionIndex] ?? '', wrong = check.options.filter((_, i) => i !== check.correctOptionIndex);
  const secret = shown.filter(id => says(right, id) && !says(check.question, id));
  return secret.length && wrong.every(w => shown.some(id => says(w, id))) ? [] : secret;
}

/** The film before the answer: its secrets are not in it yet. Its places and its words stay, so the thing can come in as the reward. */
export function withoutSecrets(shots: readonly FilmShot[], secrets: readonly string[]): FilmShot[] {
  if (!secrets.length) return [...shots];
  return shots.map(s => {
    if (s.thing && secrets.includes(s.thing)) return { line: s.line, view: 'scene' as const, place: 'meadow' as const, time: 'night' as const, actors: [] };
    return s.actors ? { ...s, actors: s.actors.filter(a => !secrets.includes(a.thing)) } : s;
  });
}

/** What the child sees once the answer is right: the shot with the secret in it, or the last one. */
export const rewardShot = (shots: readonly FilmShot[], secrets: readonly string[]): FilmShot | undefined =>
  shots.find(s => (s.thing && secrets.includes(s.thing)) || s.actors?.some(a => secrets.includes(a.thing))) ?? shots[shots.length - 1];

// ── Where things stand ────────────────────────────────────────────────────────────────────

/** The stage, in its own units. */
export const STAGE = { w: 640, h: 360, ground: 226 } as const;
export interface Placed { thing: string; src: string; x: number; y: number; w: number; h: number; act: FilmAct; /** The one that moves. */ star: boolean; up: boolean; /** Drawn from the chest up, so it stands on the picture's edge and has no shadow. */ near: boolean }

const TALL: Record<FilmSize, number> = { small: 72, medium: 122, large: 186 };
/** In the sky beside a place, the sun and the moon are never larger than this. */
const SKY = 104;

/** Every thing in a scene with its box, far ones first. `y` is the top of the box. */
export function placeActors(actors: readonly FilmActor[]): Placed[] {
  const out: Placed[] = [];
  const spots = { 1: [0.5], 2: [0.34, 0.74], 3: [0.5, 0.18, 0.83] }[Math.min(3, actors.length) as 1 | 2 | 3] ?? [];
  actors.slice(0, MOST).forEach((a, i) => {
    const t = drawnThing(`:${a.thing}`);
    if (!t) return;
    const room = STAGE.w * (actors.length === 1 ? 0.86 : actors.length === 2 ? 0.46 : 0.32), n = a.count;
    // As tall as its size says, but never so wide that it runs into its neighbour. A group stands in one or two rows.
    const cols = n > 3 ? Math.ceil(n / 2) : n, near = CHEST_UP.test(a.thing);
    const tall = near ? Math.max(156, TALL[a.size]) : a.thing === 'sun' || a.thing === 'moon' ? Math.min(SKY, TALL[a.size]) : TALL[a.size], scale = tall * (n > 3 ? 0.62 : n > 1 ? 0.8 : 1) / t.h;
    const step = 1.06, k = Math.min(scale, room / (t.w * (1 + (cols - 1) * step)), (tall * 1.9) / t.w);
    const w = t.w * k, h = t.h * k, centre = STAGE.w * spots[i];
    const foot = near ? STAGE.h : a.up ? 40 + h : i === 0 ? STAGE.h - 30 : STAGE.h - 66;
    const mine: Placed[] = [];
    for (let j = 0; j < n; j++) {
      const row = n > 3 ? Math.floor(j / cols) : 0, inRow = n > 3 && row === 1 ? n - cols : cols, col = j - row * cols;
      const x = Math.max(6, Math.min(STAGE.w - w - 6, centre + (col - (inRow - 1) / 2) * w * step - w / 2));
      const y = foot - h + (n > 3 ? (a.up ? row * h * 1.05 : (row - 1) * h * 0.62) : 0);
      mine.push({ thing: a.thing, src: t.src, x, y: Math.max(8, y), w, h, act: a.act, star: i === 0 && j === 0, up: !!a.up && !near, near });
    }
    // What crosses ends near the far edge, still in sight: the sentence about it may last longer than the walk.
    if (a.act === 'crosses' && i === 0 && actors.length < 3) {
      const left = Math.min(...mine.map(p => p.x)) - 16;
      mine.forEach(p => { p.x -= left; });
    }
    out.push(...mine);
  });
  return out.sort((a, b) => Number(b.up) - Number(a.up) || (a.y + a.h) - (b.y + b.h));
}

// ── Following the voice ───────────────────────────────────────────────────────────────────

const wordsOf = (s: string) => plain(s).trim().split(' ').filter(Boolean);
/** A storyteller's pace for a child, and the breath between sentences. */
const WORD_S = 0.4, BREATH_S = 0.35;
export const lineSeconds = (line: string): number => Math.max(2.4, wordsOf(line).length * WORD_S + BREATH_S);

/** The shot that is on after this many seconds of narration, and whether the last one has had its time. */
export function shotAt(shots: readonly FilmShot[], seconds: number): { index: number; over: boolean } {
  let from = 0;
  for (let i = 0; i < shots.length; i++) {
    from += lineSeconds(shots[i].line);
    if (seconds < from) return { index: i, over: false };
  }
  return { index: Math.max(0, shots.length - 1), over: true };
}

/** Whether the tutor has begun to read these words. Something else said first (a greeting, the end of some praise) does not count. */
export function hasBegun(heard: string, line: string): boolean {
  const opening = wordsOf(line).slice(0, 3).join(' ');
  return !!opening && plain(heard).includes(` ${opening} `);
}

/** A film for a lesson saved before films: one line a sentence, with nothing to show but a picture. */
export const plainShots = (script: string): FilmShot[] =>
  (script.match(/[^.!?]+[.!?]+["”’]?\s*|[^.!?]+$/g) ?? [script]).map(s => s.trim()).filter(Boolean).map(line => ({ line, view: 'drawn' as const }));

// ── What the lesson's writer is told ──────────────────────────────────────────────────────

export const FILM_RULES = `THE FILM: each segment is a short film that plays while the tutor reads. Direct it as "shots": 2-4 shots, each with ONE spoken sentence ("line") and what is seen while it is said. The lines, read in order, are the whole narration.
Views:
- "scene": a painted place ("place", "time", sometimes "weather") with 1-3 "actors" from the LIBRARY. The FIRST actor is the one the sentence is about, and it is the one that moves. "act": "comes in", "crosses" and "goes away" are for things that travel (animals, vehicles, boats); people and objects "stays". "size" follows the real thing beside the others: a mouse is small beside a house. "count": 2-6 when the sentence says how many. "up": true for what is in the sky or the air.
- "closeup": one "thing" from the LIBRARY fills the screen. For meeting a thing or looking at it carefully.
- "parts": one "thing" marked = with its parts coloured and named. Only when the sentence is about its parts.
- "inside": one "thing" marked + opened up, its working parts moving. For how or why it works.
- "change": "thing" is one of the CHANGES. It plays from start to end, so give it the sentence that tells the whole change.
- "drawn": nothing in the LIBRARY fits (a historic event, a real place). A still picture is made from the segment's imagePrompt. Use it only then, and for every shot of that segment.
Rules:
- Use LIBRARY names exactly as written, without the marks. Never put in a thing that only half fits: a wrong picture teaches something wrong. No modern things in a story about the past.
- Prefer things marked *: they move by themselves.
- Change the picture with each sentence: a new view, a new place, or someone new. Never the same view of the same thing in two shots in a row. Keep the place when the story stays there.
- One story, one kind: the same animal, plant or machine from the first segment to the last. If a CHANGE is about the topic, tell the whole story about the kind it shows, and use its other pictures only where they show that kind too.
- What the picture shows and what the sentence says must agree: number, place, weather, time of day, and what the thing is doing.`;
