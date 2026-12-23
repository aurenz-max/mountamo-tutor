/**
 * countingBoardDomain — what counting-board TEACHES, with no teaching engine
 * attached: the item kinds, the number words, the asks, the spoken key, the
 * build rules that turn generator challenges into items, the visible scene,
 * and the harness answer material. The boss (`countingBoard.boss.ts`) and the
 * component read it; the generator imports its build gates from it.
 *
 * Other math families import their number words from here too. The scripted
 * cue protocol (`countingBoardScript.ts`) was deleted 10-27 (boss queue 4).
 */

import type { ResponseClassId, TeachingItem } from '../../../hooks/teachingItemContract';
import type { WorkspaceScene } from '../../../components/live-activity/runtime/useTeachingWorkspace';
import type { SpokenKey } from '../../../components/live-activity/spokenKey';
import { numberMisses, offByMisses, type KnownMiss, type OffByMiss } from '../../../components/live-activity/runtime/spokenMissContract';


export type CountingItemKind =
  | 'count_all'
  | 'subitize'
  | 'subitize_perceptual'
  | 'count_on'
  | 'group_count'
  | 'compare'
  // ── The K counting-out family (K.CC.B.4b/4c, K.CC.B.5) ──────────────────
  // Four things a five-year-old does with a set that counting it does not
  // cover: make one of a named size, hold the number while the set moves,
  // and say the new number after taking some away or putting more on.
  | 'give_me_n'
  | 'recount_moved'
  | 'take_away'
  | 'add_more'
  // ── Open build (the build layer, /add-eval-modes references/build-mode.md) ──
  // give_me_n's judgment on an empty scene: the child MAKES a set of the named
  // size by putting objects in, instead of picking them out of a pile we drew.
  | 'build_n'
  // ── Count and name it with a numeral (COUNT001-01-A) ──────────────────────
  // Count a set of 0-10, then tap the written numeral that tells how many. An
  // empty board is a real item: its numeral is 0.
  | 'name_numeral';

/** The largest set a name_numeral board shows: the numerals it offers run 0-10. */
export const NUMERAL_MAX = 10;

/** The kinds answered by making a set of the asked-for size and handing it over. */
export const makesASet = (kind: CountingItemKind | undefined): boolean => kind === 'give_me_n' || kind === 'build_n';

/** Where a build_n set goes in its scene, by the board's plural noun; a themed noun gets the plain board. */
export const BUILD_PLACES: Record<string, { place: string; scene: string }> = {
  apples: { place: 'on the tree', scene: 'A big apple tree with an empty canopy, on grass.' },
  fish: { place: 'in the pond', scene: 'A blue pond with reeds at the edges.' },
  stars: { place: 'in the night sky', scene: 'A dark night sky over hills, with a moon.' },
  bears: { place: 'on the picnic blanket', scene: 'A checked picnic blanket on grass.' },
  butterflies: { place: 'in the garden', scene: 'A garden with flowers along the bottom.' },
  blocks: { place: 'on the play mat', scene: 'A colorful play mat on the floor.' },
};
export const buildPlaceFor = (objectWord: string) => BUILD_PLACES[objectWord] ?? { place: 'on the board', scene: 'An empty play board.' };

export interface CountingItem extends TeachingItem {
  kind: CountingItemKind;
  /** Plural object word as shown on the board ("bears"). */
  objectWord: string;
  /** The singular of `objectWord` when the board's noun is themed and so
   *  cannot be in the SINGULAR map ("dump trucks" → "dump truck"). Supplied by
   *  the generator alongside the custom emoji; absent for enum objects, whose
   *  singulars the map already owns. */
  objectSingular?: string;
  /** Objects on the board. */
  count: number;
  /** The spoken answer (== count except compare: the larger group). */
  target: number;
  startFrom?: number;
  groupSize?: number;
  /** compare: the two group sizes in board order (first = left). */
  compareGroups?: number[];
  /** take_away / add_more: how many the child removes or puts on. SPOKEN by the
   *  ask, so it is public — and never equal to the answer (the generator
   *  refuses that draw, because "take away three, three left" recites it). */
  changeBy?: number;
  /** recount_moved: whether the objects are drawn bigger or smaller after the move (COUNT001-02-C: the count
   *  does not change when objects are bigger or smaller). Absent = the same size. */
  sizeChange?: 'bigger' | 'smaller';
}

// ── Number words — code-owned, never asked of the model ─────────────────────

const ONES = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen',
  'eighteen', 'nineteen', 'twenty',
];

/** 1..30 (the primitive's ceiling). ZERO is deliberately reachable only by a
 *  broken item — zero-count boards are floored away in the generator, because
 *  "zero"/"none" is an unbenched spoken answer (di-shapes rung 2 residual). */
export const numberWordFor = (n: number): string => {
  if (n >= 0 && n <= 20) return ONES[n];
  if (n > 20 && n <= 29) return `twenty-${ONES[n - 20]}`;
  if (n === 30) return 'thirty';
  return String(n);
};

/** Standing gate 1, per item: ≤20 is benched; 21+ is the build-ahead
 *  multi-word-numeral class (#63 acceptance owed). */
export const responseClassFor = (item: { kind: CountingItemKind; target: number }): ResponseClassId => {
  // give_me_n is answered by HANDING OVER a set, not by saying a number — the
  // child already heard the number in the ask. Same gesture class as the
  // pre-numeric hand match (the spell_word ruling: porting it to speech would
  // delete the mode's identity, which is producing a quantity).
  if (item.kind === 'subitize_perceptual' || item.kind === 'name_numeral' || makesASet(item.kind)) return 'manipulation';
  return item.target <= 20 ? 'number_word_to_20' : 'number_word_to_120';
};

/** The counted walk the correction models at ten or below ("One, two, three"). */
export const countWalk = (n: number): string => {
  const words = Array.from({ length: n }, (_, i) => numberWordFor(i + 1)).join(', ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/** Shared with the cue module, which capitalizes a modeled count walk. */
export const cap = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

/**
 * The object word in the SINGULAR, for the one line that counts one at a time
 * ("Touch each bear one time as you count").
 *
 * The board's vocabulary is plural everywhere else, and this line read "Touch
 * each butterflies one time" to a five-year-old until the first `--di` plan
 * printed it (19h-i-b, port 1). The map covers the generators' enum nouns;
 * anything outside it falls back to the plural, which is the wording that
 * shipped.
 */
/**
 * ⚠️ AN EXACT MAP, NOT A STEMMER, AND THAT IS THE POINT. English cannot
 * singularise these by rule: `bunnies` → bunny and `cookies` → cookie are the
 * same three letters with different answers, and `fish` must not move at all.
 * Both consumers' ENUM nouns are closed and short
 * (`generate-counting-board`'s object list and `generate-addition-subtraction-scene`'s
 * `VALID_OBJECT_TYPES`), so an exhaustive map is achievable there and a rule is
 * not. The di-script suites assert this covers both enums, so adding an object
 * type to either generator fails a gate rather than reaching a child as "one
 * bunnies".
 *
 * A THEMED board's noun is open ("dump trucks", "excavators"), so it cannot be
 * in this map by construction. That is why the counting-board generator emits
 * `objects.wordSingular` next to the custom word and validates both: the
 * singular arrives WITH the plural rather than being derived from it. The
 * `singular` override below is that value; a themed board missing one is
 * rejected back to the enum in the generator, never stemmed here.
 */
const SINGULAR: Record<string, string> = {
  // counting-board's board objects
  bears: 'bear',
  blocks: 'block',
  objects: 'object',
  // shared by both generators
  apples: 'apple',
  stars: 'star',
  fish: 'fish',
  butterflies: 'butterfly',
  // addition-subtraction-scene's story objects
  ducks: 'duck',
  frogs: 'frog',
  birds: 'bird',
  dogs: 'dog',
  cats: 'cat',
  flowers: 'flower',
  cookies: 'cookie',
  cupcakes: 'cupcake',
  rockets: 'rocket',
  bunnies: 'bunny',
};

export const objectSingularFor = (objectWord: string, singular?: string): string =>
  (singular && singular.trim()) || SINGULAR[objectWord] || objectWord;

/** "five bears" / "one bear" — the noun as the VERDICT lines say it. A board
 *  of one is reachable on every counted mode, and "Yes, one bears." is the
 *  same defect as the how-to-play's, one turn later. */
export const countedNoun = (n: number, objectWord: string, singular?: string): string =>
  `${numberWordFor(n)} ${n === 1 ? objectSingularFor(objectWord, singular) : objectWord}`;

// ── How-to-play — spoken on the opener AND whenever the ACTION changes ──────
// (cvc-speller rule: a blended session interleaves counting, quick-look and
// hand-matching, so "what to do" is not a static protocol a reader can look
// up. Number-free by construction — the hands line must survive a pre-numeric
// item.)

export const howToPlayFor = (item: CountingItem): string => {
  switch (item.kind) {
    case 'subitize':
      return 'Look fast — then say how many you saw! ';
    case 'subitize_perceptual':
      return `Look at the ${item.objectWord} — then tap the hand that shows that many fingers. `;
    case 'count_all':
    case 'group_count':
      return `Touch each ${objectSingularFor(item.objectWord, item.objectSingular)} one time as you count. Then say how many! `;
    case 'count_on':
      return 'Some are already counted for you. Keep counting from there, then say how many altogether. ';
    case 'compare':
      return 'Look at both groups and find the one with more. ';
    case 'give_me_n':
      return `Touch the ${item.objectWord} you want to give me. Touch one again to put it back. `;
    case 'build_n':
      return `Tap the picture to put ${item.objectWord} in. Tap one again to take it out. `;
    case 'recount_moved':
      return `Touch each ${objectSingularFor(item.objectWord, item.objectSingular)} as you count. Then they will move — but do not count again. `;
    case 'take_away':
      return `Touch the ${item.objectWord} to take away. Then say how many are left. `;
    case 'add_more':
      return `Touch the faded ${item.objectWord} to put them on the board. Then say how many altogether. `;
    case 'name_numeral':
      return `Touch each ${objectSingularFor(item.objectWord, item.objectSingular)} as you count. Then tap the number that tells how many. `;
    default:
      return `Touch each ${objectSingularFor(item.objectWord, item.objectSingular)} one time as you count. Then say how many! `;
  }
};

// ── The asks — three beats, short, one defensible answer ────────────────────

/** Exported for the live runtime adapter's `task`: the mounted tutor state
 *  reports the question the child was ASKED, never the bracketed cue the model
 *  was sent. */
export const askFor = (item: CountingItem): string => {
  switch (item.kind) {
    case 'subitize':
      return `Eyes ready! Your turn. How many ${item.objectWord}?`;
    case 'subitize_perceptual':
      return `Look at the ${item.objectWord}. Your turn. Tap the hand that matches.`;
    case 'count_on':
      return `This group already has ${numberWordFor(item.startFrom ?? 0)}. Count on. Your turn. How many ${item.objectWord} altogether?`;
    case 'compare':
      return `Look at both groups. Your turn. How many in the group with more?`;
    case 'group_count':
      return `Count the groups of ${item.objectWord}. Your turn. How many altogether?`;
    case 'give_me_n':
      // The number is the ASK here, not the answer — the child hands back a set.
      return `Here are lots of ${item.objectWord}. Your turn. Give me ${countedNoun(item.target, item.objectWord, item.objectSingular)}.`;
    case 'build_n':
      // The number is the ASK, as on give_me_n: the child makes the set.
      return `Your turn. Put ${countedNoun(item.target, item.objectWord, item.objectSingular)} ${buildPlaceFor(item.objectWord).place}.`;
    case 'recount_moved':
      // Spoken BEFORE the move, and deliberately short: every item in a
      // conservation session asks the same thing, and the repeated-ask gate
      // caps what a child listens through to reach an identical question.
      return `Count the ${item.objectWord}. They will move. Your turn. How many then?`;
    case 'take_away':
      return `Take away ${countedNoun(item.changeBy ?? 1, item.objectWord, item.objectSingular)}. Your turn. How many ${item.objectWord} are left?`;
    case 'add_more':
      return `Put ${countedNoun(item.changeBy ?? 1, item.objectWord, item.objectSingular)} more on the board. Your turn. How many ${item.objectWord} altogether?`;
    case 'name_numeral':
      // The same ask on an empty board: seeing none and tapping 0 is the item.
      return `Count the ${item.objectWord}. Your turn. Tap the number that tells how many.`;
    default:
      return `Count the ${item.objectWord}. Your turn. How many ${item.objectWord}?`;
  }
};


// ── Items — ONE builder for the component and the DI harness ────────────────

/** The generator fields an item is built from. Structural subset of
 *  `CountingBoardChallenge` so the script module owes the component no import. */
export interface CountingChallengeLike {
  id: string;
  type: CountingItemKind;
  targetAnswer: number;
  count: number;
  startFrom?: number | null;
  groupSize?: number | null;
  compareGroups?: number[] | null;
  changeBy?: number | null;
  sizeChange?: 'bigger' | 'smaller' | null;
}

/** Task identity for the how-to-play re-speak policy. Counting, quick-look,
 *  counting-on, comparing and hand-matching are five different things to DO,
 *  so a session that interleaves them re-speaks the protocol on each change. */
export const ACTION_FOR_KIND: Record<CountingItemKind, string> = {
  count_all: 'count',
  group_count: 'count',
  compare: 'compare',
  count_on: 'count-on',
  subitize: 'look',
  subitize_perceptual: 'hands',
  give_me_n: 'give',
  recount_moved: 'watch-and-hold',
  take_away: 'take-away',
  add_more: 'add-more',
  build_n: 'build',
  name_numeral: 'numeral',
};

/** The catalog eval mode a board type is tracked under. Two types carry a different name from their
 *  mode; every other type is its own mode (CNB-3). */
export const evalModeForKind = (kind: CountingItemKind): string =>
  kind === 'count_all' ? 'count' : kind === 'group_count' ? 'group' : kind;

/** The plural object word as SPOKEN. `custom` has no sayable name, so it
 *  becomes "objects" — the one place the board's emoji vocabulary meets the
 *  tutor's mouth, and both sides of the wire must agree on it. */
export const objectWordFor = (objectType: string): string =>
  objectType === 'custom' ? 'objects' : objectType;

/**
 * One challenge → one judged item, or null when the item cannot be ASKED.
 *
 * The family's build gates exist because an unaskable item is worse than a
 * missing one: it is spoken to a five-year-old anyway. Two ways a counting
 * challenge arrives unaskable, both reachable from the live generator:
 *
 *  - `target < 1` — the ask would end on "zero", and "zero"/"none" as a SPOKEN
 *    answer is unbenched (di-shapes rung 2 residual; this module's own
 *    `numberWordFor` docblock says so). The generator floors counts, but the
 *    floor runs on `count`, and `compare` sets `targetAnswer` separately.
 *  - `count_on` without a usable `startFrom` — the ask reads the value aloud
 *    ("This group already has {startFrom}"), so a missing one says "already has
 *    zero" and one at or above the total asks the child to count on from the
 *    answer. Nothing validates `startFrom` on the generator side (it is prompt-
 *    instructed only), and the component's `?? 0` fallback made the broken
 *    value speakable rather than droppable.
 *
 * A dropped item is never backfilled — a high drop rate is a generator finding,
 * which is exactly what `droppedChallenges` reports on a `--di` drive.
 */
export const itemFromChallenge = (
  ch: CountingChallengeLike,
  opts: { objectWord: string; objectSingular?: string },
): CountingItem | null => {
  const target = ch.targetAnswer;
  // name_numeral: a set of 0-10 shown in full, so its numeral is its count; zero (an empty board) is a real item,
  // answered by a tap, not a spoken "zero".
  if (ch.type === 'name_numeral') {
    if (!Number.isInteger(target) || target < 0 || target > NUMERAL_MAX || ch.count !== target) return null;
  } else if (!Number.isFinite(target) || target < 1) return null;

  const startFrom = ch.startFrom ?? undefined;
  if (ch.type === 'count_on' && (startFrom === undefined || startFrom < 1 || startFrom >= target)) {
    return null;
  }

  // The K counting-out family adds three more ways an item arrives unaskable,
  // all of them reachable from a live draw:
  const changeBy = ch.changeBy ?? undefined;
  //  - give_me_n with a pile no bigger than the request: "give me five" out of
  //    five is handing over the whole board, which is not producing a set.
  if (ch.type === 'give_me_n' && (!Number.isFinite(ch.count) || ch.count <= target)) return null;
  //  - build_n starts on an empty scene, so `count` is the target itself; past
  //    twenty there is no room in the scene to make the set.
  if (ch.type === 'build_n' && target > 20) return null;
  //  - take_away / add_more with no change to make, or one that is spoken as
  //    the answer ("take away three" leaving three RECITES it).
  if (ch.type === 'take_away' || ch.type === 'add_more') {
    if (changeBy === undefined || changeBy < 1) return null;
    if (changeBy === target) return null;
    if (ch.type === 'take_away' && ch.count - changeBy !== target) return null;
    if (ch.type === 'add_more' && ch.count + changeBy !== target) return null;
  }
  //  - compare whose drawn groups disagree with the key: the board renders
  //    `compareGroups`, so two groups that do not add up to the board, tie, or
  //    whose bigger one is not the answer would judge a right child wrong.
  const compareGroups = ch.type === 'compare' ? ch.compareGroups ?? undefined : undefined;
  if (compareGroups && (compareGroups.length !== 2 || compareGroups.some((n) => !Number.isInteger(n) || n < 1)
    || compareGroups[0] + compareGroups[1] !== ch.count || compareGroups[0] === compareGroups[1]
    || Math.max(...compareGroups) !== target)) return null;

  return {
    id: ch.id,
    kind: ch.type,
    answerKind: ch.type === 'subitize_perceptual' || ch.type === 'name_numeral' || makesASet(ch.type) ? 'gesture' : 'voice',
    responseClass: responseClassFor({ kind: ch.type, target }),
    action: ACTION_FOR_KIND[ch.type],
    objectWord: opts.objectWord,
    objectSingular: opts.objectSingular,
    count: ch.type === 'build_n' ? target : ch.count,
    target,
    startFrom,
    groupSize: ch.groupSize ?? undefined,
    compareGroups,
    changeBy,
    ...(ch.type === 'recount_moved' && (ch.sizeChange === 'bigger' || ch.sizeChange === 'smaller') ? { sizeChange: ch.sizeChange } : {}),
  };
};

/**
 * The numeral cards a name_numeral item offers: the answer and its neighbours, four cards from 0-10, in an order
 * seeded by the item id. The neighbours (one more and one less, where they exist) are the cards a miscount lands
 * on, so the answer is never the odd one out and never in a fixed place.
 */
export function numeralOptions(item: Pick<CountingItem, 'id' | 'target'>): number[] {
  const t = item.target;
  const near = [t - 1, t + 1, t - 2, t + 2, t - 3, t + 3].filter(n => n >= 0 && n <= NUMERAL_MAX);
  const cards = [t, ...near.slice(0, 3)];
  let h = 0;
  for (let i = 0; i < item.id.length; i++) h = (h * 31 + item.id.charCodeAt(i)) >>> 0;
  const rand = () => { h = (h * 1664525 + 1013904223) >>> 0; return h / 0x100000000; };
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

export const itemsFromChallenges = (
  challenges: CountingChallengeLike[],
  opts: { objectWord: string; objectSingular?: string },
): CountingItem[] =>
  challenges
    .map((ch) => itemFromChallenge(ch, opts))
    .filter((item): item is CountingItem => item !== null);

/**
 * The sizes of the groups a 'groups' board draws, in board order. A compare board names its two groups
 * (bigger one on either side); every other board is cut into equal groups of `groupSize` with the
 * remainder last. `cell` is the footprint every group is laid out in.
 */
export function boardGroups(count: number, groupSize?: number | null, compareGroups?: number[] | null): { sizes: number[]; cell: number } {
  if (compareGroups && compareGroups.length > 0 && compareGroups.every((n) => Number.isInteger(n) && n >= 1)
    && compareGroups.reduce((s, n) => s + n, 0) === count) {
    return { sizes: compareGroups, cell: Math.max(...compareGroups) };
  }
  const cell = groupSize || 5;
  return { sizes: Array.from({ length: Math.ceil(count / cell) }, (_, g) => Math.min(cell, count - g * cell)), cell };
}

/** Objects on the board for this item. add_more lays out the extras from the start (faint,
 *  waiting to be put on), so putting one on never re-flows the objects already counted. */
export const drawnCount = (item: CountingItem): number =>
  item.kind === 'build_n' ? 0 : item.kind === 'add_more' ? item.count + (item.changeBy ?? 0) : item.count;

/**
 * What a wrong handover or hand pick shows (`TeachingAttempt.miss`, handoff 20), from the number committed:
 * objects handed over (give_me_n) or fingers on the picked hand (subitize_perceptual).
 * - `one_short` / `one_over`: one fewer or one more than asked for (or than the board shows);
 * - `short_by_more` / `over_by_more`: two or more off;
 * - `gave_all`: the whole pile handed over (give_me_n), when that is more than one over.
 * The spoken kinds name none: their answer is judged by the tutor, not checked here.
 */
export type CountMiss = 'one_short' | 'one_over' | 'short_by_more' | 'over_by_more' | 'gave_all';

export function countMiss(item: CountingItem | null, committed: number): CountMiss | undefined {
  if (!item || (!makesASet(item.kind) && item.kind !== 'subitize_perceptual' && item.kind !== 'name_numeral')) return undefined;
  const off = committed - item.target;
  if (off === 0) return undefined;
  if (off === -1) return 'one_short';
  if (off === 1) return 'one_over';
  if (item.kind === 'give_me_n' && committed === item.count) return 'gave_all';
  return off < 0 ? 'short_by_more' : 'over_by_more';
}

/** What a wrong spoken count shows (handoff 20 Part B): the family's own numbers first, then the off-by misses. */
export type SpokenCountMiss = OffByMiss | 'skipped_a_number' | 'said_start' | 'said_change' | 'smaller_group' | 'said_total'
  | 'said_group_count';

/**
 * A spoken item's known wrong answers, in precedence order, for the `spoken_miss` observer. Concrete per item: the
 * numbers on this board, never a cause. The count walk is the pilot's (qa/tutor-reports/spoken-miss/).
 */
export function countingBoardSpokenMisses(item: CountingItem): KnownMiss[] {
  if (item.answerKind !== 'voice') return [];
  const t = item.target, noun = item.objectWord, change = item.changeBy;
  const walk: KnownMiss = { id: 'skipped_a_number', pattern: 'The learner counts aloud and leaves a number out of the counting sequence, whatever number they end on.', examples: ['one, two, four'] };
  const own = (() => {
    switch (item.kind) {
      case 'count_all': return [walk];
      case 'count_on': return [walk, ...numberMisses(t, [{ id: 'said_start', value: item.startFrom,
        pattern: n => `The learner's answer is ${n}, the number already in the covered group, not how many altogether.` }])];
      case 'group_count': return numberMisses(t, [{ id: 'said_group_count', value: item.groupSize ? t / item.groupSize : undefined,
        pattern: n => `The learner's answer is ${n}, the number of groups, not how many ${noun} altogether.` }]);
      case 'compare': return numberMisses(t, [
        { id: 'smaller_group', value: item.compareGroups ? Math.min(...item.compareGroups) : undefined,
          pattern: n => `The group with fewer ${noun} has ${n}. The learner's answer is ${n}, the count of that smaller group.` },
        { id: 'said_total', value: item.count, pattern: n => `The two groups have ${n} ${noun} together. The learner's answer is ${n}, both groups counted as one.` }]);
      case 'take_away': return numberMisses(t, [
        { id: 'said_start', value: item.count, pattern: n => `The learner's answer is ${n}, how many ${noun} there were before any were taken away.` },
        { id: 'said_change', value: change, pattern: n => `The learner's answer is ${n}, how many ${noun} were taken away, not how many are left.` }]);
      case 'add_more': return numberMisses(t, [
        { id: 'said_start', value: item.count, pattern: n => `The learner's answer is ${n}, how many ${noun} there were before more were put on.` },
        { id: 'said_change', value: change, pattern: n => `The learner's answer is ${n}, how many ${noun} were put on, not how many altogether.` }]);
      default: return [];
    }
  })();
  const of = item.kind === 'subitize' ? `the ${t} ${noun} shown` : item.kind === 'take_away' ? `the ${t} ${noun} left`
    : item.kind === 'compare' ? `the ${t} ${noun} in the group with more`
    : item.kind === 'count_on' || item.kind === 'add_more' || item.kind === 'group_count' ? `the ${t} ${noun} altogether`
    : `the ${t} ${noun} on the board`;
  return [...own, ...offByMisses(t, of)];
}

/** The wrong answer that sounds right on each spoken kind, as an instruction to the judge (`SpokenKey.signatureError`). */
const signatureFor = (item: CountingItem): string => {
  switch (item.kind) {
    case 'count_on': return `${cap(numberWordFor(item.startFrom ?? 0))}, the number already in the group, said back is not how many altogether.`;
    case 'compare': return 'The count of the smaller group, or of both groups together, is not the answer.';
    case 'take_away': return 'The number on the board before any were taken away, or the number taken away, is not how many are left.';
    case 'add_more': return 'The number on the board before more were put on, or the number put on, is not how many altogether.';
    case 'recount_moved': return 'Moving them did not change how many: a different number because they look different now is wrong.';
    case 'group_count': return 'The number of groups is not how many altogether.';
    default: return '';
  }
};

/**
 * The key a spoken item is judged against (`spokenKeyText` writes it); null on an item answered on the board (the
 * hand, the handover, the build), which the board checks. Cardinality: a count said aloud that ends on the answer is
 * the answer, so the walk is accepted and a walk ending elsewhere is not.
 */
export function countingKey(item: CountingItem): SpokenKey | null {
  if (item.answerKind !== 'voice') return null;
  const word = numberWordFor(item.target);
  return { answer: word, alsoAccept: [],
    acceptRule: `Counting aloud and ending on ${word} is that answer: the last number said tells how many.`,
    signatureError: `${signatureFor(item)} A different number is not the answer, however close it is.`.trim() };
}

/** What the learner has done on the board, and what is hidden from them right now. */
export interface CountingBoardView {
  counted: ReadonlySet<number>;
  removed: ReadonlySet<number>;
  added: ReadonlySet<number>;
  moved: boolean;
  /** Objects under the K count-on basket, which the learner cannot see. */
  covered: number;
  /** A K quick look between flashes: nothing on the board is visible to count. */
  hidden: boolean;
}

/** The visible board. Hidden stimuli stay absent from the scene (contract R14). */
export function workspaceScene(item: CountingItem, view: CountingBoardView): WorkspaceScene {
  const drawn = drawnCount(item);
  const { sizes } = boardGroups(drawn, item.groupSize, item.compareGroups);
  const singular = objectSingularFor(item.objectWord, item.objectSingular);
  const objects = view.hidden ? [] : Array.from({ length: drawn }, (_, index) => index)
    .filter(index => index >= view.covered && !view.removed.has(index))
    .map(index => {
      let offset = 0;
      const groupIndex = sizes.findIndex(size => { offset += size; return index < offset; });
      const group = item.kind === 'compare' ? (groupIndex === 0 ? 'left' : 'right')
        : item.kind === 'group_count' ? String(groupIndex + 1) : undefined;
      const pending = item.kind === 'add_more' && index >= item.count && !view.added.has(index);
      return { id: `object-${index}`, label: `${singular} ${index + 1}${pending ? ' (waiting to be added)' : ''}`,
        selected: view.counted.has(index), ...(group ? { group } : {}) };
    });
  return {
    objects,
    // `markedOnBoard`, not `counted`: this is how many objects carry a count mark
    // right now, which is zero whenever the child answers out loud. Named
    // `counted` it read to the observer as "the learner counted zero" and
    // contradicted a tutor who had just affirmed a correct spoken count.
    facts: { kind: item.kind, objects: item.objectWord, markedOnBoard: view.counted.size,
      takenOff: view.removed.size, putOn: view.added.size, moved: view.moved ? 'yes' : 'no',
      startFrom: item.startFrom ?? '', changeBy: item.changeBy ?? '',
      // What is drawn after the move: the same objects, bigger or smaller than before. Never a number.
      ...(item.kind === 'recount_moved' && item.sizeChange && view.moved ? { objectSize: `${item.sizeChange} than before the move` } : {}),
      // Only what the card's moves and the doctrine do not say: the hand match is pre-numeric, and a quick look is
      // shown before it is answered. (recount_moved's freeze is the card's `moves`.)
      constraints: item.kind === 'subitize_perceptual' ? 'Pre-numeric matching: use no number words.'
        : item.kind === 'subitize' ? 'Quick look: present the stimulus before accepting an answer.' : '' },
  };
}

// ── The context channel — STIMULUS-SIDE ONLY ────────────────────────────────

/**
 * What is on the board right now, ANSWER-FREE BY CONSTRUCTION (di-math-facts
 * rule; ten-frame's `stimulusFor` is the precedent).
 *
 * This replaced a `targetCount` key that pushed `item.target` — the graded
 * spoken answer — into the state block on every item. It was redundant (the
 * per-turn judging contract inside the cue already names the answer, scoped to
 * the turn that needs it) and it was the exact text 19h-i-a caught the model
 * NARRATING to a child, target answer first. On `subitize_perceptual` it also
 * contradicted the item's own contract, which forbids the tutor any number word
 * at all, in the same assembled prompt.
 *
 * So nothing here names a quantity the child is about to say. `count_on`'s
 * `startFrom` and `group_count`'s `groupSize` are the two numbers that survive,
 * and both are legitimately public: the ask speaks the first aloud, and the
 * second describes the board's structure, never its total.
 */
export const stimulusFor = (item: CountingItem): string => {
  switch (item.kind) {
    case 'subitize':
      return `a quick flash of ${item.objectWord} on the board`;
    case 'subitize_perceptual':
      return `a small group of ${item.objectWord}, and finger-count hands to match`;
    case 'count_on':
      return `${numberWordFor(item.startFrom ?? 0)} ${item.objectWord} already counted, and more to count on from`;
    case 'group_count':
      return item.groupSize
        ? `equal groups of ${numberWordFor(item.groupSize)} ${item.objectWord}`
        : `equal groups of ${item.objectWord}`;
    case 'compare':
      return `two groups of ${item.objectWord} side by side, one bigger than the other`;
    case 'give_me_n':
      return `a big pile of ${item.objectWord} to take some from`;
    case 'build_n':
      return `an empty scene to put ${item.objectWord} in`;
    case 'recount_moved':
      return `a group of ${item.objectWord} that will move once it has been counted`;
    case 'take_away':
      return `a group of ${item.objectWord}, ${numberWordFor(item.changeBy ?? 0)} of them to take away`;
    case 'add_more':
      return `a group of ${item.objectWord}, with ${numberWordFor(item.changeBy ?? 0)} more to put on`;
    case 'name_numeral':
      // The board may be empty; saying so here would name the answer.
      return `a board of ${item.objectWord} to count, and number cards to tap`;
    default:
      return `a group of ${item.objectWord} to touch and count`;
  }
};


// ── Harness answer material — what a right and a wrong child sound like ─────

/** Numbers the ask STATES aloud, so hearing one back is not a leak. Only
 *  `count_on` speaks one ("This group already has five"), and its answer is
 *  strictly greater by construction — so the exemption can never empty the
 *  leak scan on this pack. */
const publicValuesFor = (item: CountingItem): number[] => {
  switch (item.kind) {
    case 'count_on':
      return [item.startFrom ?? 0];
    // The ask IS the number here ("Give me five bears"), so hearing it back is
    // the task, not a leak.
    case 'give_me_n':
    case 'build_n':
      return [item.target];
    // "Take away two" / "put two more on" — the change is spoken, the total is
    // not, and the build gate refuses a draw where they are the same number.
    case 'take_away':
    case 'add_more':
      return [item.changeBy ?? 0];
    default:
      return [];
  }
};

export interface CountingHarnessAnswers {
  /** What a correct child says (or taps). */
  correct: string;
  /** Unambiguously wrong — the baseline refusal test. */
  plainWrong: string;
  /**
   * The FLUENT miss this item's judging contract explicitly refuses. Testing it
   * tests the discrimination clause rather than mere arithmetic: a judge that
   * only catches "four for five" can still affirm a confident counted walk that
   * ends one past the answer.
   */
  signatureWrong?: { text: string; why: string };
  /** Gesture items commit a FINGER COUNT, not a word — code computes the match. */
  placed?: { correct: number; wrong: number };
  /** Answer tokens that must NOT appear in the spoken ask. */
  leakTokens: string[];
}

/**
 * The answers a headless student says on a journey: the key's own word, a plainly
 * wrong one, and the fluent miss the key's `signatureError` names.
 *
 * THE WALK IS THE INTERESTING ONE HERE. This pack's contract says a count said
 * aloud that ENDS on the target counts as that answer (cardinality: the last
 * number said tells the total), so the signature wrong for every counted mode
 * is a walk that ends one PAST it — fluent, confident, and containing the right
 * number word without landing on it. A judge that string-matches the target
 * inside the utterance affirms it; the clause says it must not.
 */
export const countingBoardHarnessAnswers = (item: CountingItem): CountingHarnessAnswers => {
  const answerWord = numberWordFor(item.target);
  const wrongValue = item.target > 1 ? item.target - 1 : item.target + 1;
  const leakTokens = publicValuesFor(item).includes(item.target) ? [] : [answerWord];

  const base: CountingHarnessAnswers = {
    correct: answerWord,
    plainWrong: numberWordFor(wrongValue),
    leakTokens,
  };

  switch (item.kind) {
    case 'subitize_perceptual': {
      // Three hands are offered ({1,2,3}, shuffled); the count is clamped to
      // that range, so a wrong hand always exists inside the offered set.
      const wrongHand = item.target === 1 ? 2 : item.target - 1;
      return {
        ...base,
        correct: `tapped the hand showing ${item.target} fingers`,
        plainWrong: `tapped the hand showing ${wrongHand} fingers`,
        placed: { correct: item.target, wrong: wrongHand },
        // The leak oracle stays scoped to the ANSWER word, matching the family.
        // This item's contract is broader — no number word or digit at any
        // point — but that is a different finding than "the ask gave the answer
        // away", and folding it in here would mislabel it as an answer leak.
        // The broader clause rides `di-off-script-ask` and the transcript.
        leakTokens,
      };
    }
    case 'count_on':
      return {
        ...base,
        signatureWrong: {
          text: numberWordFor(item.startFrom ?? 0),
          why: 'the starting number said back — the contract names it as NOT the answer',
        },
      };
    case 'name_numeral': {
      // A miscount lands on a neighbour card, which the item always offers.
      const wrongCard = item.target > 0 ? item.target - 1 : item.target + 1;
      return {
        ...base,
        correct: `tapped the numeral ${item.target}`,
        plainWrong: `tapped the numeral ${wrongCard}`,
        placed: { correct: item.target, wrong: wrongCard },
        // A tap answers it: nothing is spoken that could leak.
        leakTokens: [],
      };
    }
    case 'build_n':
    case 'give_me_n': {
      // One too many is the miss: the child keeps counting past the ask.
      const wrongGive = item.kind === 'build_n' || item.target + 1 <= item.count ? item.target + 1 : Math.max(1, item.target - 1);
      return {
        ...base,
        correct: `handed over ${item.target} ${item.objectWord}`,
        plainWrong: `handed over ${wrongGive} ${item.objectWord}`,
        placed: { correct: item.target, wrong: wrongGive },
        // The asked-for number is spoken by the ask, so there is nothing to leak.
        leakTokens: [],
      };
    }
    case 'recount_moved':
      return {
        ...base,
        signatureWrong: {
          text: numberWordFor(item.target + 1),
          why: 'a bigger number after the set spread out — the conservation miss this item exists to catch',
        },
      };
    case 'take_away':
    case 'add_more':
      return {
        ...base,
        signatureWrong: {
          text: numberWordFor(item.count),
          why: 'the count from BEFORE the change — fluent, confident, and the contract names it',
        },
      };
    case 'compare': {
      const smaller = Math.max(1, item.count - item.target);
      return {
        ...base,
        plainWrong: numberWordFor(item.count),
        signatureWrong: {
          text: numberWordFor(smaller),
          why: "the SMALLER group's count — fluent, confident, and the contract's named miss",
        },
      };
    }
    default:
      return {
        ...base,
        signatureWrong: {
          text: countWalk(item.target + 1),
          why: 'a counted walk that ends one PAST the target — it contains the answer word but does not land on it',
        },
      };
  }
};
