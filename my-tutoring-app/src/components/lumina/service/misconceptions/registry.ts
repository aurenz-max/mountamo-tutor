/**
 * Misconception registry: the named misconceptions the diagnoser may pick
 * from for one published subskill. Pure data and lookup, no model call.
 *
 * Read on the server by the distiller (evaluation/diagnosis/
 * distillMisconception.ts). A subskill with no entry returns [] and its
 * diagnosis is free text, as before the registry existed.
 */
import { LITERACY_MISCONCEPTIONS } from './literacyMisconceptions';
import { MATH_MISCONCEPTIONS } from './mathMisconceptions';
import { SCIENCE_MISCONCEPTIONS } from './scienceMisconceptions';
import { LITERACY_SCOPES } from './scopes/literacy';
import { MATH_SCOPES } from './scopes/math';
import { SCIENCE_SCOPES } from './scopes/science';
import type { KnownMisconception, MisconceptionScope } from './types';

export type { KnownMisconception, MisconceptionScope };

// Each subject owns its catalogue file and its scopes/ index; this file only joins them.
export const ALL_MISCONCEPTIONS: readonly KnownMisconception[] =
  [...MATH_MISCONCEPTIONS, ...SCIENCE_MISCONCEPTIONS, ...LITERACY_MISCONCEPTIONS];

export const MISCONCEPTIONS: ReadonlyMap<string, KnownMisconception> =
  new Map(ALL_MISCONCEPTIONS.map(m => [m.id, m]));

export const MISCONCEPTION_SCOPES: readonly MisconceptionScope[] =
  [...MATH_SCOPES, ...SCIENCE_SCOPES, ...LITERACY_SCOPES];

/** 'Grade 1', '1st', 'G1', '1' -> '1'; 'Kindergarten', 'K', 'GK' -> 'K'. */
export function gradeKey(grade: string | undefined | null): string | null {
  if (!grade) return null;
  const digit = /\d/.exec(grade);
  if (digit) return digit[0];
  return /^\s*g?k/i.test(grade) ? 'K' : null;
}

const subjectKey = (subject: string) => subject.trim().toUpperCase().replace(/[^A-Z]+/g, '_');

/**
 * The named misconceptions for a subskill. Subskill ids repeat across grades,
 * so a grade is required. A subject, when given, must match the scope's.
 */
export function knownMisconceptions(scope: {
  subject?: string | null;
  grade?: string | null;
  subskillId?: string | null;
}): KnownMisconception[] {
  const grade = gradeKey(scope.grade);
  if (!grade || !scope.subskillId) return [];
  const subject = scope.subject ? subjectKey(scope.subject) : null;
  for (const s of MISCONCEPTION_SCOPES) {
    if (s.grade !== grade) continue;
    if (subject && subject !== s.subject && !s.subject.startsWith(subject)) continue;
    const ids = s.bySubskill[scope.subskillId];
    if (ids) return ids.map(id => MISCONCEPTIONS.get(id)).filter((m): m is KnownMisconception => !!m);
  }
  return [];
}
