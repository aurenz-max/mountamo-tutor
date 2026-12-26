/**
 * Every problem a child was given, as one kind of row that a report, a rule or a model can read (the child agent's data
 * spec, USER 2026-12-22). Pure, and named after no model.
 *
 * Three ages of record give the same row:
 *   - a play game that saved its tries (`agent-canvas/problemTries.ts`): all of it is known;
 *   - a letter or word game from before that: its label is made from the letter or word it saved;
 *   - anything older, or another activity: the first answer kept in its review, labelled with its skill.
 * What an older record does not know is left out, never guessed. Nothing is written back.
 */
import type { PartTriesAttempt } from '@/lib/studentAnalyticsAPI';
import { aboutGame, aboutProblem, type Params } from './about';
import { isPlayGame, subskillsOf } from './curriculumLinks';

export interface SavedTry {
  /** When the activity ended, as saved. */
  at: string;
  /** The attempt it came from, so a claim can point at it. */
  attempt: string;
  /**
   * Ids from `about.ts`, then `skill:<subskill id>`: the lesson's own for a lesson, the linked one (`curriculumLinks.ts`)
   * for a play game. The subskill saved on an older play game was guessed from its wording, so it is not used.
   */
  about: string[];
  game: string;
  asked?: string;
  wanted?: string;
  gave?: string;
  /** `no`: the first answer was wrong. `in the end`: it finished right, and nobody can say whether the first pick was. */
  right: 'yes' | 'no' | 'in the end';
  how: 'said' | 'picked';
  helped: boolean;
  /** Choices on screen. With 2, half of all guesses are right. */
  outOf?: number;
  seconds?: number;
}

/** A canvas's problems, by its id. Undefined for a canvas that is gone. */
export type CanvasProblems = (canvasId: string) => ReadonlyArray<{ ask: string; params?: Params }> | undefined;

/** What a review says in place of the answer when the activity checks itself (`runtime/teachingEvaluation.ts`). */
const NO_KEY = 'Activity-checked response';

type Saved = PartTriesAttempt['tries'][number];

/** The label of a try that saved only its letter or word. */
function letterLabel(t: Saved): string[] {
  if (t.word) return [`word:${t.ask === 'spell' ? 'build' : 'read'}:${t.word.toLowerCase()}`];
  return t.letter ? [`letter:${t.ask === 'name' ? 'name' : 'sound'}:${t.letter}`] : [];
}

/** A right pick counts as the first one when a wrong one would have been seen, or no more was done than the play takes. */
const firstPickKnown = (t: Saved): boolean =>
  t.by === 'said' || !!t.letter || !!t.word || !!t.told || (!!t.needed && t.moves !== undefined && t.moves <= t.needed);

function fromResponses(a: PartTriesAttempt, canvas: CanvasProblems): Array<Omit<SavedTry, 'at' | 'attempt' | 'game'>> {
  const id = a.primitive_type === 'agent-canvas' ? a.game_id : undefined;
  const problems = id ? canvas(id) ?? [] : [];
  return (a.responses ?? []).map(r => {
    const same = problems.filter(p => p.ask === r.asked);
    const about = !id ? [`activity:${a.primitive_type ?? 'unknown'}`]
      : same.length === 1 ? aboutProblem(id, same[0].params) : aboutGame(id, same.length ? same : problems);
    // A play game that checks itself only ever sends the finished picture, so its `gave` is not what the child picked.
    const finishOnly = !!id && r.by !== 'said';
    return { about, ...(r.asked ? { asked: r.asked } : {}), ...(r.wanted && r.wanted !== NO_KEY ? { wanted: r.wanted } : {}), ...(r.gave && !finishOnly ? { gave: r.gave } : {}),
      right: !r.right ? 'no' : finishOnly ? 'in the end' : 'yes', how: r.by === 'said' ? 'said' : 'picked', helped: !!r.helped };
  });
}

export function savedTries(attempts: readonly PartTriesAttempt[], canvas: CanvasProblems = () => undefined): SavedTry[] {
  return attempts.flatMap((a): SavedTry[] => {
    const base = { at: a.at, attempt: a.id, game: a.game || a.primitive_type || 'An activity' };
    const play = isPlayGame(a);
    const skills = (about: readonly string[]) => (play ? Array.from(new Set(about.flatMap(subskillsOf))) : a.subskill_id ? [a.subskill_id] : []).map(id => `skill:${id}`);
    const rows = a.tries.length ? a.tries.map((t): Omit<SavedTry, 'at' | 'attempt' | 'game'> => {
      const gave = t.picked ?? t.gave;
      return { about: t.about ?? [...letterLabel(t), ...(a.game_id ? [`game:${a.game_id}`] : [])], ...(t.asked ? { asked: t.asked } : {}), ...(gave ? { gave } : {}),
        right: !t.right ? 'no' : firstPickKnown(t) ? 'yes' : 'in the end', how: t.by === 'said' ? 'said' : 'picked', helped: !!t.helped,
        ...(t.outOf ? { outOf: t.outOf } : {}), ...(t.seconds !== undefined ? { seconds: t.seconds } : {}) };
    }) : fromResponses(a, canvas);
    return rows.map(r => ({ ...base, ...r, about: [...r.about, ...skills(r.about)] }));
  });
}
