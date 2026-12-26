/** What play shows about a published subskill, beside its mastery and never part of it (`curriculumLinks.ts`). */
import type { PartTriesAttempt } from '@/lib/studentAnalyticsAPI';
import { NEW_LETTERS } from '../literacy/letterGroups';
import { answerLetters } from '../progressAnswer/answer';
import { readTries, type Skill } from '../progressAnswer/tries';
import { isLinked, isPlayGame } from './curriculumLinks';
import { savedTries } from './savedTries';
import { LETTER_GROUP } from './subskillIds';

/** What a letter subskill asks of its letters, for the letter by letter answer. */
function lettersAsked(subskillId: string): { letters: string[]; skills: Skill[] } | null {
  for (const asks of ['name', 'sound'] as const) {
    const g = (LETTER_GROUP[asks] as readonly string[]).indexOf(subskillId);
    if (g >= 0) return { letters: NEW_LETTERS[g + 1].map(l => l[0]), skills: asks === 'name' ? ['capital', 'small'] : ['sound'] };
  }
  return null;
}

const MOST_GAMES = 4;
const dayWords = (iso: string) => new Date(/Z|[+-]\d\d:\d\d$/.test(iso) ? iso : `${iso}Z`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

/**
 * What play shows about a subskill, in lines for the grown-up. Letter names and sounds are answered letter by letter, by
 * the same rules as "How is she doing with...?". Any other is one line for each game: how many were right at the first
 * try, out of those where the first try is known. `[]` when play has not asked.
 */
export function playEvidence(subskillId: string, attempts: readonly PartTriesAttempt[]): string[] {
  if (!isLinked(subskillId)) return [];
  const games = attempts.filter(isPlayGame), ask = lettersAsked(subskillId);
  if (ask) {
    const { knows, mixesUp, learning } = answerLetters(ask.letters, ask.skills, readTries(games));
    return [...knows, ...mixesUp, ...learning].map(c => c.text);
  }
  const by = new Map<string, { right: number; known: number; all: number; last: string }>();
  for (const t of savedTries(games)) {
    if (t.helped || !t.about.includes(`skill:${subskillId}`)) continue;
    const g = by.get(t.game) ?? { right: 0, known: 0, all: 0, last: t.at };
    by.set(t.game, { right: g.right + (t.right === 'yes' ? 1 : 0), known: g.known + (t.right === 'in the end' ? 0 : 1), all: g.all + 1, last: t.at > g.last ? t.at : g.last });
  }
  return Array.from(by).sort((a, b) => b[1].last.localeCompare(a[1].last)).slice(0, MOST_GAMES).map(([game, g]) =>
    `${game}: ${g.known ? `${g.right} of ${g.known} right first time` : `${g.all} finished, first try not known`}, last played ${dayWords(g.last)}.`);
}
