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
import list from './things-night.json';

interface ThingRow { file: string; w: number; h: number; from: string; words: string[]; emoji: string[]; /** The drawing shows more than one of it. */ group?: boolean }
export interface DrawnThing { id: string; src: string; /** Width and height for a font size of 1, so a drawing takes the room its emoji had. */ w: number; h: number }

const rows = list as Record<string, ThingRow>;
const byEmoji = new Map(Object.entries(rows).flatMap(([id, t]) => t.emoji.map(e => [e, id] as const)));

/**
 * The drawing for an emoji, or null. `:dump-truck` names a drawing instead, for a thing no emoji shows. A named one may show
 * several of the thing, since whoever wrote the name chose it.
 */
export function drawnThing(emoji: string): DrawnThing | null {
  const named = emoji.startsWith(':'), id = named ? emoji.slice(1) : byEmoji.get(emoji.trim().replace(/\uFE0F/g, '')), t = id && Object.hasOwn(rows, id) ? rows[id] : undefined;
  if (!id || !t || (t.group && !named)) return null;
  // Long things (a snake, a pencil) may be wider than an emoji and square ones a little smaller, so all look the same size.
  const k = Math.min(1.3 / Math.max(t.w, t.h), 1.1 / Math.sqrt(t.w * t.h));
  return { id, src: `/things/${t.file}`, w: Math.round(t.w * k * 1000) / 1000, h: Math.round(t.h * k * 1000) / 1000 };
}

/** What stops these emoji from being drawn together. Empty = they can be. */
export function drawnIssues(emoji: readonly string[]): string[] {
  const found = emoji.map(e => ({ e, id: drawnThing(e)?.id })), missing = found.filter(f => !f.id).map(f => f.e);
  if (missing.length) return [`Drawn has no drawing of one ${missing.join(' ')}, so the whole page shows emoji: draw it (/draw-picture), or use another thing`];
  const twice = found.filter((f, i) => found.findIndex(o => o.id === f.id) !== i);
  return twice.map(f => `${f.e} and ${found.find(o => o.id === f.id)!.e} are the same drawing (${f.id}), so a child cannot tell them apart`);
}

/** The drawings for everything a primitive shows together, by emoji, or null when it has to stay with emoji. */
export function drawnSet(emoji: readonly string[]): ReadonlyMap<string, DrawnThing> | null {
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
