/**
 * "Size it up", the act of the species and machine profiles (PRINCIPLES.md principle 1: the child acts). Before the
 * profile shows how big the thing is, the child drags it to the size they think beside a child figure. The key is the
 * profile's own height or length, read here by code from the text the generator already writes ("4-5 meters tall",
 * "70.7 m long", or at K-2 a comparison such as "about as tall as a door"). Nothing here calls a model.
 */
import { drawnThing, type DrawnThing } from '../../things/things';
import list from '../../things/things-night.json';

/** The child figure beside the thing: a 6-7 year old. */
export const CHILD_METRES = 1.2;

/**
 * A guess within a factor of 1.5 of the real size counts as right. Children's size estimates of animals and machines
 * are commonly off by a factor of two or more; 1.5 still tells an elephant (3 m) from a horse (1.6 m) and a giraffe
 * (5 m), and a bus (12 m) from a car (4.5 m), so "right" means the child knows which size class the thing is in.
 */
export const SIZE_TOLERANCE = 1.5;

/** The handle's range, the same for every thing so the track gives nothing away: a 2 cm bug to a 400 m ship. */
export const GUESS_MIN = 0.02;
export const GUESS_MAX = 400;

export type SizeDimension = 'height' | 'length';

export interface TrueSize {
  metres: number;
  dimension: SizeDimension;
  /** `measure`: a number and unit; `comparison`: "as tall as a door", read with the table below. */
  source: 'measure' | 'comparison';
  /** The generator's own words, kept for the record. */
  text: string;
}

const UNITS: Array<[RegExp, number]> = [
  [/^(?:millimet(?:er|re)s?|mm)$/i, 0.001],
  [/^(?:centimet(?:er|re)s?|cm)$/i, 0.01],
  [/^(?:kilomet(?:er|re)s?|km)$/i, 1000],
  [/^(?:met(?:er|re)s?|m)$/i, 1],
  [/^(?:inch(?:es)?)$/i, 0.0254],
  [/^(?:feet|foot|ft)$/i, 0.3048],
  [/^(?:yards?|yd)$/i, 0.9144],
];
const NUM = String.raw`\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?`;
const UNIT = String.raw`millimet(?:er|re)s?|mm|centimet(?:er|re)s?|cm|kilomet(?:er|re)s?|km|met(?:er|re)s?|m|inch(?:es)?|feet|foot|ft|yards?|yd`;
const MEASURE = new RegExp(String.raw`(${NUM})(?:\s*(?:-|–|—|to)\s*(${NUM}))?\s*(${UNIT})\b`, 'i');

const num = (s: string) => Number(s.replace(/,/g, ''));

/** Things a child knows the size of, for the comparisons the K-2 generator writes instead of numbers. */
const REFERENTS: Array<[string, number]> = [
  ['football field', 100], ['soccer field', 100], ['tennis court', 24], ['swimming pool', 25], ['school bus', 12],
  ['blue whale', 25], ['basketball hoop', 3], ['kitchen counter', 0.9], ['paper clip', 0.03], ['paperclip', 0.03],
  ['grown-up', 1.7], ['grownup', 1.7], ['adult', 1.7], ['person', 1.7], ['man', 1.75], ['woman', 1.65], ['teacher', 1.7],
  ['child', CHILD_METRES], ['kid', CHILD_METRES], ['you', CHILD_METRES], ['door', 2], ['bus', 12], ['car', 4.5],
  ['house', 8], ['giraffe', 5], ['elephant', 3], ['horse', 1.6], ['cat', 0.45], ['dog', 0.6], ['pencil', 0.18],
  ['banana', 0.2], ['ruler', 0.3], ['table', 0.75], ['counter', 0.9], ['fridge', 1.8], ['refrigerator', 1.8],
  ['bed', 2], ['couch', 2], ['sofa', 2],
];
const COUNTS: Record<string, number> = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  'a couple of': 2, 'a few': 3, half: 0.5, 'half a': 0.5,
};
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function dimensionOf(text: string, fallback: SizeDimension): SizeDimension {
  if (/\b(tall|high|height)\b/i.test(text)) return 'height';
  if (/\b(long|length|wingspan|wide|across)\b/i.test(text)) return 'length';
  return fallback;
}

/** "as tall as two school buses" → 24 m; null when the text names nothing in the table. */
function comparisonMetres(text: string): number | null {
  const m = /\bas\s+(?:tall|long|big|high|large|wide)\s+as\s+(?:about\s+|nearly\s+|almost\s+|roughly\s+)?(.+)$/i.exec(text);
  if (!m) return null;
  const rest = m[1].toLowerCase();
  const before = text.slice(0, m.index).toLowerCase();
  const tm = /\b(?:(twice)|(half)|(\d+|two|three|four|five|ten)\s+times)\s*$/.exec(before);
  const times = !tm ? 1 : tm[1] ? 2 : tm[2] ? 0.5 : (Number(tm[3]) || COUNTS[tm[3]] || 1);
  for (const [word, metres] of REFERENTS) {
    const q = new RegExp(String.raw`^(?:(\d+(?:\.\d+)?|a couple of|a few|half a|an?|one|two|three|four|five|six|seven|eight|nine|ten|half)\s+)?(?:big\s+|small\s+|little\s+|tall\s+|long\s+|grown\s+)?${escapeRe(word)}(?:e?s)?\b`).exec(rest);
    if (!q) continue;
    const count = q[1] ? (Number(q[1]) || COUNTS[q[1]] || 1) : 1;
    return metres * count * times;
  }
  return null;
}

/**
 * The size a profile's own text gives, or null when it gives none that code can read. A range ("4-5 meters") is
 * keyed by its middle; the first measure wins ("70 m (230 ft)"); a comparison is read only when no measure is there.
 */
export function parseSize(text: string | null | undefined, fallback: SizeDimension): TrueSize | null {
  const t = (text ?? '').trim();
  if (!t) return null;
  const dimension = dimensionOf(t, fallback);
  const m = MEASURE.exec(t);
  if (m) {
    const unit = UNITS.find(([re]) => re.test(m[3]))?.[1];
    const a = num(m[1]), b = m[2] ? num(m[2]) : a;
    const metres = unit ? ((a + b) / 2) * unit : NaN;
    // "9.5 m long and 3 m tall": the words right after the measure say which size it is.
    const after = t.slice(m.index + m[0].length, m.index + m[0].length + 24).split(/[,;(]| and /)[0];
    if (Number.isFinite(metres) && metres > 0) return { metres, dimension: dimensionOf(after, dimension), source: 'measure', text: t };
  }
  const c = comparisonMetres(t);
  return c ? { metres: c, dimension, source: 'comparison', text: t } : null;
}

/** The first usable size among a profile's fields, in the order given. Sizes outside the handle's range are not used. */
export function firstSize(fields: Array<[string | null | undefined, SizeDimension]>): TrueSize | null {
  for (const [text, dim] of fields) {
    const s = parseSize(text, dim);
    if (s && s.metres >= GUESS_MIN && s.metres <= GUESS_MAX) return s;
  }
  return null;
}

export interface SizeJudgement {
  /** guess / true: 2 means the child made it twice as big. */
  ratio: number;
  withinTolerance: boolean;
  /** 100 for exact, falling to 0 at a factor of 4 either way. */
  score: number;
}

export function judgeSize(guessMetres: number, trueMetres: number): SizeJudgement {
  const ratio = guessMetres / trueMetres;
  const off = Math.abs(Math.log(ratio));
  return {
    ratio,
    withinTolerance: off <= Math.log(SIZE_TOLERANCE) + 1e-9,
    score: Math.round(100 * Math.max(0, 1 - off / Math.log(4))),
  };
}

/** Where on the handle's track (0..1, log scale) a size sits, and back. */
export const trackOf = (metres: number) =>
  Math.min(1, Math.max(0, Math.log(metres / GUESS_MIN) / Math.log(GUESS_MAX / GUESS_MIN)));
export const sizeAt = (fraction: number) =>
  GUESS_MIN * Math.pow(GUESS_MAX / GUESS_MIN, Math.min(1, Math.max(0, fraction)));

/** A size in words a reader knows: "45 cm", "3.2 m", "70 m". */
export function formatMetres(m: number): string {
  if (m < 1) return `${Math.round(m * 100)} cm`;
  if (m < 10) return `${Math.round(m * 10) / 10} m`;
  return `${Math.round(m)} m`;
}

// ---------------------------------------------------------------------------------------------------------------------
// Library drawings by name. Read from Lumina's own drawings, so finding one never asks the backend and never makes one.

interface Row { words: string[]; group?: boolean }
const rows = list as unknown as Record<string, Row>;
const byWord = new Map<string, string>();
for (const [id, r] of Object.entries(rows)) {
  if (r.group) continue;
  for (const w of [id.replace(/-/g, ' '), ...r.words]) if (!byWord.has(w.toLowerCase())) byWord.set(w.toLowerCase(), id);
}

/**
 * The library drawing of a named thing ("African Elephant" → elephant, "Hydraulic Excavator" → excavator), trying the
 * whole name, then shorter tails of it; `also` are further names to try (a machine's category).
 */
export function drawingFor(name: string, also: string[] = []): DrawnThing | null {
  for (const n of [name, ...also]) {
    const words = n.toLowerCase().replace(/[^a-z0-9 -]/g, ' ').split(/\s+/).filter(Boolean);
    // Only tails of the name, so "Great White Shark" never finds a drawing for "white"; the last word is the thing.
    const tries: string[] = [];
    for (let i = 0; i < words.length; i++) tries.push(words.slice(i).join(' '));
    const last = words[words.length - 1];
    if (last) tries.push(last.replace(/s$/, ''), last.replace(/es$/, ''));
    for (const t of tries) {
      const id = byWord.get(t);
      const d = id ? drawnThing(`:${id}`) : null;
      if (d) return d;
    }
  }
  return null;
}

/** The child figure the thing stands beside. */
export const childDrawing = (): DrawnThing | null => drawnThing(':child-standing');
