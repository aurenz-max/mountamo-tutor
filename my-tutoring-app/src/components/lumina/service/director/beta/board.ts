/**
 * What is on the beta tutor's board when no activity is (Chris, 2026-12-28: "we should be able to pretty quickly get some
 * content up on the screen, why is that not happening?"). Chosen in code from what the lesson already says and Lumina's
 * drawing library, so it is up with Pip's first word and needs no model. In order: the lesson's thing with parts to tap,
 * things to count when the lesson counts, drawings of what the lesson talks about, and else the lesson's "I wonder" cards.
 */
import { drawnThingNamed, type DrawnThing } from '../../../things/things';
import { partLine, viewedThing, viewedThingIn } from '../../../things/views';
import { sceneForTopic, TEN_FRAME_SCENES } from '../../math/mathScenes';

export type WaitingBoard =
  | { show: 'parts'; thing: string; parts: string[] }
  | { show: 'count'; emoji: string; one: string; many: string; count: number }
  | { show: 'things'; things: { name: string; drawn: DrawnThing }[] }
  | { show: 'wonders'; wonders: { emoji: string; text: string }[] };

const COUNTS = /\b(count|counting|how many|number|numbers|numerals?|add|adding|addition|subtract|subtraction|ten frames?|teens?)\b/i;
/** Words that name a drawing but are not what a sentence is about ("a key idea", "at the top"). */
const NOT_THINGS = new Set(['key', 'top', 'can', 'fly', 'ring', 'pin', 'tie', 'saw', 'net', 'log', 'light', 'hand', 'fan', 'box', 'block', 'web', 'seal', 'park', 'watch', 'play', 'face', 'eye', 'eyes', 'ear', 'foot', 'leg', 'picture', 'book', 'letter', 'card', 'star', 'heart', 'check', 'person', 'child', 'boy', 'girl', 'people']);
const MAX_THINGS = 3;

/** "exavators" is "excavator" (Chris typed it, 12-28): one letter out in a long word, or two in a very long one. */
function nearly(a: string, b: string): boolean {
  const most = b.length >= 9 ? 2 : b.length >= 6 ? 1 : 0;
  if (!most || Math.abs(a.length - b.length) > most) return false;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length] <= most;
}

/** The topic with a misspelled word put right from the lesson's own words, which the lesson writer spells. */
function spelled(topic: string, objectives: readonly string[]): string {
  const known = Array.from(new Set(objectives.join(' ').toLowerCase().match(/[a-z]{6,}/g) ?? [])).filter(w => viewedThingIn(w));
  return topic.replace(/[a-z]{6,}/gi, w => (viewedThingIn(w) ? w : known.find(k => nearly(w.toLowerCase(), k)) ?? w));
}

/** The lesson's thing with a parts view. The topic decides; else the objectives, where a thing that is itself a part of
 *  another one found (an excavator's bucket) gives way to it. */
function thingWithParts(topic: string, objectives: readonly string[]): { thing: string; parts: string[] } | null {
  const found = (texts: readonly string[]) => Array.from(new Set(texts
    // "Excavators and backhoes" names one we have in parts and one we do not: read each side of an "and" or a comma too.
    .flatMap(text => [text, ...text.split(/,|\band\b|&|\bor\b|\bvs\.?\b/i)]).map(viewedThingIn)))
    .flatMap(thing => {
      const parts = viewedThing(thing)?.views.parts?.labels.map(l => l.name) ?? [];
      return thing && parts.length >= 3 ? [{ thing, parts }] : [];
    });
  const inTopic = found([spelled(topic, objectives)]);
  if (inTopic.length) return inTopic[0];
  const things = found(objectives);
  return things.find(t => !things.some(o => o !== t && o.parts.some(p => p.toLowerCase() === t.thing.replace(/-/g, ' ')))) ?? things[0] ?? null;
}

/** Drawings of the things a text names, in its order: longest name first, so "fire truck" is not read as "truck". */
function thingsNamed(texts: readonly string[]): { name: string; drawn: DrawnThing }[] {
  const found: { name: string; drawn: DrawnThing }[] = [];
  for (const text of texts) {
    const words = text.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean);
    for (let i = 0; i < words.length; i++) {
      for (let n = 3; n >= 1; n--) {
        if (i + n > words.length) continue;
        const name = words.slice(i, i + n).join(' ');
        const drawn = n === 1 && (NOT_THINGS.has(name) || name.length < 3) ? null : drawnThingNamed(name);
        if (!drawn) continue;
        if (!found.some(f => f.drawn.id === drawn.id)) found.push({ name, drawn });
        i += n - 1;
        break;
      }
      if (found.length === MAX_THINGS) return found;
    }
  }
  return found;
}

export function waitingBoard(topic: string, objectives: readonly string[], brief: { wonders?: { emoji: string; text: string }[]; today?: string } = {}): WaitingBoard {
  const texts = [topic, ...objectives];
  const parts = thingWithParts(topic, objectives);
  // A counting lesson about trucks is about counting: its board counts. An excavator lesson that counts wheels is not.
  if (COUNTS.test(topic) || (!parts && COUNTS.test(objectives.join(' ')))) {
    const scene = sceneForTopic(TEN_FRAME_SCENES, topic);
    return { show: 'count', emoji: scene.emoji, one: scene.one, many: scene.many, count: 5 };
  }
  if (parts) return { show: 'parts', ...parts };
  const things = thingsNamed(texts);
  if (things.length) return { show: 'things', things };
  const wonders = (brief.wonders ?? []).filter(w => w?.text?.trim()).slice(0, MAX_THINGS).map(w => ({ emoji: w.emoji, text: w.text.trim() }));
  return { show: 'wonders', wonders: wonders.length ? wonders : [{ emoji: '✨', text: brief.today?.trim() || topic }] };
}

const aThing = (name: string) => `${/^[aeiou]/.test(name) ? 'an' : 'a'} ${name}`;

/** What Pip can say from the board while an activity is made: `about` lights up; `find` asks the child to tap that part. */
export interface BoardLine { say: string; about: string | null; find?: string }

/**
 * Pip's lines for the board, in order. With parts she teaches two, then asks the child to find one of them (teach, then
 * check: principle 11), then the next two. The picture knows which part is under the finger, so code judges the tap.
 */
export function boardLines(board: WaitingBoard): BoardLine[] {
  if (board.show === 'parts') {
    const out: BoardLine[] = [];
    for (let i = 0; i < board.parts.length; i += 2) {
      const pair = board.parts.slice(i, i + 2);
      out.push(...pair.map(part => ({ say: tellPart(board.thing, part), about: part })));
      const find = pair[(i / 2) % pair.length];
      out.push({ say: `Your turn! Can you tap the ${find.toLowerCase()}?`, about: null, find });
    }
    // Then the ones not asked for yet, so the board does not go quiet while a slow activity is still being made.
    const asked = new Set(out.map(l => l.find));
    out.push(...board.parts.filter(p => !asked.has(p)).map(find => ({ say: `Can you find the ${find.toLowerCase()}?`, about: null, find })));
    return out;
  }
  if (board.show === 'count') return [{ say: `Look at all these ${board.many}! Tap each one and count out loud with me.`, about: null }];
  if (board.show === 'things') {
    return board.things.length === 1 ? [{ say: `Look, ${aThing(board.things[0].name.replace(/s$/, ''))}! What do you notice about it?`, about: board.things[0].name }]
      : [{ say: `Look at these! Which one do you like best? Tap it!`, about: null }];
  }
  return board.wonders.length > 1 ? [{ say: 'What do you wonder about? Tap one!', about: null }] : [{ say: board.wonders[0].text, about: null }];
}

/** What Pip says when the child taps a part: its name and one short fact. */
export const tellPart = (thing: string, part: string): string => partLine(thing, part, 'parts') ?? `${part}.`;

/** What Pip says when the child taps something on the board, or null where the board answers by itself (counting). */
export function tapLine(board: WaitingBoard, name: string): string | null {
  if (board.show === 'parts') return tellPart(board.thing, name);
  if (board.show === 'things') return `That's ${aThing(name.replace(/s$/, ''))}!`;
  return board.show === 'wonders' ? name : null;
}

/** Her answer to a tap when she asked for a part. */
export const foundLine = (find: string): string => `Yes, that's the ${find.toLowerCase()}!`;
export const notFoundLine = (name: string, find: string): string => `That's the ${name.toLowerCase()}. Can you tap the ${find.toLowerCase()}?`;
