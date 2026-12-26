/**
 * What a problem is about, as ids any reader can use: a report, a rule or a model (USER 2026-12-22, the child agent's
 * data spec). An id reads from general to exact, so its beginning is a group: `letter:`, `letter:sound:`,
 * `letter:sound:p`. Every play game also has `game:<canvas id>`.
 *
 * Labels are code, written once per game, and hold facts about the problem. They never say how the child did.
 * `about.test.ts` holds every number, letter and sound game to having one.
 */
import { asksUnaided, partAsk } from '../core/agent-canvas/letterAsk';

export type Params = Record<string, unknown>;

/** Every group of ids, in words. The one list of what a play game can ask of numbers, letters, words and sounds. */
export const ABOUT_GROUPS = {
  'number:count': 'Counts things one by one',
  'number:how-many': 'Says or shows how many there are',
  'number:give': 'Gives or makes the number asked for',
  'number:quick-look': 'Sees how many at a glance, without counting',
  'number:one-each': 'Gives one to each',
  'number:same': 'Makes or finds the same number',
  'number:more': 'Finds which has more',
  'number:fewer': 'Finds which has fewer',
  'number:numeral': 'Knows a written number',
  'number:order': 'Puts numbers in order',
  'number:add': 'Finds how many after some more come',
  'number:take': 'Finds how many after some go, or stops when that many are left',
  'number:parts': 'Finds the missing part of a number',
  'number:steps': 'Moves as many steps as the dice shows',
  'number:fingers': 'Shows a number on fingers',
  'number:full': 'Fills until it is full',
  'number:trace': 'Traces a number the way it is written',
  'letter:name': 'Names a letter; a capital and its small letter are two',
  'letter:sound': 'Knows the sound a letter makes',
  'letter:starts': 'Matches a picture to the letter it starts with',
  'letter:pair': 'Matches a small letter to its capital',
  'letter:order': 'Puts a letter in its place in the alphabet',
  'letter:same': 'Finds the same letter again',
  'letter:shape': 'Builds or mends the shape of a letter',
  'letter:trace': 'Traces a letter the way it is written',
  'letter:what': 'Tells letters from numbers and pictures',
  'word:read': 'Reads a printed word',
  'word:build': 'Builds a word from letters',
  'word:family': 'Makes a word with the same ending',
  'word:name': 'Puts the letters of a name in order',
  'sentence:read': 'Reads several words together',
  'sentence:build': 'Puts the words of a sentence in order',
  'sound:first': 'Hears the first sound in a word',
  'sound:middle': 'Hears the middle sound in a word',
  'sound:last': 'Hears the last sound in a word',
  'sound:rhyme': 'Hears words that rhyme',
  'sound:join': 'Joins sounds or parts into a word',
  'sound:take-away': 'Says what is left when a part of a word is taken away',
  'sound:beats': 'Counts the beats in a word',
  'sound:count': 'Counts the sounds in a word',
  'sound:words': 'Counts the words in a sentence',
  'sound:listen': 'Tells everyday sounds apart, or copies a beat',
} as const;
export type AboutGroup = keyof typeof ABOUT_GROUPS;
/** A group and, when the problem has one, the exact number, letter or word. */
type Label = AboutGroup | `${AboutGroup}:${string | number}`;

const n = (v: unknown): number => Number(v);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const text = (v: unknown): string => (typeof v === 'string' ? v : '');
const sum = (v: unknown): number => list(v).reduce<number>((a, b) => a + n(b), 0);
const count = (side: unknown): number => n((side as { n?: unknown } | undefined)?.n);
const give = (p: Params): Label[] => [`number:give:${n(p.want)}`];

const NUMBER_GAMES: Record<string, (p: Params) => Label[]> = {
  'in-the-tent': p => [`number:${n(p.then) < 0 ? 'take' : 'add'}:${n(p.first) + n(p.then)}`],
  'give-the-same': p => [`number:same:${n(p.bear)}`],
  'all-gone': p => [`number:how-many:${n(p.want)}`],
  'fuel-the-rocket': give, 'carrots-for-rabbit': give, 'ducks-in-the-pond': give, 'digger-scoops': give, 'load-the-ship': give, 'biscuits-for-the-dog': give,
  'feed-the-hippo': p => (p.rings ? [`number:one-each:${n(p.want)}`] : give(p)),
  'more-fish': p => [p.want === 'fewer' ? 'number:fewer' : 'number:more'],
  'who-has-more': p => [count(p.left) === count(p.right) ? 'number:same' : 'number:more'],
  'fire-truck-each': p => [`number:one-each:${n(p.fires)}`],
  'bone-for-each-dog': p => [`number:one-each:${n(p.dogs)}`],
  'hard-hats': p => [`number:one-each:${list(p.builders).length}`],
  'quick-look': p => [`number:quick-look:${n(p.n)}`],
  'count-the-chicks': p => [`number:count:${n(p.n)}`],
  'how-many-bugs': p => [`number:how-many:${n(p.n)}`],
  'count-out-loud': p => [`number:${p.howMany ? 'how-many' : 'count'}:${n(p.n)}`],
  'fill-the-dump-truck': () => ['number:full'],
  'number-doors': p => [`number:numeral:${n(p.knock)}`, ...(p.friends ? [`number:how-many:${n(p.friends)}` as const] : [])],
  'frogs-under-the-log': p => [`number:parts:${n(p.all)}`],
  'fill-five-seats': () => ['number:parts:5'],
  'bear-board': p => [`number:steps:${sum(p.dice)}`],
  'number-train': p => list(p.gaps).map((at): Label => `number:order:${n(list(p.order)[n(at)])}`),
  'number-roads': p => [`number:trace:${n(p.digit)}`],
  'leave-some': p => [`number:take:${n(p.leave)}`],
  'show-fingers': p => [`number:fingers:${n(p.n)}`],
  'birthday-candles': p => [`number:numeral:${n(p.age)}`, `number:give:${n(p.age)}`],
  // Dots to a numeral, a numeral to dots, or dots to as many dots.
  'domino-match': p => (Array.isArray(p.show) ? [`number:how-many:${sum(p.show)}`] : [`number:numeral:${n(p.show)}`]),
  'lion-wants-more': p => [`number:${n(p.want) === Math.min(...list(p.numbers).map(n)) ? 'fewer' : 'more'}`],
};

const eachLetter = (group: 'letter:starts' | 'letter:pair', letters: unknown): Label[] =>
  list(letters).map((l): Label => `${group}:${text(l).toLowerCase()}`);
const missing = (p: Params): Label[] => list(p.gaps).map((at): Label => `letter:order:${text(list(p.letters)[n(at)])}`);
const trace = (p: Params): Label[] => (p.letters ? list(p.letters) : [p.letter]).map((l): Label => `letter:trace:${text(l).toLowerCase()}`);
const build = (p: Params): Label[] => {
  const pictures = list((p.want as { pictures?: unknown } | undefined)?.pictures);
  return pictures.length === 1 ? [`word:build:${text(pictures[0]).toLowerCase()}`] : ['word:build'];
};

const LETTER_GAMES: Record<string, (p: Params) => Label[]> = {
  'letter-post': p => eachLetter('letter:starts', p.boxes), 'all-letter-post': p => eachLetter('letter:starts', p.boxes),
  'letter-board': p => eachLetter('letter:starts', [p.letter]),
  'big-and-little-letters': p => eachLetter('letter:pair', p.hens), 'case-jars': p => eachLetter('letter:pair', p.boxes),
  'key-letters': p => [`letter:${p.small ? 'pair' : 'same'}:${text(p.want).toLowerCase()}`],
  'abc-a-to-g': missing, 'abc-h-to-n': missing, 'abc-o-to-u': missing, 'abc-v-to-z': missing, 'alphabet-bug': missing,
  'letter-cookies': p => [`letter:same:${text(p.cookie)}`], 'letter-twins': p => [`letter:same:${text(p.letter)}`],
  'letter-maker': p => [`letter:shape:${text(p.letter)}`], 'mend-the-letter': p => [`letter:shape:${text(p.letter)}`],
  'letter-trails': trace, 'trace-round': trace, 'trace-straight': trace, 'trace-curves': trace, 'trace-humps': trace, 'trace-slants': trace, 'trace-tails': trace,
  'is-it-writing': () => ['letter:what'],
  'name-tag': () => ['word:name'],
  'change-a-letter': build, 'make-a-word': build,
  'word-family': p => [`word:family:${text((p.want as { rhymes?: unknown } | undefined)?.rhymes)}`],
  'label-it': p => list(p.tags).map((t): Label => `word:read:${text((t as { word?: unknown }).word).toLowerCase()}`),
  'peg-the-sentence': () => ['sentence:build'],
};

const SOUND_GAMES: Record<string, Label> = {
  'do-they-rhyme': 'sound:rhyme', 'finish-the-rhyme': 'sound:rhyme', 'let-go-the-odd-one': 'sound:rhyme', 'rhyme-house': 'sound:rhyme', 'rhyme-pairs': 'sound:rhyme',
  'first-sound-basket': 'sound:first', 'sound-spy': 'sound:first',
  'rain-and-bow': 'sound:join', 'robot-talk': 'sound:join', 'word-in-two-pieces': 'sound:join', 'two-sounds-one-word': 'sound:join', 'three-sounds-one-word': 'sound:join',
  'drive-a-sound-away': 'sound:take-away', 'drive-a-word-away': 'sound:take-away',
  'clap-the-word': 'sound:beats', 'count-the-sounds': 'sound:count', 'word-steps': 'sound:words',
  'echo-drums': 'sound:listen', 'sound-boxes': 'sound:listen', 'what-makes-it-jump': 'sound:listen', 'who-said-that': 'sound:listen',
};

function labels(canvasId: string, p: Params): Label[] {
  const game = NUMBER_GAMES[canvasId] ?? LETTER_GAMES[canvasId];
  if (game) return game(p);
  if (SOUND_GAMES[canvasId]) return [SOUND_GAMES[canvasId]];
  const part = partAsk(p);
  if (part) {
    // A picture's first, middle or last sound, heard and not read: no letter is on screen.
    const of = p.of as { at?: unknown } | undefined;
    if (of) return [of.at === 'last' ? 'sound:last' : of.at === 'middle' ? 'sound:middle' : 'sound:first'];
    if (part.word) return [`word:${part.ask === 'spell' ? 'build' : 'read'}:${part.word}`];
    // The answer is shown or told: the child finds the same letter, and need not know it.
    return [asksUnaided(p) ? `letter:${part.ask === 'name' ? 'name' : 'sound'}:${part.letter}` : `letter:same:${part.letter}`];
  }
  // A word mat with some letters given.
  if ((p.want as { pictures?: unknown } | undefined)?.pictures && typeof p.letters === 'string') return build(p);
  return text(p.text).includes(' ') && Array.isArray(p.pics) ? ['sentence:read'] : [];
}

/** What one problem of a canvas is about: its labels, then its game. A label the params cannot fill is left out. */
export function aboutProblem(canvasId: string, params: Params | undefined): string[] {
  const found = params ? labels(canvasId, params).filter(l => !/(NaN|undefined|:)$/.test(l)) : [];
  return [...Array.from(new Set<string>(found)), `game:${canvasId}`];
}

/** What a whole game is about when its problems are not known (an older record): the groups, without a number or letter. */
export function aboutGame(canvasId: string, problems: ReadonlyArray<{ params?: Params }>): string[] {
  const groups = problems.map(p => aboutProblem(canvasId, p.params).slice(0, -1).map(l => l.split(':').slice(0, 2).join(':')));
  const all = Array.from(new Set(groups.flat()));
  return [...all.filter(g => groups.every(of => of.includes(g))), `game:${canvasId}`];
}

/** Where a one-answer problem keeps its choices. */
const CHOICES = ['shells', 'cards', 'pics', 'pictures', 'doors', 'choices', 'numbers', 'groups', 'order', 'tanks', 'counts', 'cubbies', 'hollows', 'boxes', 'others', 'things', 'who'];
/** How many choices a one-answer problem gave, so that luck can be weighed. Undefined when the params do not say. */
export function choicesIn(params: Params | undefined): number | undefined {
  const found = CHOICES.map(k => params?.[k]).find((v): v is unknown[] => Array.isArray(v) && v.length > 1);
  return found?.length;
}
