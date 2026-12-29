/**
 * Pip is the tutor. A story whose character is also called Pip had her say "Pip sees a shell" about someone else, and the child
 * "tapped Pip" (story retell lesson, 2026-12-29). Every generated story passes through here before it is read.
 */
const INSTEAD = ['Max', 'Nora', 'Leo', 'Ruby'];

/** The model's story JSON, with a character called Pip given a name nobody else in it has. */
export function withoutTutorName(json: string): string {
  if (!/\bPip\b/.test(json)) return json;
  const name = INSTEAD.find(n => !new RegExp(`\\b${n}\\b`, 'i').test(json)) ?? 'Otis';
  return json.replace(/\bPip\b/g, name);
}
