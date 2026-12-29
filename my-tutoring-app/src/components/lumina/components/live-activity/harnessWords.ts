/**
 * Words a test harness may say where an activity has no code-owned answer (an open spoken answer the decisions model
 * judges by a rule, such as "any real word that rhymes with sun"). Empty in the app and in the journey sweep, so those
 * items stay undriven there; the pretend child (lab/PretendChild.tsx) loads the lexicon and fills it. Never a key.
 * Kept on globalThis: the lab and an activity's code can sit in different chunks, each with its own copy of a module.
 */
export type RhymeFinder = (word: string, used: readonly string[]) => string | null;

const slot = globalThis as { __luminaHarnessRhyme?: RhymeFinder | null };

export const setHarnessRhyme = (fn: RhymeFinder | null): void => { slot.__luminaHarnessRhyme = fn; };

export const harnessRhyme = (word: string, used: readonly string[]): string | null => slot.__luminaHarnessRhyme?.(word, used) ?? null;
