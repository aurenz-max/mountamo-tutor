/**
 * The lesson's activities as the director reads them: what each shows and teaches, in words, without its answer key.
 */
import type { DirectorActivity } from './plan';

/** Keys whose values give an answer away or are not words a child meets. */
const HIDDEN = /^(correct|answer|answers|solution|solutions|key|answerKey|isCorrect|expected|target|accepted|rubric|grading|evaluation|tutoring|tutor|tutorNotes|instanceId|id|ids|url|src|image|imageUrl|imageData|svg|style|color|colour|audio|seed)$/i;
const MAX_WORDS = 220;

/** The words of an activity's content, in reading order, trimmed to about 220 words. */
export function activityWords(data: unknown, max = MAX_WORDS): string {
  const out: string[] = [];
  let count = 0;
  const walk = (v: unknown, depth: number) => {
    if (count >= max || depth > 6 || v == null) return;
    if (typeof v === 'string') {
      const text = v.replace(/\s+/g, ' ').trim();
      // Words, not ids, data or links.
      if (!text || text.length > 600 || /^(https?:|data:|#|[\w-]+\.(png|jpe?g|svg|webp)$)/i.test(text) || !/[a-z]{2}/i.test(text) || /^[\w-]+$/.test(text) && text.includes('-')) return;
      const words = text.split(' ');
      out.push(words.slice(0, max - count).join(' '));
      count += words.length;
      return;
    }
    if (Array.isArray(v)) { for (const item of v) walk(item, depth + 1); return; }
    if (typeof v === 'object') {
      for (const [k, item] of Object.entries(v as Record<string, unknown>)) if (!HIDDEN.test(k)) walk(item, depth + 1);
    }
  };
  walk(data, 0);
  return out.join(' · ');
}

/** Keys that hold pictures, programs, looks or settings: nothing the child is asked. */
const NOT_A_TASK = /^(instanceId|ids?|url|src|image\w*|svg|html|program|code|style|colou?r|theme\w*|audio|seed|tutoring|tutor\w*|wordSpace|beta|supportTier|cumulativeLetters|newLetters|letterGroup|gradeLevel|description)$/i;
/** The activity's items with their answers, compact, for the check that it works on its objective (`beta/fits.ts`). Never for Pip. */
export function pieceTasks(data: unknown, max = 3000): string {
  const clean = (v: unknown, depth: number): unknown => {
    if (typeof v === 'string') return v.length > 300 || /^(data:|https?:)/.test(v) ? undefined : v;
    if (Array.isArray(v)) return depth > 6 ? undefined : v.slice(0, 20).map(x => clean(x, depth + 1)).filter(x => x !== undefined);
    if (v && typeof v === 'object') return depth > 6 ? undefined : Object.fromEntries(Object.entries(v as Record<string, unknown>).flatMap(([k, x]) => {
      const c = NOT_A_TASK.test(k) ? undefined : clean(x, depth + 1);
      return c === undefined || c === null || (Array.isArray(c) && !c.length) ? [] : [[k, c]];
    }));
    return v;
  };
  return JSON.stringify(clean(data ?? {}, 0)).slice(0, max);
}

/** Problems in one activity of the beta: it is one piece of a lesson, not a whole practice set. */
export const PIECE_ITEMS = 5;
/**
 * An activity's own problems, cut to a piece: the first, the last and an even spread between them, so a set that climbs from 5 to 10 still
 * does. Seven boards of stars to count, one after another, was most of a five-minute lesson (2026-12-29).
 */
export function onePiece<T>(data: T): T {
  const all = (data as { challenges?: unknown } | null)?.challenges;
  if (!Array.isArray(all) || all.length <= PIECE_ITEMS) return data;
  const step = (all.length - 1) / (PIECE_ITEMS - 1);
  return { ...data, challenges: Array.from({ length: PIECE_ITEMS }, (_, i) => all[Math.round(i * step)]) };
}

const NAMES_A_THING = /^(name|word|label|text|options?|choices?|pics?|pictures?|cards?|items?|words|answer|target|correct\w*)$/i;
/**
 * The things an activity asks the child to find or choose, by name: its short words that its own asks do not say. A teaching line that
 * lists them gives the check away ("sock and snake start with s, too", before "Which picture starts like sun?", 2026-12-28).
 */
export function findables(data: unknown): string[] {
  const names = new Set<string>(), said: string[] = [];
  const walk = (v: unknown, key: string, depth: number) => {
    if (depth > 7 || v == null) return;
    if (typeof v === 'string') {
      const text = v.trim();
      if (/^[a-z][a-z' -]{2,24}$/i.test(text) && text.split(' ').length <= 2) { if (NAMES_A_THING.test(key)) names.add(text.toLowerCase()); }
      else if (/^(ask|prompt|question|task|instruction\w*|sentence)$/i.test(key)) said.push(text.toLowerCase());
    } else if (Array.isArray(v)) v.forEach(x => walk(x, key, depth + 1));
    else if (typeof v === 'object') Object.entries(v as Record<string, unknown>).forEach(([k, x]) => { if (!NOT_A_TASK.test(k)) walk(x, k, depth + 1); });
  };
  walk(data, '', 0);
  return Array.from(names).filter(n => !said.some(s => new RegExp(`\\b${n}\\b`).test(s))).slice(0, 30);
}

export interface LessonSection { instanceId: string; componentId: string; title?: string; data?: unknown }

/** The director's view of the lesson's sections. `hasTask` says whether a kind has a task of its own (it can be checked). */
export function directorActivities(sections: LessonSection[], hasTask: (kind: string) => boolean): DirectorActivity[] {
  return sections.map(s => {
    const data = (s.data ?? {}) as Record<string, unknown>;
    const title = String(s.title || data.title || s.componentId);
    // The opening's "I wonder" cards are its task: the child taps the one they wonder about, and the lesson goes there.
    const wonders = s.componentId === 'curator-brief' && Array.isArray(data.wonders) && data.wonders.length > 0;
    return { id: s.instanceId, kind: s.componentId, title, content: activityWords(data), task: wonders || hasTask(s.componentId) };
  });
}
