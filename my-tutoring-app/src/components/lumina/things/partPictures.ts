/**
 * A picture of one part of a library drawing (Chris, 12-28: "extract a piece from our excavator instead"): the excavator's
 * own bucket, not a bucket for water. Every drawing with a parts or inside view has them; `scripts/drawing-parts.mjs` makes
 * the files and the list.
 *
 * `:excavator/bucket` names one, wherever a drawing's name such as `:excavator` goes: `drawnThing`, `LuminaDrawn`, a canvas's
 * `Drawn`. `LuminaPartInPlace` shows the same part lit on the whole thing.
 */
import list from './partPictures.json';
import type { DrawnThing } from './things';

/** The file's hash, its width and height, and `place` when the part is shown lit on the thing instead of cut out (an animal's leg). */
type PartRow = [hash: string, w: number, h: number, how?: 'place'];
const rows = list as unknown as Record<string, { parts: Record<string, PartRow> }>;

/** As in `scripts/drawing-parts.mjs`, which names the files. */
const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** The names of a thing's parts that have a picture, as its drawing labels them, outside parts first. */
export const pictureParts = (thing: string): string[] => (Object.hasOwn(rows, thing) ? Object.keys(rows[thing].parts) : []);

/** The name that shows a part wherever a drawing's name goes. */
export const partName = (thing: string, part: string) => `:${thing}/${slug(part)}`;

/** The thing and the part, by its label, that a name such as ":excavator/bucket" stands for. */
export function partOfName(name: string): { thing: string; part: string } | null {
  const [thing, wanted] = name.replace(/^:/, '').split('/'), part = wanted && pictureParts(thing).find(p => slug(p) === wanted);
  return part ? { thing, part } : null;
}

/** The picture of one part ("Bucket" or "bucket"), or null when we do not have it. */
export function partPicture(thing: string, part: string): DrawnThing | null {
  const label = pictureParts(thing).find(p => slug(p) === slug(part));
  if (!label) return null;
  const [hash, w, h] = rows[thing].parts[label], k = Math.min(1.3 / Math.max(w, h), 1.1 / Math.sqrt(w * h)), size = (n: number) => Math.round(n * k * 1000) / 1000;
  return { id: `${thing}/${slug(label)}`, src: `/part-pictures/${thing}-${slug(label)}-${hash}.webp`, w: size(w), h: size(h) };
}

const words = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(w => w && !/^(a|an|the|of|its|s)$/.test(w))
  // "Wheels" and "wheel", "hoses" and "hose", but not "glass".
  .map(w => (w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w));
const ends = (long: string[], short: string[]) => short.length > 0 && short.every((w, i) => long[long.length - short.length + i] === w);

/**
 * The part one of these things has that a name means: "Wheel", "the digger's arm" or "Big bucket" in a lesson about them.
 * `sure` is false when the name only holds the part's name among others ("Bucket teeth"), so a drawing of that very name is better.
 */
export function partMeant(name: string, things: readonly string[]): { thing: string; part: string; sure: boolean } | null {
  const said = words(name), all = things.flatMap(thing => {
    // "Excavator bucket" is the bucket, and picks that machine when the lesson is about two.
    const own = words(thing), left = said.filter(w => !own.includes(w));
    return left.length ? pictureParts(thing).map(part => ({ thing, part, is: words(part), left, named: left.length < said.length })) : [];
  }).sort((a, b) => Number(b.named) - Number(a.named));
  const found = (fits: (p: (typeof all)[number]) => boolean, sure: boolean) => { const p = all.find(fits); return p ? { thing: p.thing, part: p.part, sure } : null; };
  const same = (a: string[], b: string[]) => a.join(' ') === b.join(' ');
  return found(p => same(p.is, p.left) || same(p.is, said), true) ?? found(p => ends(p.is, p.left), true) ?? found(p => ends(p.left, p.is), true) ?? found(p => p.is.every(w => p.left.includes(w)), false);
}
