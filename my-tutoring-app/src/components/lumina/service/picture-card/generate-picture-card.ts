/**
 * The picture card's generator, code-only: no model call. The drawing, its line, its parts and what each part does come from the
 * drawing library, so a card is ready at once and never says something the drawing does not show.
 */
import type { GenerationContext } from '../generation/generationContext';
import type { PictureCardChallenge, PictureCardData, PictureCardThing, PictureCardType } from '../../primitives/visual-primitives/core/PictureCard';
import { thingsNamed, thingsWithParts } from '../../things/lessonThings';
import { partQuestions } from '../../things/partQuestions';
import { viewedThing } from '../../things/views';

const TYPES: readonly PictureCardType[] = ['find_thing', 'find_part', 'part_job', 'name_part'];
const MOST = 4;

const title = (id: string) => { const s = id.replace(/-/g, ' '); return s[0].toUpperCase() + s.slice(1); };
const shuffled = <T,>(xs: readonly T[]): T[] => {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
};

/** A thing's line for the card. `hide`: the questions ask for a part's name, so a sentence that says one is left out. */
function about(id: string, hide = true): PictureCardThing {
  const v = viewedThing(id);
  const names = (v?.views.parts?.labels ?? []).map(l => l.name.toLowerCase().replace(/s$/, ''));
  const says = (v?.views.whole?.says ?? '').split(/(?<=[.!?])\s+/).filter(s => !hide || !names.some(n => new RegExp(`\\b${n}`, 'i').test(s))).join(' ');
  return { id, name: title(id), says };
}

/** What a picture card can show for a lesson: the thing with parts, and the things to tell apart. Null: no drawing fits. */
/** `about`: the card's own title and intent. A lesson about two things makes a card for the one it names. */
export function pictureCardFor(topic: string, texts: readonly string[], about = ''): { thing: { thing: string; parts: string[] } | null; things: string[]; modes: PictureCardType[] } | null {
  const parted = thingsWithParts(topic, texts), named = ` ${about.toLowerCase()} `;
  const thing = parted.find(t => named.includes(` ${t.thing.replace(/-/g, ' ')}`)) ?? parted[0] ?? null;
  const things = thingsNamed([topic, ...texts], 3).map(t => t.drawn.id).filter(id => viewedThing(id));
  const modes: PictureCardType[] = [
    ...(things.length >= 2 ? ['find_thing' as const] : []),
    ...(thing ? ['find_part' as const, ...(jobsOf(thing.thing).length >= 2 ? ['part_job' as const] : []), 'name_part' as const] : []),
  ];
  return modes.length ? { thing, things, modes } : null;
}

/** Hand-written asks about the outside of a thing, each true of one part only ("Which part scoops up the dirt?"). */
const jobsOf = (thing: string) => partQuestions(thing).filter(q => q.view === 'parts');

export function generatePictureCard(ctx: Pick<GenerationContext, 'topic' | 'title' | 'intent' | 'objective' | 'targetEvalMode'>): PictureCardData {
  const texts = [ctx.objective?.text, ctx.intent, ctx.title].filter((t): t is string => !!t);
  const can = pictureCardFor(ctx.topic, texts, ctx.title) ?? null;
  if (!can) throw new Error(`picture-card: no drawing in the library for "${ctx.topic}"`);
  const wanted = TYPES.find(t => ctx.targetEvalMode === t);
  const type = wanted && can.modes.includes(wanted) ? wanted : can.modes.includes('find_part') ? 'find_part' : can.modes[0];

  if (type === 'find_thing') {
    const things = can.things.map(id => about(id));
    return { title: 'Which one is it?', description: 'Tap the picture.', things, challenges: shuffled(things).map((t, i) => ({
      id: `thing-${i + 1}`, type, ask: `Which one is the ${t.name.toLowerCase()}?`, thing: t.id, answer: t.id, others: things.filter(o => o.id !== t.id).map(o => o.id) })) };
  }
  const { thing, parts } = can.thing!;
  const others = (answer: string) => parts.filter(p => p !== answer);
  let challenges: PictureCardChallenge[];
  if (type === 'part_job') {
    challenges = shuffled(jobsOf(thing)).slice(0, MOST).map((q, i) => ({ id: `job-${i + 1}`, type, ask: q.ask, thing, answer: q.answer, others: others(q.answer) }));
  } else {
    // The parts the lesson names come first.
    const said = texts.join(' ').toLowerCase();
    const named = parts.filter(p => said.includes(p.toLowerCase().replace(/s$/, '')));
    const order = [...shuffled(named), ...shuffled(parts.filter(p => !named.includes(p)))].slice(0, MOST);
    challenges = order.map((answer, i) => ({ id: `part-${i + 1}`, type, thing, answer, others: others(answer),
      ask: type === 'name_part' ? `What is the lit part called?` : `Tap the ${answer.toLowerCase()}.` }));
  }
  const it = about(thing, type !== 'find_part');
  return { title: it.name, description: it.says, things: [it], challenges };
}
