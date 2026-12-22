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
  if (isLetter(v)) return asked.ask === 'sound' ? v.toLowerCase() : v;
  if (!v || typeof v !== 'object') return undefined;
  const { name, sound } = v as { name?: unknown; sound?: unknown };
  const says = isLetter(name) ? 'name' : isLetter(sound) ? 'sound' : undefined;
  if (!says) return undefined;
  const letter = String(name ?? sound);
  return says === asked.ask ? (says === 'sound' ? letter.toLowerCase() : letter) : `${says} ${letter.toLowerCase()}`;
}

/** A canvas whose every problem is about one letter. Each problem is its own letter, so none may be left out. */
export const oneLetterEach = (problems: ReadonlyArray<{ params?: Record<string, unknown> }>): boolean =>
  problems.length > 0 && problems.every(p => letterAsk(p.params));
