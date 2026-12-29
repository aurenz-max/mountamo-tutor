/**
 * Questions about a machine or animal we have drawn use its real parts. A generated question asked which part of an
 * excavator scoops dirt, with "Bucket", "Wheel" and "Seat": an excavator on tracks has no wheels, and because we have no
 * drawing of its seat the whole question fell back to emoji, a water bucket among them (12-29). The writer is told the real
 * parts, and code checks what it wrote.
 */
import type { MultipleChoiceProblemData } from '../../types';
import { partMeant, partName, partPicture } from '../../things/partPictures';
import { partQuestions } from '../../things/partQuestions';
import { drawnThing } from '../../things/things';
import { viewedThing } from '../../things/views';

const words = (thing: string) => thing.replace(/-/g, ' ');

/** What a writer is told about the drawn things its lesson is about (`thingsWithParts`), or ''. */
export const realPartsRule = (things: readonly { thing: string }[]): string => (things.length ? `
REAL PARTS: ${things.map(({ thing }) => `the ${words(thing)} has these parts: ${viewedThing(thing)?.views.parts?.labels.map(l => (l.tells ? `${l.name} (${l.tells})` : l.name)).join(', ')}`).join('; ')}.
Only the parts listed exist (an excavator with tracks has no wheels), and each goes by exactly its name here.` : '');

/** The same for a question: when one choice is a part, all are. */
export const realPartsChoiceRule = (things: readonly { thing: string }[]): string => (things.length ? `${realPartsRule(things)}
When any answer choice is a part, EVERY choice must be a different part from this list. This wins over any choices named above.
When the choices carry pictures, ask which part does a job, with parts as the choices; never ask what job a part does, because no picture shows a job.` : '');

type Question = Pick<MultipleChoiceProblemData, 'question' | 'options' | 'correctOptionId'>;
const partIn = (text: string, things: readonly string[]) => {
  const part = text.trim().split(/\s+/).length <= 3 ? partMeant(text, things) : null;
  return part?.sure ? partName(part.thing, part.part) : null;
};
/** A job with a part's stand-in for its picture: "Scoops dirt" 🪣 under "What does the bucket do?" shows a water bucket, and the answer. */
const standsForAPart = (o: { text: string; emoji?: string }, things: readonly string[]) => {
  const drawn = o.emoji && !partIn(o.text, things) ? drawnThing(o.emoji) : null;
  return !!drawn && !things.includes(drawn.id) && !!partIn(words(drawn.id), things);
};
/** "Which part does it not have?" needs a wrong part among its choices. */
const ASKS_FOR_A_WRONG_ONE = /\b(not|isn't|doesn't|does not|never|different|belongs?)\b/i;
const ABOUT_A_PART = /\b(parts?|pieces?)\b/i;

/** The choices that are not parts of the thing, in a question where they should be, or that picture a part by another thing. */
export function madeUpParts(q: Question, things: readonly string[]): string[] {
  if (!things.length || ASKS_FOR_A_WRONG_ONE.test(q.question)) return [];
  const jobs = q.options.filter(o => standsForAPart(o, things)).map(o => o.text);
  if (jobs.length) return jobs;
  const real = q.options.map(o => partIn(o.text, things));
  const key = q.options.findIndex(o => o.id === q.correctOptionId);
  // "What does the bucket dig?" may offer the arm beside dirt; it is about parts when it says so or its answer is one.
  if (!real.some(Boolean) || !(real[key] || ABOUT_A_PART.test(q.question))) return [];
  return q.options.filter((_, i) => !real[i]).map(o => o.text);
}

/**
 * A question the writer got wrong twice, put right in code: the made-up choices are taken out while two real ones stay, the
 * answer among them; else one of our own questions about the thing takes its place. Null when neither can be done.
 */
export function withRealParts<Q extends Question>(q: Q, things: readonly string[]): Q | null {
  const bad = new Set(madeUpParts(q, things)), left = q.options.filter(o => !bad.has(o.text));
  if (!bad.size) return q;
  if (left.length >= 2 && left.every(o => partIn(o.text, things)) && left.some(o => o.id === q.correctOptionId)) return { ...q, options: left };
  // The choices show the parts, so a question that sends the child to look inside the machine has nothing to look at.
  const ours = things.flatMap(partQuestions).filter(p => p.view === 'parts' && p.parts.every(part => partPicture(p.thing, part)));
  if (!ours.length) return null;
  const own = ours[Math.floor(Math.random() * ours.length)];
  const shown = own.parts.filter(p => p === own.answer || own.far.includes(p));
  const options = shown.map((text, i) => ({ id: String.fromCharCode(65 + i), text, emoji: partName(own.thing, text),
    distance: text === own.answer ? 'key' as const : 'far' as const }));
  return { ...q, question: own.ask, options, correctOptionId: options.find(o => o.text === own.answer)!.id,
    rationale: `The answer is the ${own.answer.toLowerCase()}.` } as Q;
}
