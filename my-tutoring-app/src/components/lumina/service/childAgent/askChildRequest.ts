/**
 * What the browser sends the child agent: the question, and this child's records as fetched under the signed-in family.
 * No name, no id. Shared by the browser (`askTheAgent.ts`) and the route, which checks it before anything runs.
 */
import type { PlayNote } from '../manifest/preschool-play/playNotes';
import type { SavedTry } from '../tries/savedTries';

export interface AskChildRequest {
  question: string;
  /** The child's date today, YYYY-MM-DD. */
  today: string;
  /** The browser's time zone, so each try gets the child's own date. */
  zone?: string;
  tries: SavedTry[];
  notes: PlayNote[];
}

export const MAX_QUESTION = 200;
export const MAX_TRIES = 3000;
export const MAX_NOTES = 60;

const isStr = (v: unknown, max = 400) => typeof v === 'string' && v.length <= max;
const isTry = (t: unknown): t is SavedTry => {
  const o = t as Partial<SavedTry> | null;
  return !!o && isStr(o.at, 40) && isStr(o.attempt, 120) && isStr(o.game, 200) && Array.isArray(o.about) && o.about.length <= 40 && o.about.every(l => isStr(l, 200))
    && (o.right === 'yes' || o.right === 'no' || o.right === 'in the end') && (o.how === 'said' || o.how === 'picked') && typeof o.helped === 'boolean'
    && [o.asked, o.wanted, o.gave].every(x => x === undefined || isStr(x, 600));
};
const isNote = (n: unknown): n is PlayNote => {
  const o = n as Partial<PlayNote> | null;
  return !!o && isStr(o.id, 120) && isStr(o.title, 200) && isStr(o.on, 20) && isStr(o.startedAt, 40) && Array.isArray(o.games) && o.games.length <= 40
    && o.games.every(g => !!g && isStr(g.id, 120) && typeof g.of === 'number' && typeof g.solved === 'number' && Array.isArray(g.picks));
};

export function validAskRequest(body: unknown): body is AskChildRequest {
  const o = body as Partial<AskChildRequest> | null;
  return !!o && isStr(o.question, MAX_QUESTION) && !!o.question!.trim() && isStr(o.today, 10) && /^\d{4}-\d\d-\d\d$/.test(o.today!)
    && (o.zone === undefined || isStr(o.zone, 60)) && Array.isArray(o.tries) && o.tries.length <= MAX_TRIES && o.tries.every(isTry)
    && Array.isArray(o.notes) && o.notes.length <= MAX_NOTES && o.notes.every(isNote);
}
