/**
 * What the grown-up is asking about, from their own words: "SATPIN", "the letter p", "letter names", "reading words",
 * or something else, which is matched against the play games. No model call: a question it cannot read says so.
 */
import type { PlayCanvas } from '../manifest/preschool-play/playCanvases';
import type { Skill } from './tries';

export type Topic =
  | { kind: 'letters'; title: string; letters: string[]; skills: Skill[] }
  | { kind: 'games'; title: string; games: string[] }
  | { kind: 'unknown'; title: string };

export const ALL_SKILLS: readonly Skill[] = ['capital', 'small', 'sound', 'word'];
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz'.split('');
/** The first six letters a child is taught to sound out, with the slips people make writing the name. */
const SATPIN = /\bs[ai]t\s?p[ia]n\b|\bsatip(n)?\b/;

/** Words that say nothing about the topic. */
const FILLER = new Set(('how hows is are was she he they her his their my the a an doing going with at on in of and or to for do does did can know knows '
  + 'daughter son child kid kids good well today about what which me tell show learning been so far some any ready old play playing game games age it').split(' '));
/** A few ways to say the same thing. */
const SAME: Record<string, string> = {
  counting: 'count', counts: 'count', numbers: 'number', shapes: 'shape', colors: 'colour', color: 'colour', colours: 'colour', rhyming: 'rhyme', rhymes: 'rhyme',
  feelings: 'feel', feeling: 'feel', sorting: 'sort', patterns: 'pattern', stories: 'story', mouse: 'click', drawing: 'draw', building: 'build', sizes: 'size',
  adding: 'add', memory: 'remember', tracing: 'trace', writing: 'trace', animals: 'animal',
};
const stem = (w: string) => SAME[w] ?? w;
const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean);

function skillsIn(q: string): Skill[] {
  const capital = /\b(capital|upper ?case|big)\b/.test(q), small = /\b(small|lower ?case|little)\b/.test(q);
  const out: Skill[] = [];
  if (/\bnam(e|es|ing)\b/.test(q) || capital || small) out.push(...(capital === small ? ['capital', 'small'] as const : capital ? ['capital'] as const : ['small'] as const));
  if (/\bsounds?\b|\bphonics\b/.test(q)) out.push('sound');
  if (/\b(read|reads|reading|words?|blend|blending|spell|spelling)\b/.test(q)) out.push('word');
  return out;
}

/** Letters named one by one: "letter p", "b and d", "s, a, t". `a` and `i` count only beside another letter or after "letter". */
function lettersIn(q: string): string[] {
  const tokens = words(q), single = tokens.filter(t => t.length === 1);
  const after = /\b(?:letters?|sounds? of|names? of)\s+([a-z]\b(?:(?:\s*,\s*|\s+and\s+|\s+or\s+|\s+)[a-z]\b)*)/.exec(q)?.[1];
  if (after) return Array.from(new Set(words(after).filter(t => t.length === 1)));
  const sure = single.filter(t => t !== 'a' && t !== 'i');
  return sure.length ? Array.from(new Set(single.filter(t => sure.includes(t) || tokens.length === single.length || single.length > 2))) : [];
}

export function readTopic(question: string, canvases: Record<string, PlayCanvas>): Topic {
  const q = question.toLowerCase().replace(/[’']s\b/g, ' ').replace(/\s+/g, ' ').trim(), asked = skillsIn(q.replace(SATPIN, ' '));
  if (SATPIN.test(q)) {
    // "SATPIN reading" is about all of it: a child reads with letters she can name and sound out.
    const skills = asked.length && !asked.includes('word') ? asked : [...ALL_SKILLS];
    return { kind: 'letters', title: 'SATPIN: s, a, t, p, i, n', letters: 'satpin'.split(''), skills };
  }
  const letters = lettersIn(q);
  if (letters.length) return { kind: 'letters', title: `the letter${letters.length > 1 ? 's' : ''} ${letters.join(', ')}`, letters, skills: asked.length ? asked : [...ALL_SKILLS] };
  if (/\brhym|\bfirst sounds?\b|\blast sounds?\b/.test(q) === false) {
    if (asked.length && (asked.includes('word') || /\bletters?\b|\bsounds?\b|\bphonics\b|\balphabet\b|\babcs?\b/.test(q))) {
      const title = asked.length === 1 ? { capital: 'capital letter names', small: 'small letter names', sound: 'letter sounds', word: 'reading and building words' }[asked[0]]
        : asked.every(s => s === 'capital' || s === 'small') ? 'letter names' : 'letters and words';
      return { kind: 'letters', title, letters: ALPHABET, skills: asked };
    }
    if (/\bletters?\b|\balphabet\b|\babcs?\b/.test(q)) return { kind: 'letters', title: 'letters', letters: ALPHABET, skills: [...ALL_SKILLS] };
  }
  const said = words(q).filter(w => !FILLER.has(w) && w.length > 2), want = Array.from(new Set(said.map(stem)));
  if (!want.length) return { kind: 'unknown', title: question.trim() };
  const hits = Object.entries(canvases).map(([id, c]) => {
    const has = (text: string) => { const t = words(text).map(stem); return want.filter(w => t.some(x => x === w || (w.length > 3 && x.startsWith(w)))).length; };
    return { id, n: has(c.title) * 2 + has(c.strand) * 2 + has(c.skill), all: has(`${c.title} ${c.strand} ${c.skill}`) === want.length };
  }).filter(h => h.all).sort((a, b) => b.n - a.n);
  return hits.length ? { kind: 'games', title: said.join(' '), games: hits.map(h => h.id) } : { kind: 'unknown', title: question.trim() };
}
