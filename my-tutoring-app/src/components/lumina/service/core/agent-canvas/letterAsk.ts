/**
 * What a Letter Friends problem asks about: one letter, by its name or its sound (`params.ask`, `params.target`; the
 * program is shared by the letter-name and letter-sound canvases, `qa/canvas/programs`). Pure, and read by the lesson
 * builder and the canvas host.
 */
export interface LetterAsk {
  ask: 'name' | 'sound';
  /** As printed: `S` and `s` are two letters to name. A sound is asked of the small one. */
  letter: string;
}

type Params = Record<string, unknown> | undefined;
const isLetter = (v: unknown): v is string => typeof v === 'string' && /^[a-z]$/i.test(v);

/** The one letter a problem is about, or null: another program, a word, or several letters. */
export function letterAsk(params: Params): LetterAsk | null {
  if (!params || (params.mode !== 'say' && params.mode !== 'find') || !isLetter(params.target)) return null;
  if (params.ask === 'name') return { ask: 'name', letter: params.target };
  return params.ask === 'sound' ? { ask: 'sound', letter: params.target.toLowerCase() } : null;
}

/**
 * Whether the child has to know the letter to answer. Not when the ask says the sound (`told`), the letter to match is
 * on a card (`show`), a help is on screen (`key`, `strip`), or a picture is asked about and no letter is shown (`of`).
 */
export const asksFromMemory = (params: Params): boolean =>
  !!letterAsk(params) && !['told', 'show', 'key', 'strip', 'of'].some(help => params![help]);

/** What `#shell-1` or `#post-2` holds: a letter, or `name s` / `sound s` when a shell says the other thing about one. */
export function letterPicked(params: Params, id: string | null | undefined): string | undefined {
  const asked = letterAsk(params), hit = /^(shell|post)-(\d)$/.exec(id ?? '');
  if (!asked || !hit) return undefined;
  const list = params![hit[1] === 'shell' ? 'shells' : 'cards'];
  const v = Array.isArray(list) ? list[Number(hit[2])] as unknown : undefined;
  const upper = asked.letter === asked.letter.toUpperCase();
  // A shell says a name, which has no case: it is heard as the letter on the board is printed. A signpost prints its own.
  if (isLetter(v)) return asked.ask === 'sound' ? v.toLowerCase() : hit[1] === 'post' ? v : upper ? v.toUpperCase() : v.toLowerCase();
  if (!v || typeof v !== 'object') return undefined;
  const { name, sound } = v as { name?: unknown; sound?: unknown };
  const says = isLetter(name) ? 'name' : isLetter(sound) ? 'sound' : undefined;
  if (!says) return undefined;
  const letter = String(name ?? sound);
  return says === asked.ask ? (says === 'name' && upper ? letter.toUpperCase() : letter.toLowerCase()) : `${says} ${letter.toLowerCase()}`;
}

/** A canvas whose every problem is about one letter. Each problem is its own letter, so none may be left out. */
export const oneLetterEach = (problems: ReadonlyArray<{ params?: Record<string, unknown> }>): boolean =>
  problems.length > 0 && problems.every(p => letterAsk(p.params));

// ── The other reading games: letter hunts, one letter on the word mat, whole words built, and words read ────────────

/** What one problem asks of letters or a word. `letter` or `word` is set, never both. */
export interface PartAsk {
  /** Name a letter, match a letter and its sound, read a printed word, or build a word from letters. */
  ask: 'name' | 'sound' | 'read' | 'spell';
  letter?: string;
  word?: string;
  /** The problem lets the child hear each letter's sound first (`dots`, a sound train), so the word is joined, not decoded. */
  sounded?: true;
}

const isWord = (v: unknown): v is string => typeof v === 'string' && /^[a-z]+$/i.test(v);

/** The word mat (`want`, `letters`, `frame`): one empty place asks for that letter's sound, all empty asks for the word. */
function matAsk(params: Record<string, unknown>): (PartAsk & { place?: number }) | null {
  const pictures = (params.want as { pictures?: unknown } | undefined)?.pictures, frame = params.frame;
  if (!Array.isArray(pictures) || pictures.length !== 1 || !isWord(pictures[0]) || typeof frame !== 'string' || params.start) return null;
  const word = pictures[0].toLowerCase(), empty = frame.split('_').length - 1;
  if (frame !== '_' && frame.length !== word.length) return null;
  if (empty === 1) return { ask: 'sound', letter: word[frame.indexOf('_')], place: frame.indexOf('_') };
  return empty === word.length ? { ask: 'spell', word } : null;
}

/** What a problem asks, for every program this file can read; null for any other. */
export function partAsk(params: Params): PartAsk | null {
  if (!params) return null;
  const letter = letterAsk(params);
  if (letter) return letter;
  if (params.ask === 'word' && (params.mode === 'say' || params.mode === 'find') && isWord(params.target)) {
    return { ask: 'read', word: params.target.toLowerCase(), ...(params.dots ? { sounded: true as const } : {}) };
  }
  if (Array.isArray(params.blocks) && isLetter(params.target)) return { ask: 'name', letter: params.target };
  if (isWord(params.text) && Array.isArray(params.pics)) return { ask: 'read', word: params.text.toLowerCase(), ...(params.dots ? { sounded: true as const } : {}) };
  if (params.read === true && isWord(params.word) && Array.isArray(params.cars)) return { ask: 'read', word: params.word.toLowerCase(), sounded: true };
  const mat = matAsk(params);
  return mat && { ask: mat.ask, ...(mat.letter ? { letter: mat.letter } : { word: mat.word }) };
}

/** Whether the child has to know it to answer: the answer is not in the ask or on the screen beside it. */
export const asksUnaided = (params: Params): boolean => !!partAsk(params) && !['told', 'show', 'key', 'strip', 'of'].some(help => params![help]);

/** What a wrong pick chose, in the ask's own terms: a letter for a letter, a word for a word. Undefined for a right one. */
export function partPicked(params: Params, id: string | null | undefined, scene: unknown): string | undefined {
  const asked = partAsk(params);
  if (!asked) return undefined;
  if (letterAsk(params)) { const l = letterPicked(params, id); return l === asked.letter ? undefined : l; }
  const [, kind, key] = /^(shell|post|block|pic|bin)-(\w+)$/.exec(id ?? '') ?? [];
  const at = (list: unknown) => (Array.isArray(list) ? list[Number(key)] as unknown : undefined);
  const facts = (scene ?? {}) as Record<string, unknown>;
  let v: unknown;
  if (kind === 'shell') v = at(params!.shells);
  else if (kind === 'post') v = at(params!.cards);
  else if (kind === 'block') v = (at(params!.blocks) as { ch?: unknown } | undefined)?.ch;
  else if (kind === 'bin') v = asked.letter && key;
  else if (kind === 'pic' && params!.cars) v = (at(params!.pics) as unknown[] | undefined)?.[0];
  else if (id === 'tag') v = facts.tagIsOn;
  else if (asked.ask === 'spell') v = wordOnMat(facts);
  if (!isWord(v)) return undefined;
  const picked = asked.word || asked.ask === 'sound' ? v.toLowerCase() : v;
  return picked === (asked.word ?? asked.letter) || (asked.letter && picked.length !== 1) ? undefined : picked;
}

/** The word on a full mat ("b a t" -> bat), or undefined while a place is empty. */
function wordOnMat(facts: Record<string, unknown>): string | undefined {
  const mat = typeof facts.onTheMat === 'string' ? facts.onTheMat.replace(/ /g, '') : '';
  return /^[a-z]+$/i.test(mat) ? mat : undefined;
}

/**
 * Whether a move is judged by what it picked and not by the canvas's own right play: a letter hunt has several right
 * blocks, and a built word is wrong only once the mat is full.
 */
export const judgedByPick = (params: Params): 'tap' | 'scene' | null => {
  const asked = partAsk(params);
  return !asked ? null : Array.isArray(params!.blocks) ? 'tap' : asked.ask === 'spell' ? 'scene' : null;
};
