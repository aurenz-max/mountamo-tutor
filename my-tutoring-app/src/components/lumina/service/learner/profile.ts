/**
 * The learner profile: what one child can do, worked out once at lesson start from records we already keep, so every part of a
 * lesson builds from the same facts instead of guessing again from the grade (Chris, 2026-12-29: "the student profile AI ->
 * manifest capability ... otherwise we are fixing these 1 prompt at a time"). Plan:
 * https://claude.ai/artifact/W8WM5cRRcPTTS6pWxiRB1U
 *
 * Three sources, and which one wins:
 *   grade        the default: toddler, preschool and kindergarten do not read yet, grade 1 knows some letters, grade 2 and up read.
 *   evidence     below grade 2 only. The letter tallies of the "My activity" page (letter sounds counted from printed words read
 *                aloud) set the level when the child has any; otherwise curriculum mastery of the phonics and reading foundations
 *                units can lift the level to "letters", never higher: a skill marked mastered may be the learner model's
 *                inference from related skills, not proof the child reads.
 *   parent       a grown-up's setting for this child wins over both (the child's form under "Who's playing?", saved with the child).
 * What may be printed comes from the letter tallies alone, by the page's own rule (`cellState`): a letter is printable when the
 * page shows it green. A letter with fewer than three reads counted is "seen": not known yet, whatever its score.
 *
 * Pure: no model writes it, nothing is saved. Tests use made-up children.
 */
import { cellState, type CellState } from '../componentMastery/letterState';

export type Reads = 'not yet' | 'letters' | 'some words' | 'reads';
export const READS: readonly Reads[] = ['not yet', 'letters', 'some words', 'reads'];
export type ReadsFrom = 'grade' | 'letters' | 'curriculum' | 'parent';

export interface LearnerProfile {
  reads: Reads;
  readsFrom: ReadsFrom;
  /** Letters the page shows green: the only print a child below "reads" is shown. */
  printable: string[];
  /** Letters with too few reads counted to say; lessons draw them first so they get more. */
  seen: string[];
  /** Where each fact came from, in plain words. */
  because: string[];
}

/** A grown-up's setting for this child (`Child.reads`, set in the child's form). */
export interface ParentSetting { reads?: Reads }

export interface LearnerInputs {
  /** The lesson's grade, in any of its spellings ("kindergarten", "K", "Grade 1", "preschool"). */
  grade: string;
  /** The `letter_sound` tallies (`component_mastery`), by id ("a/AE"). */
  letterSounds?: Record<string, { attempts: number; correct: number }> | null;
  /** Curriculum mastery over the phonics and reading foundations units at the child's grade. */
  reading?: { mastered: number; total: number } | null;
  parent?: ParentSetting | null;
}

const VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);
/** Counted reads with none of them secure enough: the tallies say "not yet" rather than nothing. */
const ENOUGH_TO_SAY_NOT_YET = 10;

/** The grade's default. Unknown or missing grades count as not reading: a reader read to loses little, a non-reader shown print is stuck. */
export function gradeReads(grade: string): Reads {
  const g = (grade ?? '').trim().toLowerCase();
  const n = g.match(/(?:^|grade\s*|\b)(\d{1,2})(?:st|nd|rd|th)?\b/)?.[1];
  if (n) return Number(n) >= 2 ? 'reads' : 'letters';
  if (/\b(first|1st)\b/.test(g)) return 'letters';
  if (/\b(second|third|fourth|fifth|sixth|elementary|middle|high)\b/.test(g)) return 'reads';
  return 'not yet';
}

/** Each letter's tally, its single-letter sounds added together ("o/AA" and "o/AO" are both o). */
function letterTallies(sounds: NonNullable<LearnerInputs['letterSounds']>): Map<string, { attempts: number; correct: number }> {
  const by = new Map<string, { attempts: number; correct: number }>();
  for (const [id, t] of Object.entries(sounds)) {
    const letters = id.split('/')[0]?.toLowerCase() ?? '';
    if (!/^[a-z]$/.test(letters) || !t || !(t.attempts > 0)) continue;
    const at = by.get(letters) ?? { attempts: 0, correct: 0 };
    by.set(letters, { attempts: at.attempts + t.attempts, correct: at.correct + Math.min(t.correct, t.attempts) });
  }
  return by;
}

export function buildLearnerProfile(input: LearnerInputs): LearnerProfile {
  const byGrade = gradeReads(input.grade);
  const tallies = letterTallies(input.letterSounds ?? {});
  const states = new Map<string, CellState>(Array.from(tallies, ([l, t]) => [l, cellState(t)]));
  const printable = Array.from(states).filter(([, s]) => s === 'secure').map(([l]) => l).sort();
  const seen = Array.from(states).filter(([, s]) => s === 'seen').map(([l]) => l).sort();
  const counted = Array.from(tallies.values()).reduce((n, t) => n + t.attempts, 0);
  const because: string[] = [`Grade "${input.grade || 'unknown'}": ${byGrade}.`];
  if (tallies.size) because.push(`Letter sounds: ${printable.length ? `${printable.join(', ')} secure` : 'none secure yet'}${seen.length ? `; ${seen.join(', ')} seen fewer than 3 times` : ''} (${counted} reads counted).`);
  if (input.reading?.total) because.push(`Curriculum: ${input.reading.mastered} of ${input.reading.total} phonics and reading foundations skills mastered.`);

  const done = (reads: Reads, readsFrom: ReadsFrom): LearnerProfile => ({ reads, readsFrom, printable, seen, because });
  if (input.parent?.reads && READS.includes(input.parent.reads)) {
    because.push(`A grown-up set: ${input.parent.reads}.`);
    return done(input.parent.reads, 'parent');
  }
  if (byGrade === 'reads') return done('reads', 'grade');

  const vowels = printable.filter(l => VOWELS.has(l)).length, consonants = printable.length - vowels;
  const fromLetters: Reads | null = vowels >= 1 && consonants >= 2 ? 'some words' : printable.length ? 'letters'
    : counted >= ENOUGH_TO_SAY_NOT_YET ? 'not yet' : null;
  if (fromLetters) return done(fromLetters, 'letters');
  if (input.reading && input.reading.mastered > 0) return done('letters', 'curriculum');
  return done(byGrade, 'grade');
}

/** Whether this child can read `text` alone. Below "some words" only a single green letter; at "some words" words made only of green letters. */
export function canPrint(p: Pick<LearnerProfile, 'reads' | 'printable'>, text: string): boolean {
  if (p.reads === 'reads') return true;
  const words = text.toLowerCase().match(/[a-z]+/g) ?? [];
  if (!words.length) return true;
  const green = new Set(p.printable);
  if (p.reads !== 'some words') return words.length === 1 && words[0].length === 1 && green.has(words[0]);
  return words.every(w => Array.from(w).every(c => green.has(c)));
}

/** The profile as one line for a prompt: the only way a prompt learns about the child's reading. */
export function childLine(p: LearnerProfile): string {
  if (p.reads === 'reads') return 'This child reads.';
  const can = p.printable.length ? ` Letters they can read alone: ${p.printable.join(', ')}.` : '';
  const head = p.reads === 'some words' ? 'This child reads only short words made of the letters below.' : 'This child cannot read yet.';
  return `${head}${can} Every word they must act on is said aloud or shown as a picture, and nothing tells them to read.`;
}
