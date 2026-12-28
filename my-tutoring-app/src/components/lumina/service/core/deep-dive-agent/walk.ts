/**
 * A pre-reader's deep dive when the lesson's thing is in the drawing library: a walk Pip leads, one part at a time, on our own
 * drawing (Chris, 2026-12-28: "deep dive - migrate away from this, it looks like slop, image library only please" and "she is
 * not really walking through deep dive, im just clicking next"). Code-only, like the picture card: the parts, what each one
 * does and the questions are the library's own (`things/views.json`, `things/partQuestions.ts`), so the walk is ready at once,
 * never shows a made-up drawing and never says something the drawing does not show.
 *
 * The walk: teach a part while it is lit, then the child taps it ("we do"); after the parts, a part found by what it does
 * ("you do"); with two things, a tap on the one that has a part the other lacks. Every step is a tap code judges, and moving
 * on is the shared runtime's.
 */
import type { GenerationContext } from '../../generation/generationContext';
import type { DeepDiveData, WalkStepBlockData } from '../../../primitives/visual-primitives/core/deep-dive/types';
import { thingsWithParts } from '../../../things/lessonThings';
import { partQuestions } from '../../../things/partQuestions';
import { viewedThing } from '../../../things/views';

/** Parts taught on one thing, and on each of two. */
const TEACH_ONE = 4;
const TEACH_TWO = 2;
/** Steps in all: a pre-reader's attention, and about three minutes with Pip. */
const MOST_STEPS = 6;

const named = (id: string) => id.replace(/-/g, ' ');
const lower = (part: string) => part.toLowerCase();
/** "They roll it along" is said of tracks: "These are the tracks." */
const plural = (part: string, tells: string) => /^they\b/i.test(tells) || (/s$/i.test(part) && !/ss$/i.test(part));

/**
 * The thing's parts in the order to teach them: the ones the lesson's words name; then the ones a hand-written question asks
 * about by their job (what the thing is for: a bucket, tracks); then the rest of the parts chosen for questions; then the
 * others in the drawing's order (an engine cover is taught last, if at all).
 */
function partsInOrder(thing: string, said: string): { name: string; tells: string }[] {
  const labels = (viewedThing(thing)?.views.parts?.labels ?? []).filter(l => l.tells?.trim()).map(l => ({ name: l.name, tells: l.tells!.trim() }));
  const says = (name: string) => new RegExp(`\\b${lower(name).replace(/s$/, '')}`, 'i').test(said);
  const asks = partQuestions(thing).filter(q => q.view === 'parts');
  const chosen = asks[0]?.parts ?? [];
  const rank = (name: string) => (says(name) ? 0 : asks.some(q => q.answer === name) ? 1 : chosen.includes(name) ? 2 : 3);
  return labels.map((l, i) => ({ l, i })).sort((a, b) => rank(a.l.name) - rank(b.l.name) || a.i - b.i).map(x => x.l);
}

const teachStep = (thing: string, part: { name: string; tells: string }, all: string[], intro: string): Omit<WalkStepBlockData, 'id'> => {
  const many = plural(part.name, part.tells);
  return {
    blockType: 'walk-step', step: 'teach', label: part.name, things: [thing], lit: part.name,
    teach: `${intro}${many ? 'These are' : 'This is'} the ${lower(part.name)}. ${part.tells}`,
    ask: `Tap the ${lower(part.name)}.`, answer: part.name, others: all.filter(n => n !== part.name),
  };
};

/** The walk for a lesson, or null when the library has no drawing with parts for it. */
export function deepDiveWalk(ctx: Pick<GenerationContext, 'topic'> & Partial<Pick<GenerationContext, 'title' | 'intent' | 'objective'>> & { gradeLevel: string }): DeepDiveData | null {
  const texts = [ctx.objective?.text, ctx.intent, ctx.title].filter((t): t is string => !!t?.trim());
  const things = thingsWithParts(ctx.topic, texts).slice(0, 2);
  if (!things.length) return null;
  const said = [ctx.topic, ...texts].join(' ');
  const two = things.length === 2;
  const partsOf = (thing: string) => viewedThing(thing)?.views.parts?.labels.map(l => l.name) ?? [];

  // Two things: each starts with a part worth teaching that the other lacks (the excavator's tracks), and the second thing's is
  // the one that does the same job (the backhoe's wheels "roll it along" too), since telling them apart is the lesson.
  const words = (t: string) => new Set(t.toLowerCase().match(/[a-z]{3,}/g) ?? []);
  const alike = (a: string, b: string) => { const w = words(b); return Array.from(words(a)).filter(x => w.has(x)).length; };
  const own = (thing: string, other?: string, like?: string) => {
    const ordered = partsInOrder(thing, said);
    if (!other) return ordered;
    const theirs = new Set(partsOf(other).map(lower));
    const lacking = ordered.filter(p => !theirs.has(lower(p.name)));
    const mine = like ? [...lacking].sort((a, b) => alike(b.tells, like) - alike(a.tells, like))[0] : ordered.slice(0, TEACH_ONE).find(p => !theirs.has(lower(p.name)));
    // The second thing teaches what is its own; a part both have was taught on the first.
    const rest = ordered.filter(p => p !== mine && (!like || !theirs.has(lower(p.name))));
    return mine ? [mine, ...rest] : ordered;
  };
  const steps: Omit<WalkStepBlockData, 'id'>[] = [];
  const taught: { thing: string; part: string }[] = [];
  things.forEach(({ thing }, n) => {
    const other = two ? things[1 - n].thing : undefined;
    const like = n > 0 ? steps[0]?.teach : undefined;
    const parts = own(thing, other, like).slice(0, two ? TEACH_TWO : TEACH_ONE);
    parts.forEach((p, i) => {
      steps.push(teachStep(thing, p, partsOf(thing), two && n > 0 && i === 0 ? `Now the ${named(thing)}. ` : ''));
      taught.push({ thing, part: p.name });
    });
  });

  // Two things: the one that has a part the other lacks, on both drawings.
  const contrast = two ? taught.find(t => !partsOf(things.find(o => o.thing !== t.thing)!.thing).some(p => lower(p) === lower(t.part))) : undefined;
  // You do: a part taught on the way, found by what it does (a hand-written ask that fits one part only), with nothing lit.
  const jobs = things.flatMap(({ thing }) => partQuestions(thing).filter(q => q.view === 'parts' && taught.some(t => t.thing === thing && t.part === q.answer)));
  const job = jobs.find(q => q.answer !== taught[taught.length - 1]?.part && q.answer !== contrast?.part) ?? jobs[0];

  const closing: Omit<WalkStepBlockData, 'id'>[] = [];
  if (contrast) {
    const other = things.find(o => o.thing !== contrast.thing)!.thing;
    closing.push({ blockType: 'walk-step', step: 'which', label: `Which one has ${lower(contrast.part)}?`, things: things.map(t => t.thing), lit: null, teach: '',
      ask: `Which one has ${lower(contrast.part)}? Tap it.`, answer: contrast.thing, others: [other] });
  }
  if (job) {
    closing.push({ blockType: 'walk-step', step: 'job', label: job.answer, things: [job.thing], lit: null, teach: '',
      ask: job.ask, answer: job.answer, others: partsOf(job.thing).filter(n => n !== job.answer) });
  }
  // The teaching is cut, never the closing checks: they are what shows the child has it.
  const all = [...steps.slice(0, MOST_STEPS - closing.length), ...closing];
  const first = viewedThing(things[0].thing);
  const title = two ? `The ${named(things[0].thing)} and the ${named(things[1].thing)}` : `The ${named(things[0].thing)}`;
  return {
    title: title.replace(/^the /i, 'The '), subtitle: first?.views.whole?.says ?? '', topic: ctx.topic, gradeLevel: ctx.gradeLevel,
    layout: 'stack', walk: { things: things.map(t => t.thing) },
    blocks: all.map((s, i) => ({ ...s, id: `walk-${i + 1}` })),
  };
}
