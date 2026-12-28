/**
 * The tutor-ready contract: what an activity does when the lesson director runs the session (doc "Tutor-ready activities:
 * a contract", 12-28; Chris: "the exhibits themselves are not wired for the new experience").
 *
 * 1. One frame at a time. When `directed`, the activity shows one thing at a time at full size (a picture, one question,
 *    one row), never its scrolling page; the next frame comes when the child has acted on this one.
 * 2. Real targets. What Pip asks the child to tap is a real button or part, and every tap shows that it landed.
 * 3. Exact lines. Under the director Pip says only exact lines: a note asking her to read or ask something is dropped
 *    (backend `director-dropped-note`). So a directed activity sends what she must say as `say`, written by code from
 *    the activity's own content, at most MAX_WORDS words, never naming the answer before the child has answered.
 * 4. The activity judges and records. Its own check decides right or miss, and its evaluation is the record; the director
 *    moves on when the activity reports done.
 *
 * Activities on the contract (2026-12-28): concept-card-grid, comparison-panel. Boss-mode activities speak their tasks
 * through `taskLine` and judge spoken answers through `directedSpokenAnswer.ts` already.
 */
import { MAX_WORDS } from './plan';

/** A line Pip can say in one go: whole sentences up to MAX_WORDS words, or the first MAX_WORDS words of the first. */
export function fitLine(...parts: (string | null | undefined)[]): string {
  const text = parts.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  const sentences = text.match(/[^.!?]+[.!?]+["')]*|[^.!?]+$/g)?.map(s => s.trim()).filter(Boolean) ?? [];
  const out: string[] = [];
  let count = 0;
  for (const s of sentences) {
    const n = s.split(' ').length;
    if (count + n > MAX_WORDS) break;
    out.push(s);
    count += n;
  }
  if (out.length) return out.join(' ');
  const words = text.split(' ').slice(0, MAX_WORDS).join(' ');
  return words ? `${words.replace(/[,;:]$/, '')}.` : '';
}

/** The content words of a phrase, for telling whether two phrases are about the same thing. */
export const contentWords = (text: string) =>
  new Set((text.toLowerCase().match(/[a-z]{3,}/g) ?? []).filter(w => !STOP.has(w)).map(w => w.replace(/(es|s)$/, '')));
const STOP = new Set(['the', 'and', 'its', 'has', 'have', 'with', 'for', 'one', 'can', 'are', 'was', 'that', 'this', 'from', 'into', 'out', 'very']);

/** A "which one?" check for a comparison: a feature of one item that the other item's features do not share. */
export interface WhichOne { ask: string; feature: string; answer: 1 | 2 }

/**
 * Checks a child answers by tapping one of two pictures, built in code from each item's own points: a point counts only
 * when it shares no content word with any point of the other item ("Moves on tracks" against "Wheels on ground"), so
 * each check has one right picture. At most two per item, alternating.
 */
export function whichOneChecks(item1: { points?: string[] }, item2: { points?: string[] }): WhichOne[] {
  const own = (mine: string[] = [], theirs: string[] = [], answer: 1 | 2): WhichOne[] => mine.flatMap(p => {
    const words = contentWords(p);
    if (!words.size || p.split(/\s+/).length > 8) return [];
    if (theirs.some(t => Array.from(contentWords(t)).some(w => words.has(w)))) return [];
    const feature = p.trim().replace(/[.!?]+$/, '');
    return [{ ask: `${feature}. Which one is that? Tap it!`, feature, answer }];
  }).slice(0, 2);
  const a = own(item1.points, item2.points, 1), b = own(item2.points, item1.points, 2);
  const out: WhichOne[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) { if (a[i]) out.push(a[i]); if (b[i]) out.push(b[i]); }
  return out;
}
