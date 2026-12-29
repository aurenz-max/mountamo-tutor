/**
 * Lumina's things (USER 2026-12-23: canvases and primitives on one set of drawings): one light picture per library
 * drawing, found by the emoji an activity already uses. `scripts/drawing-things.mjs` makes the files and the list from
 * backend/assets/pictures-drawn, so a thing looks the same in a canvas, in a primitive and on a picture card.
 *
 * A canvas shows one with the kit's `Drawn`, a primitive with `LuminaDrawn`. Both keep these rules:
 *  - all or none: one drawing among emoji is a hint;
 *  - one thing is one thing: a drawing of a whole orange beside a half never stands for "one orange";
 *  - two things never share a drawing.
 */
import { partMeant, partName, partOfName, partPicture, pictureParts } from './partPictures';
import list from './things-night.json';

interface ThingRow { file: string; w: number; h: number; from: string; words: string[]; emoji: string[]; /** The drawing shows more than one of it. */ group?: boolean }
export interface DrawnThing { id: string; src: string; /** Width and height for a font size of 1, so a drawing takes the room its emoji had. */ w: number; h: number }

const rows = list as Record<string, ThingRow>;
const byEmoji = new Map(Object.entries(rows).flatMap(([id, t]) => t.emoji.map(e => [e, id] as const)));

/**
 * The drawing for an emoji, or null. `:dump-truck` names a drawing instead, for a thing no emoji shows. A named one may show
 * several of the thing, since whoever wrote the name chose it. `:dump-truck/tailgate` is one part of it (`partPictures.ts`).
 */
export function drawnThing(emoji: string): DrawnThing | null {
  const part = emoji.startsWith(':') && emoji.includes('/') ? partOfName(emoji) : null;
  if (part) return partPicture(part.thing, part.part);
  const named = emoji.startsWith(':'), id = named ? emoji.slice(1) : byEmoji.get(emoji.trim().replace(/\uFE0F/g, '')), t = id && Object.hasOwn(rows, id) ? rows[id] : undefined;
  if (!id || !t || (t.group && !named)) return null;
  // Long things (a snake, a pencil) may be wider than an emoji and square ones a little smaller, so all look the same size.
  const k = Math.min(1.3 / Math.max(t.w, t.h), 1.1 / Math.sqrt(t.w * t.h));
  return { id, src: `/things/${t.file}`, w: Math.round(t.w * k * 1000) / 1000, h: Math.round(t.h * k * 1000) / 1000 };
}

let about: readonly string[] = [];
/** What the open lesson is about ("excavator"), set by `ExhibitProvider` from its topic and objectives. A server never sets it: many lessons run there. */
export const setLessonThings = (things: readonly string[]): void => { about = things; };

/**
 * The name of the part a label stands for in the open lesson: "Bucket" in a lesson about excavators is the excavator's
 * (":excavator/bucket"), not a bucket for water. Null outside such a lesson, for the lesson's own things, and for a
 * sentence, whose last word need not be what it shows.
 */
export function lessonPart(label: string | undefined): string | null {
  if (!about.length || !label || label.trim().split(/\s+/).length > 3) return null;
  const whole = byWord.get(plain(label)), part = whole && about.includes(whole) ? null : partMeant(label, about);
  return part?.sure ? partName(part.thing, part.part) : null;
}

const plain = (word: string) => word.toLowerCase().replace(/[^a-z]+/g, ' ').trim();
/**
 * Each name to its one drawing: the drawing whose own first name it is ("bat" is the animal; the cricket bat is first
 * "cricket bat"), else the one drawing that lists it. A name two drawings claim equally belongs to neither.
 */
const byWord = new Map<string, string | null>();
const claim = (into: Map<string, string | null>, word: string, id: string) => into.set(word, into.has(word) && into.get(word) !== id ? null : id);
const firstNames = new Map<string, string | null>(), otherNames = new Map<string, string | null>();
for (const [id, t] of Object.entries(rows)) {
  if (t.group || !t.words.length) continue;
  claim(firstNames, plain(t.words[0]), id);
  for (const w of Array.from(new Set(t.words.slice(1).map(plain)))) claim(otherNames, w, id);
}
otherNames.forEach((id, w) => byWord.set(w, id));
firstNames.forEach((id, w) => byWord.set(w, id));

/**
 * The drawing whose name is this whole name ("Fire truck", "owls"), or null. Only the whole name counts: a poison dart frog is
 * not our green frog, and a sea lion is not our lion, so a profile of one asks for its own picture instead. "Excavator bucket"
 * and "elephant's trunk" are that thing's own part, and so is "Bucket" alone in a lesson about excavators (`lessonPart`).
 */
export function drawnThingNamed(name: string | undefined): DrawnThing | null {
  const said = plain(name ?? ''), part = lessonPart(name);
  if (part) return drawnThing(part);
  const id = said && [said, said.replace(/es$/, ''), said.replace(/s$/, '')].map(w => byWord.get(w)).find(Boolean);
  return id ? drawnThing(`:${id}`) : partNamed((name ?? '').toLowerCase().replace(/['’]s\b/g, ''));
}

/** The part a name spells out as the thing and then its part, both whole ("fire truck ladder"), or null. */
function partNamed(name: string): DrawnThing | null {
  const said = plain(name).split(' '), one = (word: string) => word.replace(/s$/, '');
  for (let n = said.length - 1; n > 0; n--) {
    const thing = byWord.get(said.slice(0, n).join(' ')), part = said.slice(n).join(' ');
    const label = thing && pictureParts(thing).find(p => one(plain(p)) === one(part));
    if (thing && label) return partPicture(thing, label);
  }
  return null;
}

/** The drawings of things shown side by side, by whole name: all of them and no two alike, or null (all or none, as above). */
export function drawnThingsNamed(names: readonly (string | undefined)[]): DrawnThing[] | null {
  const found = names.map(drawnThingNamed);
  return found.length && found.every(Boolean) && new Set(found.map(t => t!.id)).size === found.length ? found as DrawnThing[] : null;
}

/** What stops these emoji from being drawn together. Empty = they can be. */
export function drawnIssues(emoji: readonly string[]): string[] {
  const found = emoji.map(e => ({ e, id: drawnThing(e)?.id })), missing = found.filter(f => !f.id).map(f => f.e);
  if (missing.length) return [`Drawn has no drawing of one ${missing.join(' ')}, so the whole page shows emoji: draw it (/draw-picture), or use another thing`];
  const twice = found.filter((f, i) => found.findIndex(o => o.id === f.id) !== i);
  return twice.map(f => `${f.e} and ${found.find(o => o.id === f.id)!.e} are the same drawing (${f.id}), so a child cannot tell them apart`);
}

/**
 * The drawings for everything a primitive shows together, by emoji, or null when it has to stay with emoji. Give `labels`,
 * one for each emoji, where the pictures have names: in a lesson about excavators, 🪣 labelled "Bucket" is the excavator's.
 */
export function drawnSet(emoji: readonly string[], labels?: readonly (string | undefined)[]): ReadonlyMap<string, DrawnThing> | null {
  const own = labels?.map(lessonPart);
  if (own?.some(Boolean)) {
    const shown = emoji.map((e, i) => own[i] ?? e), by = new Map<string, string>();
    // One emoji for two different things cannot show both.
    if (emoji.some((e, i) => (by.has(e) && by.get(e) !== shown[i]) || (by.set(e, shown[i]), false))) return null;
    const set = drawnSet(shown);
    return set && new Map(emoji.map((e, i) => [e, set.get(shown[i])!]));
  }
  const all = Array.from(new Set(emoji));
  return all.length && !drawnIssues(all).length ? new Map(all.map(e => [e, drawnThing(e)!])) : null;
}

const COLOURS = /\b(red|orange|yellow|green|blue|purple|violet|pink|brown|black|white|gr[ae]y|gold|silver|colou?rs?)\b/i;
/** Whether any of these names a colour. An emoji car is red and ours is blue, so an activity about colour keeps emoji. */
export const namesColour = (words: readonly (string | undefined)[]): boolean => words.some(w => !!w && COLOURS.test(w));

const files = new Map<string, Promise<string | null>>();
/** A picture file as a data address, or null when it does not load. */
export const asData = (src: string): Promise<string | null> => {
  let file = files.get(src);
  if (!file) {
    file = fetch(src).then(r => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status))))).then(b => new Promise<string>((done, fail) => {
      const reader = new FileReader();
      reader.onload = () => done(String(reader.result));
      reader.onerror = () => fail(reader.error);
      reader.readAsDataURL(b);
    })).catch(() => { files.delete(src); return null; });
    files.set(src, file);
  }
  return file;
};

/** The answer to a canvas page that asks for drawings: its frame has no network, so each travels as data. */
export async function drawnPics(emoji: readonly string[]): Promise<Record<string, DrawnThing | null>> {
  return Object.fromEntries(await Promise.all(emoji.map(async e => {
    const t = drawnThing(e), src = t && await asData(t.src);
    return [e, t && src ? { ...t, src } : null] as const;
  })));
}
