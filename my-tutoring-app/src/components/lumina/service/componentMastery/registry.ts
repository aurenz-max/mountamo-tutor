/**
 * The component kinds (see `contract.ts`). This file is the only place a kind can be added, and
 * `registry.guard.test.ts` holds what a kind must have:
 *   1. a finite list of ids that comes from a code-owned library (`components`), never from a model or a lesson;
 *   2. evidence that code produces (`expand` maps what a primitive observed onto ids from that list);
 *   3. a screen that shows it (`display`, a component under `lumina/components/`).
 * A kind also has to recur across several subskills or primitives. A problem shape, a question type or anything
 * a subskill or eval mode already names is not a kind. A kind is an inventory of memorised
 * atoms (a letter-sound pair, a single fact) that many subskills share; conceptual understanding stays at the subskill.
 *
 * Server-only: the libraries are (the word library is 500 KB).
 */
import 'server-only';
import { NEW_LETTERS } from '../literacy/letterGroups';
import { WORDS, lexWord, soundLabel } from '../wordSpace/lexicon';
import { DIGRAPHS, DOUBLES, R_CONTROLLED, SPLIT_DIGRAPHS, VOWEL_TEAMS, gpcsForLetters } from '../wordSpace/scope';
import { mergeEvidence, type ComponentEvidence, type ComponentInfo, type ComponentTally } from './contract';

export interface ComponentKind {
  kind: string;
  title: string;
  /** The unit a primitive reports this kind in. */
  unit: string;
  /** Where the ids come from. */
  library: string;
  /** The component that shows it, under `lumina/components/`. */
  display: string;
  /** What the grid's total counts ("reads counted, from words read aloud"). */
  counted: string;
  /** What a correct observation is, after "3 of 4" ("read correctly"). */
  outcome: string;
  /** Every component of the kind, in display order. */
  components: () => ComponentInfo[];
  /** What a primitive observed, as evidence rows on ids from `components()`. A unit the library lacks gives none. */
  expand: (units: ComponentTally['units']) => ComponentEvidence[];
}

/**
 * Pairs a family sees as one: the word library splits short o by accent (o/AA in hot, o/AO in dog), and both are
 * the short o a letter-sound lesson teaches. The second id is shown inside the first one's cell (`also`); the stored
 * evidence keeps the library's own ids.
 */
const SHOWN_WITH: Readonly<Record<string, string>> = { 'o/AO': 'o/AA' };

const KNOWN_ORDER = { K: 0, G1: 1, G2: 2 } as const;
/**
 * A word a family can read the pair in ("ai" as in rain). Lowest rank wins: one syllable, known earliest, the pair
 * at the start of the word, a word with a picture, then the shortest. A vowel before r is coloured by the r
 * (ear, here), so those words rank last.
 */
function keyWord(id: string): string | undefined {
  let best: { w: string; rank: number } | undefined;
  for (const x of WORDS) {
    const at = x.gpcs?.indexOf(id) ?? -1;
    if (at < 0 || x.w.length < 2) continue;
    const beforeR = x.gpcs![at + 1]?.startsWith('r') || (id.includes('_e') && /re$/.test(x.w));
    const rank = (beforeR ? 100000 : 0) + (x.syllables - 1) * 5000 + KNOWN_ORDER[x.knownBy] * 1000
      + (at === 0 ? 0 : 400) + (x.emoji ? 0 : 200) + x.w.length;
    if (!best || rank < best.rank) best = { w: x.w, rank };
  }
  return best?.w;
}

const pairInfo = (id: string, group: string): ComponentInfo => {
  const [letters, phones] = id.split('/');
  const also = Object.keys(SHOWN_WITH).filter(other => SHOWN_WITH[other] === id);
  return { id, label: letters.replace('_', '-'), detail: keyWord(id) ?? phones.split(' ').map(soundLabel).join(''), group,
    ...(also.length ? { also } : {}) };
};

let letterSounds: ComponentInfo[] | null = null;
/** Every letter-sound pair the word library uses: the taught sequence first, then the rest by how many words use it. */
function letterSoundComponents(): ComponentInfo[] {
  if (letterSounds) return letterSounds;
  const uses = new Map<string, number>();
  for (const x of WORDS) for (const g of x.gpcs ?? []) uses.set(g, (uses.get(g) ?? 0) + 1);
  const taught: Array<[string, readonly string[]]> = [
    ...[1, 2, 3, 4].map((g): [string, string[]] => [`Letter group ${g}`, Array.from(gpcsForLetters(NEW_LETTERS[g]))]),
    ['Double letters and ck', DOUBLES], ['Digraphs', DIGRAPHS], ['Silent e', SPLIT_DIGRAPHS],
    ['Vowel teams', VOWEL_TEAMS], ['R-controlled vowels', R_CONTROLLED],
  ];
  const out: ComponentInfo[] = [], seen = new Set<string>();
  for (const [group, ids] of taught) for (const id of ids) {
    // ck is taught with group 2 in `gpcsForLetters`; it is shown once, with the doubles.
    if (seen.has(id) || !uses.has(id) || (id === 'ck/K' && group !== 'Double letters and ck')) continue;
    seen.add(id);
    if (!SHOWN_WITH[id]) out.push(pairInfo(id, group));
  }
  const rest = Array.from(uses.entries()).filter(([id]) => !seen.has(id) && !SHOWN_WITH[id]).sort((a, b) => b[1] - a[1]);
  for (const [id] of rest) out.push(pairInfo(id, 'Other spellings'));
  letterSounds = out;
  return out;
}

/**
 * The pairs a unit names. A word gives every pair the library spells it with. `letter:<letters>` (a letter card whose
 * sound was said) gives the first pair on the grid spelled with those letters: the taught sound, since the taught
 * sequence comes first (o is short o, th is the th in thin). Letters with no pair on the grid give none.
 */
export function unitPairs(unit: string): string[] {
  const swap = unit.indexOf('>');
  if (swap > 0) return misreadPairs(unit.slice(0, swap), unit.slice(swap + 1));
  if (!unit.startsWith('letter:')) return lexWord(unit)?.gpcs ?? [];
  const letters = unit.slice('letter:'.length);
  const pair = letterSoundComponents().find(c => c.id.split('/')[0] === letters);
  return pair ? [pair.id] : [];
}

/**
 * A printed word read as another word (`sits>sat`): the printed word's pairs the said word does not contain, so
 * "sits" read as "sat" counts against i and the final s, not s or t. The pairs both share get nothing: the transcript
 * locates the miss, it does not prove the rest was decoded. When the said word is not in the library, or the two share
 * every pair (letters read out of order), the whole printed word counts, as before.
 */
function misreadPairs(printed: string, said: string): string[] {
  const own = lexWord(printed)?.gpcs ?? [];
  const other = lexWord(said)?.gpcs;
  if (!other) return own;
  const left = [...other];
  const differ = own.filter(id => { const at = left.indexOf(id); if (at < 0) return true; left.splice(at, 1); return false; });
  return differ.length ? differ : own;
}

const LETTER_SOUND: ComponentKind = {
  kind: 'letter_sound',
  title: 'Letter sounds',
  unit: 'a printed word read aloud, `printed>said` for a word read as another, or `letter:<letters>` for a printed letter whose sound was said',
  library: 'service/wordSpace/lexicon.json',
  display: 'ComponentMasteryGrid',
  counted: 'reads counted, from words read aloud',
  outcome: 'read correctly',
  components: letterSoundComponents,
  expand: units => mergeEvidence(units.flatMap(u => unitPairs(u.unit)
    .map(id => ({ kind: 'letter_sound', id, attempts: u.attempts, correct: u.correct })))),
};

/**
 * A word the child built from letters, as its pairs and whether each was spelled. A plain word is a correct build.
 * `word>built` is a wrong one (`cat>kat`): when the build has the word's length and every pair is a run of letters
 * (no split digraph), each pair is checked in its own boxes, so `cat>kat` is c wrong, a and t right. Otherwise the
 * whole word counts as missed. A word the library lacks gives none.
 */
export function spelledPairs(unit: string): Array<{ id: string; right: boolean }> {
  const cut = unit.indexOf('>');
  const word = cut > 0 ? unit.slice(0, cut) : unit, built = cut > 0 ? unit.slice(cut + 1) : word;
  const pairs = lexWord(word)?.gpcs ?? [];
  const letters = pairs.map(id => id.split('/')[0]);
  const boxed = built.length === word.length && letters.join('') === word;
  let at = 0;
  return pairs.map((id, i) => {
    const span = built.slice(at, at + letters[i].length);
    at += letters[i].length;
    return { id, right: built === word || (boxed && span === letters[i]) };
  });
}

/**
 * Spelling: the same letter-sound pairs as `letter_sound`, counted in the other direction (the child hears the word
 * and picks the letters). Kept as its own kind (user ruling 2026-11-11): a child can read c in "cat" and still spell
 * it with k, so a spelling miss must not mark the pair as misread, and the reading draw must not chase it.
 */
const SPELLING: ComponentKind = {
  kind: 'spelling',
  title: 'Spelling',
  unit: 'a word built from letters on the first try, or `word>built` for a wrong build',
  library: 'service/wordSpace/lexicon.json',
  display: 'ComponentMasteryGrid',
  counted: 'spellings counted, first builds only',
  outcome: 'spelled correctly',
  components: letterSoundComponents,
  expand: units => mergeEvidence(units.flatMap(u => spelledPairs(u.unit).map(p => ({ kind: 'spelling', id: p.id,
    attempts: u.attempts, correct: u.unit.includes('>') ? (p.right ? u.attempts : 0) : u.correct })))),
};

/** A unit `p` or `p>t` (t was picked for p) as one row. */
const pickRow = (kind: string, u: ComponentTally['units'][number], idOf: (letter: string) => string | undefined): ComponentEvidence[] => {
  const [asked, picked] = u.unit.split('>'), id = idOf(asked);
  return id ? [{ kind, id, attempts: u.attempts, correct: u.correct, ...(picked && u.attempts > u.correct ? { mixed: { [picked]: u.attempts - u.correct } } : {}) }] : [];
};

const singleLetters = (): ComponentInfo[] => letterSoundComponents().filter(c => /^[a-z]$/.test(c.label) && c.group.startsWith('Letter group'));

/**
 * A letter and its sound matched by picking, one of two or three, in a preschool letter game. Kept apart from
 * `letter_sound`: a pick can be right by luck, and a lesson draws its weak sounds from what the child said out loud.
 */
const LETTER_SOUND_PICK: ComponentKind = {
  kind: 'letter_sound_pick',
  title: 'Letter sounds picked in games',
  unit: 'a letter whose sound was picked, or found from its sound, on the first try; `p>t` when t was picked for p',
  library: 'service/wordSpace/lexicon.json',
  display: 'ComponentMasteryGrid',
  counted: 'first picks counted, with no help',
  outcome: 'picked right first',
  components: singleLetters,
  expand: units => mergeEvidence(units.flatMap(u => pickRow('letter_sound_pick', u, l => singleLetters().find(c => c.label === l)?.id))),
};

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz'.split('');
const letterNames: ComponentInfo[] = [
  ...ALPHABET.map(l => ({ id: l.toUpperCase(), label: l.toUpperCase(), group: 'Capital letters' })),
  ...ALPHABET.map(l => ({ id: l, label: l, group: 'Small letters' })),
];
/** Letters by name, said or picked. A capital and its small letter are two shapes to know. */
const LETTER_NAME: ComponentKind = {
  kind: 'letter_name',
  title: 'Letter names',
  unit: 'a letter as printed (`S`, `s`) named or found by name on the first try; `b>d` when d was picked for b',
  library: 'service/componentMastery/registry.ts',
  display: 'ComponentMasteryGrid',
  counted: 'first answers counted, with no help',
  outcome: 'right first',
  components: () => letterNames,
  expand: units => mergeEvidence(units.flatMap(u => pickRow('letter_name', u, l => letterNames.find(c => c.id === l)?.id))),
};

export const COMPONENT_KINDS: readonly ComponentKind[] = [LETTER_SOUND, LETTER_SOUND_PICK, LETTER_NAME, SPELLING];

export const componentKind = (kind: string): ComponentKind | undefined => COMPONENT_KINDS.find(k => k.kind === kind);

/** Evidence for every tally whose kind is registered; an unknown kind gives none. */
export function expandTallies(tallies: readonly ComponentTally[]): ComponentEvidence[] {
  return mergeEvidence(tallies.flatMap(t => componentKind(t.kind)?.expand(t.units) ?? []));
}
