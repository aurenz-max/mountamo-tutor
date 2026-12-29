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

/**
 * What the child said, for a tutor who writes Pip's reply. A hissed "sss" is written down as "S.", so a lone letter is one of two
 * things and the transcript cannot tell which ("You named the letter S!" to a child who made the sound, 2026-12-28).
 */
export function asHeard(text: string): string {
  const letters = text.match(/[a-z]+/gi) ?? [];
  if (!letters.length || letters.some(l => !/^([a-z])\1*$/i.test(l) || l.toLowerCase() !== l[0].toLowerCase().repeat(l.length)) || new Set(letters.map(l => l[0].toLowerCase())).size !== 1) return text;
  if (/^(i|a)\.?$/i.test(text.trim())) return text;
  const l = text.match(/[a-z]/i)![0].toUpperCase();
  return /listened to/.test(text) ? text : `${text} (one held sound or one letter, the transcript cannot tell which: it may be the sound the letter ${l} makes, or its name. Never say that they named the letter or that they made the sound)`;
}

/**
 * The words a child asked to hear by tapping (every activity's "Say only this, once: ..."), or null when the text asks for none.
 * Pip says them as they are: no model rewrites them and none is left out.
 */
export function hearLine(request: string): string | null {
  const ask = /\b(?:Say|Read) (?:only|ONLY)\b/.exec(request);
  const said = ask ? request.slice(ask.index) : /\bSay the word "[^"]+" once, very slowly/.exec(request)?.[0];
  if (!said) return null;
  // The line itself can hold quotes (Which starts like "sun"?): it runs to the last quote before the rules that may follow it.
  const line = /^(?:Say|Read) (?:only|ONLY)\b[^":]*: "([\s\S]+?)"(?=\s*$|[.;]?\s*$|\s+[A-Z(\[])/.exec(said)?.[1] ?? /^(?:Say|Read) only (?:that|its|this|the) \w+, once: (.+?)\.?\s*$/.exec(said)?.[1]
    ?? /^Say only the name of the letter ([A-Z])\b/.exec(said)?.[1] ?? /^Say (?:only )?the \w+ "([^"]+)"/.exec(said)?.[1];
  return line?.replace(/^"|"$/g, '').trim() || null;
}
