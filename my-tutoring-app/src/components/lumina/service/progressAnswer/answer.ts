/**
 * "How is she doing with...?": what the saved tries support, and nothing more (USER 2026-12-22). Pure code, no model
 * call, so every line comes with the tries it was read from.
 *
 * The rules, for one letter and one skill. Only first answers with no help count.
 *   knows      right the last three times (twice when it was all said out loud), on two different days. A pick is one of
 *              two or three, so one right pick, or one good day, proves little.
 *   mixes up   the same wrong answer twice or more, and not known since.
 *   learning   tried, and neither of those yet.
 *   unchecked  never asked, or only with help.
 */
import type { Skill, Try } from './tries';

export type State = 'knows' | 'mixes-up' | 'learning' | 'unchecked';
export interface Claim { text: string; tries: Try[] }
export interface Answer {
  knows: Claim[];
  mixesUp: Claim[];
  learning: Claim[];
  unchecked: string[];
  /** One thing to do away from the screen. */
  tryThis: string;
  /** Every try the answer read, newest first. */
  tries: Try[];
}

const newest = (a: Try, b: Try) => b.at.localeCompare(a.at);
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
const list = (xs: readonly string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const show = (letter: string, skill: Skill) => (skill === 'capital' ? letter.toUpperCase() : letter);

export function stateOf(tries: readonly Try[], letter: string): State {
  const counted = tries.filter(t => !t.helped).sort(newest);
  if (!counted.length) return 'unchecked';
  const said = counted.slice(0, 2).every(t => t.how === 'said' || t.how === 'read'), last = counted.slice(0, said ? 2 : 3);
  if (last.length >= (said ? 2 : 3) && last.every(t => t.right) && new Set(counted.filter(t => t.right).map(t => t.on)).size >= 2) return 'knows';
  return mixUp(counted, letter) ? 'mixes-up' : 'learning';
}

/** Whether the two words differ by one letter. The sun picked for "cat" is a miss, but it does not say a was taken for u. */
const oneApart = (a: string, b: string) => a.length === b.length && a.split('').filter((l, i) => b[i] !== l).length === 1;

/** The most common wrong answer, when it came up twice or more. In a word, the one letter that stood in this one's place. */
function mixUp(counted: readonly Try[], letter: string): { other: string; tries: Try[] } | null {
  const by = new Map<string, Try[]>();
  for (const t of counted) {
    if (t.right || !t.picked) continue;
    const other = !t.word ? t.picked : oneApart(t.word, t.picked) ? t.picked[t.word.indexOf(letter)] : undefined;
    if (other && other !== letter) by.set(other, [...(by.get(other) ?? []), t]);
  }
  const top = Array.from(by).sort((a, b) => b[1].length - a[1].length)[0];
  return top && top[1].length >= 2 ? { other: top[0], tries: top[1] } : null;
}

const KNOWS: Record<Skill, (l: string[]) => string> = {
  capital: l => `Names the capital${l.length > 1 ? 's' : ''} ${list(l)}`,
  small: l => `Names the small letter${l.length > 1 ? 's' : ''} ${list(l)}`,
  sound: l => `Knows the sound${l.length > 1 ? 's' : ''} of ${list(l)}`,
  word: l => `Uses ${list(l)} in words`,
};
const UNCHECKED: Record<Skill, (l: string, s: string) => string> = {
  capital: (l, s) => `Naming the capital${s} ${l}`, small: (l, s) => `Naming the small letter${s} ${l}`, sound: (l, s) => `The sound${s} of ${l}`, word: l => `Reading or building words with ${l}`,
};
const EVERY: Record<Skill, string> = { capital: 'Naming any capital.', small: 'Naming any small letter.', sound: 'The sound of any letter.', word: 'Reading or building any word.' };
const NOUN: Record<Skill, (l: string) => string> = {
  capital: l => `the capital ${l}`, small: l => `the small letter ${l}`, sound: l => `the sound of ${l}`, word: l => `${l} in words`,
};

/** Something at home that starts with each letter's own sound; x is heard at the end. */
const THINGS: Record<string, string> = {
  a: 'apple', b: 'ball', c: 'cup', d: 'door', e: 'egg', f: 'fork', g: 'garden', h: 'hat', i: 'insect', j: 'jam', k: 'key', l: 'lamp', m: 'milk',
  n: 'nose', o: 'orange', p: 'pillow', q: 'quilt', r: 'rug', s: 'sock', t: 'table', u: 'umbrella', v: 'vest', w: 'water', x: 'box', y: 'yogurt', z: 'zipper',
};

function tryThis(per: Array<{ letter: string; skill: Skill; state: State; tries: Try[] }>): string {
  const mixed = per.filter(p => p.state === 'mixes-up').map(p => ({ ...p, mix: mixUp(p.tries.filter(t => !t.helped), p.letter) }))
    .sort((a, b) => (b.mix?.tries.length ?? 0) - (a.mix?.tries.length ?? 0))[0];
  if (mixed?.mix) {
    const t = mixed.mix.tries[0], l = show(mixed.letter, mixed.skill);
    if (mixed.skill === 'word') return `Write "${t.word}" and "${t.picked}" on two pieces of paper. Read one out loud and ask which it was. Then swap: your child reads, you point.`;
    if (/ /.test(mixed.mix.other)) return `Write ${l} on paper. Ask "What is its name?" and then "What sound does it make?", so the two stay apart.`;
    return mixed.skill === 'sound'
      ? `Write ${l} and ${mixed.mix.other} on two pieces of paper. Make one sound and ask which letter it was. Then swap, and let your child make the sound.`
      : `Write ${l} and ${mixed.mix.other} on two pieces of paper. Say one name and ask which it was. Then swap.`;
  }
  const next = per.find(p => p.state === 'learning') ?? per.find(p => p.state === 'unchecked' && p.skill !== 'word') ?? per.find(p => p.state === 'unchecked');
  if (!next) return 'Make short words with letter magnets or paper letters. Change one letter at a time, and take turns reading them.';
  const l = show(next.letter, next.skill), thing = THINGS[next.letter];
  if (next.skill === 'sound') {
    return next.letter === 'x' || next.letter === 'q' ? `Point to ${l} on a sign or a cereal box and say a word that has it, like ${thing}.`
      : `Hunt for things at home that start like ${thing}. Write ${l} on paper and put each one beside it.`;
  }
  if (next.skill === 'word') return `Write a short word with ${l} in it. Say each sound together, slowly and then fast, and find the thing it names.`;
  return `Look for ${l} on signs, boxes and book covers. Ask "Which letter is that?" and let your child ask you too.`;
}

export function answerLetters(letters: readonly string[], skills: readonly Skill[], all: readonly Try[]): Answer {
  const asked = all.filter(t => skills.includes(t.skill) && t.letters.some(l => letters.includes(l))).sort(newest);
  const per = skills.flatMap(skill => letters.map(letter => {
    const tries = asked.filter(t => t.skill === skill && t.letters.includes(letter));
    return { letter, skill, tries, state: stateOf(tries, letter) };
  }));
  const where = (skill: Skill, state: State) => per.filter(p => p.skill === skill && p.state === state);
  const joined = (ps: typeof per) => Array.from(new Set(ps.flatMap(p => p.tries))).sort(newest);
  return {
    knows: skills.flatMap(s => { const p = where(s, 'knows'); return p.length ? [{ text: `${KNOWS[s](p.map(x => show(x.letter, s)))}.`, tries: joined(p) }] : []; }),
    mixesUp: per.filter(p => p.state === 'mixes-up').map(p => {
      const counted = p.tries.filter(t => !t.helped), mix = mixUp(counted, p.letter)!, l = show(p.letter, p.skill), [says, of] = mix.other.split(' ');
      const other = of ? (of === p.letter ? `its ${says}` : `the ${says} of ${of}`) : mix.other;
      return { text: `Mixes up ${NOUN[p.skill](l)} with ${other}: ${count(mix.tries.length, 'time')} in ${counted.length}.`, tries: p.tries };
    }),
    learning: per.filter(p => p.state === 'learning').map(p => {
      const counted = p.tries.filter(t => !t.helped), right = counted.filter(t => t.right).length;
      const what = NOUN[p.skill](show(p.letter, p.skill));
      return { text: right === counted.length ? `Right so far with ${what}: ${count(right, 'time')}.` : `Still learning ${what}: right ${right} of ${count(counted.length, 'time')}.`, tries: p.tries };
    }),
    unchecked: skills.flatMap(s => { const p = where(s, 'unchecked'); return p.length ? [p.length === 26 ? EVERY[s] : `${UNCHECKED[s](list(p.map(x => show(x.letter, s))), p.length > 1 ? 's' : '')}.`] : []; }),
    tryThis: tryThis(per),
    tries: asked,
  };
}

/**
 * Reading and building words, word by word: most words come up only once or twice, so this says how each went the last
 * time and claims no more.
 */
export function answerWords(all: readonly Try[]): Answer {
  const tries = all.filter(t => t.skill === 'word' && t.word).sort(newest);
  const latest = new Map<string, Try>();
  for (const t of tries) if (!t.helped && !latest.has(t.word!)) latest.set(t.word!, t);
  const helpedOnly = Array.from(new Set(tries.filter(t => !latest.has(t.word!)).map(t => t.word!)));
  const right = Array.from(latest.values()).filter(t => t.right), wrong = Array.from(latest.values()).filter(t => !t.right);
  const of = (word: string) => tries.filter(t => t.word === word);
  const missed = wrong.find(t => t.picked);
  return {
    knows: right.length ? [{ text: `Right the last time: ${list(right.map(t => t.word!))}.`, tries: right.flatMap(t => of(t.word!)).sort(newest) }] : [],
    mixesUp: wrong.map(t => ({ text: `Missed the last time: ${t.word}${t.picked ? `, taken for ${t.picked}` : ''}.`, tries: of(t.word!) })),
    learning: helpedOnly.length ? [{ text: `Only with the sounds given or other help: ${list(helpedOnly)}.`, tries: helpedOnly.flatMap(of).sort(newest) }] : [],
    unchecked: tries.length ? [] : ['Reading or building any word.'],
    tryThis: missed ? `Write "${missed.word}" and "${missed.picked}" on two pieces of paper. Read one out loud and ask which it was. Then swap: your child reads, you point.`
      : tries.length ? 'Make short words with letter magnets or paper letters. Change one letter at a time, and take turns reading them.'
      : 'Say a short word slowly, sound by sound, like "c, a, t". Ask your child to say it fast and find what it names.',
    tries,
  };
}

/** One try in words: "picked t for p", "read "pan" as "pin"", "right, with help". */
export function tryWords(t: Try): string {
  const thing = t.word ? `"${t.word}"` : show(t.letters[0], t.skill), what = t.picked && t.word ? `"${t.picked}"` : t.picked;
  const did = { said: t.skill === 'sound' ? `said the sound of ${thing}` : `named ${thing}`, picked: t.word ? `found the match for ${thing}` : t.skill === 'sound' ? `matched ${thing} and its sound` : `found ${thing}`,
    built: `built ${thing}`, read: t.word ? `read ${thing} out loud` : `read ${thing} in a word` }[t.how];
  const missed = what ? `${t.how === 'read' ? 'read' : t.how === 'built' ? 'built' : 'picked'} ${what} for ${thing}` : `missed ${thing}`;
  return `${t.right ? did : missed}${t.helped ? ', with help' : ''}`;
}
