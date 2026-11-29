/**
 * The word library side of an open spoken answer (`sayAny.ts`): which library words a rule holds for, and what blocks a
 * rule no child could answer. Run where content is authored (the canvas gate, the canvas author), never in a lesson:
 * the examples are stored with the problem, so the lesson needs no library.
 */
import 'server-only';
import { knownByForGrade, lexWord, WORDS, isVowel, type KnownBy, type LexWord } from '../wordSpace/lexicon';
import { containsPhrase } from '../../components/live-activity/spokenKey';
import type { SayAnyRule } from './sayAny';

/** o in hot (AA) and o in dog (AO) are one short o at K. */
const norm = (p: string | undefined) => (p === 'AO' ? 'AA' : p);
const rime = (x: LexWord) => { const i = x.phones.findIndex(isVowel); return i < 0 ? '' : x.phones.slice(i).map(norm).join(' '); };
const soundAt = (x: LexWord, at: 'first' | 'last') => norm(at === 'first' ? x.phones[0] : x.phones[x.phones.length - 1]);

/** "K", "1", "2" from a grade as a spec writes it ("K", "Kindergarten", "grade 1"); K when none. */
const gradeOf = (grade?: string): string => {
  const g = String(grade ?? 'K').toLowerCase();
  return /^k|kinder/.test(g) ? 'K' : /1/.test(g) ? '1' : /2/.test(g) ? '2' : g ? '2' : 'K';
};

/** Does the rule hold for this library word? (The reference word itself never does.) */
export function sayAnyHolds(rule: SayAnyRule, x: LexWord): boolean {
  if (rule.type === 'kind') return x.category === rule.is;
  const ref = lexWord(rule.word);
  if (!ref || x.w === ref.w) return false;
  return rule.type === 'rhymes' ? !!rime(ref) && rime(x) === rime(ref) : soundAt(x, rule.at) === soundAt(ref, rule.at);
}

/** Library words a child of this grade knows that the rule holds for, other than any word the ask already says (a word
 *  the child just heard is an echo, not one they thought of). */
export function sayAnyExamplesFor(rule: SayAnyRule, heard: string, grade?: string, limit = 8): string[] {
  const known: ReadonlySet<KnownBy> = knownByForGrade(gradeOf(grade));
  const out: string[] = [];
  for (const x of WORDS) {
    if (out.length >= limit) break;
    if (!known.has(x.knownBy) || !/^[a-z]+$/.test(x.w) || containsPhrase(heard, x.w)) continue;
    if (sayAnyHolds(rule, x)) out.push(x.w);
  }
  return out;
}

/** What blocks a say-any rule, as sentences an author can act on. `wrong` are the misrules' words. */
export function sayAnyIssues(rule: SayAnyRule, examples: readonly string[], wrong: readonly string[] = []): string[] {
  const e: string[] = [];
  if (rule.type !== 'kind' && !lexWord(rule.word)) e.push(`"${rule.word}" is not in the word library, so code cannot tell which words ${rule.type === 'rhymes' ? 'rhyme with it' : 'share its sound'}: pick a common word`);
  else if (examples.length < 3) e.push(`only ${examples.length} library word(s) a child of this grade knows fit the rule: pick a more common ${rule.type === 'rhymes' ? 'rhyme' : rule.type === 'kind' ? 'kind' : 'sound'} so a child has real words to think of`);
  for (const w of wrong) {
    const x = lexWord(w);
    if (x && sayAnyHolds(rule, x)) e.push(`a misrule says "${w}", which fits the rule: a misrule is a word that does not`);
  }
  return e;
}
