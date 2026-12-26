/** Knowledge-check questions about a picture of the lesson's thing, built by code from `things/partQuestions.ts`. */
import type { MultipleChoiceProblemData } from '../../types';
import { askableThingIn, partQuestions, type PartQuestion } from '../../things/partQuestions';
import type { BloomsTier } from './generate-knowledge-check';
import type { KcTier } from './knowledgeCheckTier';

/** An objective the parts are evidence for. "Count the excavators" and "compare two excavators" are not. */
const ABOUT_PARTS = /\b(parts?|works?|working|digs?|digging|lifts?|scoops?|moves?|inside|engine|hydraulics?|bucket|boom|cab|tracks|jobs?|body|bodies|fly|flies|flying|swims?|swimming|eats?|eating|grows?|growing)\b/i;
const NOT_PARTS = /\b(counts?|counting|how many|add|subtract|compare|order|sequence|steps?|spell|rhymes?|letters?|sounds?|stor(y|ies)|history|safe(ty|ly)?)\b/i;

/** A topic that is only the thing's name: "Excavators". */
const justNames = (text: string) => text.trim().split(/\s+/).length <= 2;

const shuffled = <T,>(xs: readonly T[]): T[] => {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
};

export function partPictureProblem(q: PartQuestion, gradeLevel: string, id: string): MultipleChoiceProblemData {
  // Letters go to the parts in a new order each time, so the key is not always the same letter.
  const options = shuffled(q.parts).map((text, i) => ({ id: String.fromCharCode(65 + i), text,
    distance: text === q.answer ? 'key' as const : q.far.includes(text) ? 'far' as const : 'near' as const }));
  return {
    type: 'multiple_choice', id, difficulty: 'easy', gradeLevel, question: q.ask, options,
    correctOptionId: options.find(o => o.text === q.answer)!.id,
    visual: { type: 'part-picture', data: { thing: q.thing, view: q.view } },
    rationale: `The answer is the ${q.answer.toLowerCase()}.`, teachingNote: '', successCriteria: [`Find a part of the ${q.thing.replace(/-/g, ' ')} by what it does`],
  };
}

/**
 * The picture question for each text (a lesson's objectives, or its topic), or null where it gets none. One each and two at
 * most, never the same one twice. Grades 1 to 5: a kindergarten check answers by option pictures (contract R2). Recall and
 * apply only: finding a part is not analysis (R4). A check asked for at medium or hard keeps its written questions, since
 * these are easy ones.
 */
export function partPicturesFor(texts: readonly string[], o: { topic: string; gradeLevel: string; bloomsTier?: BloomsTier; tier?: KcTier }): (MultipleChoiceProblemData | null)[] {
  if (o.gradeLevel !== 'elementary' || (o.tier && o.tier !== 'easy') || (o.bloomsTier && o.bloomsTier !== 'recall' && o.bloomsTier !== 'apply')) return texts.map(() => null);
  const asked = new Set<string>();
  return texts.map(text => {
    const thing = askableThingIn(text) ?? askableThingIn(o.topic);
    if (!thing || asked.size >= 2 || !(ABOUT_PARTS.test(text) || justNames(text)) || NOT_PARTS.test(text)) return null;
    const left = shuffled(partQuestions(thing)).filter(q => !asked.has(q.ask));
    // The inside is for a lesson on how the thing works; one that only names its parts is asked about those.
    const q = left.find(x => x.view === (/\b(works?|working|inside|engine|hydraulics?|moves?|lifts?)\b/i.test(text) && !asked.size ? 'inside' : 'parts')) ?? left[0];
    if (!q) return null;
    asked.add(q.ask);
    return partPictureProblem(q, o.gradeLevel, `part_${asked.size}`);
  });
}
