/**
 * What Pip says the moment an activity finds an answer right or wrong, under the lesson director. Ours, not a model's: the
 * child hears it at once, on every answer, in every activity (Chris, 2026-12-28: "while I was doing the canvas and got it
 * right, she did not praise me").
 */
const PRAISES = ['Yes! You got it!', 'That\'s right! Great job!', 'Yes! Nice work!', 'You did it! That\'s right!', 'Yes, that\'s it! Way to go!', 'Yes! You really looked closely!'];
const TRY_AGAINS = ['Not quite. Have another look!', 'Hmm, not that one. Try again!', 'Not yet. Look closely and try again!'];

const turn = { praise: 0, again: 0 };
/** The next one round the list, so two in a row are never the same. */
export const praiseLine = (): string => PRAISES[turn.praise++ % PRAISES.length];
export const tryAgainLine = (): string => TRY_AGAINS[turn.again++ % TRY_AGAINS.length];

/**
 * What an activity's note says about the child's answer: right, not right, or no answer in it. The tags are the ones the
 * catalog's activities send; the sentence is the shared workspace's.
 */
export function noteVerdict(note: string): boolean | null {
  const tag = note.match(/^\s*\[([A-Z0-9_]+)\]/)?.[1] ?? '';
  if (/INCORRECT|INCOMPLETE|_RETRY$|NO_IMPROVEMENT|OUT_OF_FUEL|_STRIKE$/.test(tag) || /The board checked it: not right/.test(note)) return false;
  if (/(^|_)CORRECT$|_SOLVED$|CONSTRAINTS_MET|HAZARD_FOUND|ROUND_COMPLETE$|CHALLENGE_COMPLETE$/.test(tag) || /The board checked it: right/.test(note)) return true;
  if (/(^|_)(RESULT|ANSWERED)$/.test(tag)) return /\b(incorrect|not right|wrong|missed|not correct)\b/i.test(note) ? false : /\b(correct|right|solved)\b/i.test(note) ? true : null;
  return null;
}

/** The words of a scripted cue ("[ST_ITEM] Say exactly: "..."", the old spoken packs): code wrote them, so no model rewrites them. */
export const exactWords = (note: string): string | null => note.match(/^\s*\[[A-Z0-9_]+\]\s*Say exactly: "([^"]+)"/)?.[1]?.trim() || null;
