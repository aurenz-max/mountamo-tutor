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
