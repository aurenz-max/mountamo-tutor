/**
 * What is on the beta tutor's board when no activity is (Chris, 2026-12-28: "we should be able to pretty quickly get some
 * content up on the screen, why is that not happening?"). Chosen in code from what the lesson already says and Lumina's
 * drawing library, so it is up with Pip's first word and needs no model. In order: the lesson's thing with parts to tap,
 * the lesson's letters with a picture each, things to count when the lesson counts, drawings of what the lesson talks about, and else the lesson's "I wonder" cards.
 */
import { thingWithParts, thingsNamed } from '../../../things/lessonThings';
import type { DrawnThing } from '../../../things/things';
import { partLine } from '../../../things/views';
import { LETTER_KEYWORDS } from '../../../primitives/visual-primitives/literacy/letterSoundLinkDomain';
import { spokenNumber } from '../../../components/live-activity/runtime/spokenMissContract';
import { lessonLetters } from '../../literacy/letterGroups';
import { sceneForTopic, TEN_FRAME_SCENES } from '../../math/mathScenes';

export type WaitingBoard =
  | { show: 'letters'; letters: BoardLetter[] }
  | { show: 'parts'; thing: string; parts: string[] }
  | { show: 'count'; emoji: string; one: string; many: string; count: number }
  | { show: 'things'; things: { name: string; drawn: DrawnThing }[] }
  | { show: 'wonders'; wonders: { emoji: string; text: string }[] };

/** A letter of the lesson, big and small, with a picture that starts with its sound when one reads plainly as its word. */
export interface BoardLetter { letter: string; word?: string; emoji?: string }

const COUNTS = /\b(count|counting|how many|number|numbers|numerals?|add|adding|addition|subtract|subtraction|ten frames?|teens?)\b/i;
const MAX_THINGS = 3;

export function waitingBoard(topic: string, objectives: readonly string[], brief: { wonders?: { emoji: string; text: string }[]; today?: string } = {}): WaitingBoard {
  const texts = [topic, ...objectives];
  // A lesson on letters opens on the letters: a child who cannot read got cards of printed questions with "/s/" on them (2026-12-28).
  const letters = lessonLetters([...objectives, topic]);
  if (letters) return { show: 'letters', letters: letters.slice(0, MAX_THINGS).map(letter => { const k = LETTER_KEYWORDS[letter]; return { letter, ...(k?.namesItsPicture ? { word: k.word, emoji: k.emoji } : {}) }; }) };
  const parts = thingWithParts(topic, objectives);
  // A counting lesson about trucks is about counting: its board counts. An excavator lesson that counts wheels is not.
  if (COUNTS.test(topic) || (!parts && COUNTS.test(objectives.join(' ')))) {
    const scene = sceneForTopic(TEN_FRAME_SCENES, topic);
    return { show: 'count', emoji: scene.emoji, one: scene.one, many: scene.many, count: 5 };
  }
  if (parts) return { show: 'parts', ...parts };
  const things = thingsNamed(texts, MAX_THINGS);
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
  if (board.show === 'letters') {
    const [first] = board.letters;
    return [...board.letters.map(l => ({ say: `This is the letter ${l.letter.toUpperCase()}. It says /${l.letter}/${l.word ? `, like ${l.word}` : ''}!`, about: l.letter.toUpperCase() })),
      { say: `Your turn! Tap the ${first.letter.toUpperCase()} and say its sound with me.`, about: null }];
  }
  if (board.show === 'count') return [{ say: `Look at all these ${board.many}! Tap each one and count out loud with me.`, about: null }];
  if (board.show === 'things') {
    return board.things.length === 1 ? [{ say: `Look, ${aThing(board.things[0].name.replace(/s$/, ''))}! Can you tap it?`, about: board.things[0].name }]
      : [{ say: `Look at these! Which one do you like best? Tap it!`, about: null }];
  }
  return board.wonders.length > 1 ? [{ say: 'What do you wonder about? Tap one!', about: null }] : [{ say: board.wonders[0].text, about: null }];
}

/** What Pip says when the child taps a part: its name and one short fact. */
export const tellPart = (thing: string, part: string): string => partLine(thing, part, 'parts') ?? `${part}.`;

/** What Pip says when the child taps something on the board, or null when it is nothing the board knows. `before` is what they tapped earlier. */
export function tapLine(board: WaitingBoard, name: string, before: readonly string[] = []): string | null {
  if (board.show === 'parts') return tellPart(board.thing, name);
  if (board.show === 'letters') {
    const l = board.letters.find(x => x.word === name) ?? board.letters.find(x => x.letter.toUpperCase() === name);
    return !l ? null : l.word === name ? `${name[0].toUpperCase()}${name.slice(1)}! ${name[0].toUpperCase()}${name.slice(1)} starts with /${l.letter}/.` : `${name} says /${l.letter}/.`;
  }
  // She counts with them: asked to count out loud with her, a child tapped four chicks and heard nothing (2026-12-29).
  if (board.show === 'count') {
    const n = Number(name), word = spokenNumber(n);
    return !Number.isInteger(n) || n < 1 ? null : `${word[0].toUpperCase()}${word.slice(1)}!${n === board.count ? ` You counted ${word} ${board.many}!` : ''}`;
  }
  if (board.show === 'things') return `That's ${aThing(name.replace(/s$/, ''))}!`;
  // A wonder is a long sentence: said once. Each tap on it again started it over, for as long as the child kept tapping (2026-12-29).
  return board.show === 'wonders' ? (before.includes(name) ? 'I wonder that too!' : name) : null;
}

/** The board's one task is done, so a ready activity follows at once: a picked wonder is answered by going to find out. */
export const boardDone = (board: WaitingBoard, did: readonly string[]): boolean => board.show === 'wonders' && did.some(d => d.startsWith('tapped the '));
export const FIND_OUT_LINE = "Let's find out together!";

/** Her answer to a tap when she asked for a part. */
export const foundLine = (find: string): string => `Yes, that's the ${find.toLowerCase()}!`;
/** She shows a part the child has looked for and not found. */
export const hereLine = (find: string): string => `Look, here's the ${find.toLowerCase()}!`;
export const notFoundLine = (name: string, find: string): string => `That's the ${name.toLowerCase()}. Can you tap the ${find.toLowerCase()}?`;

/** The board in words, for the tutor who decides whether the child is done with it. */
export function boardWords(board: WaitingBoard): string {
  if (board.show === 'parts') return `A drawing of ${aThing(board.thing)} with parts to tap: ${board.parts.join(', ')}.`;
  if (board.show === 'count') return `${board.count} ${board.many} to tap and count out loud.`;
  if (board.show === 'letters') return `Big letters to tap and hear: ${board.letters.map(l => `${l.letter.toUpperCase()}${l.word ? ` with a picture of ${aThing(l.word)}` : ''}`).join(', ')}.`;
  if (board.show === 'things') return `Drawings to tap: ${board.things.map(t => t.name).join(', ')}.`;
  return `Things to wonder about: ${board.wonders.map(w => w.text).join(' | ')}`.slice(0, 900);
}

/**
 * What is still to find out on the board, from what the child did. Counting two of five chicks left nothing "to find", so the tutor
 * moved on from a child in the middle of counting (2026-12-29).
 */
export function boardLeft(board: WaitingBoard, did: readonly string[]): string[] {
  if (board.show === 'parts') return board.parts.filter(p => !did.some(d => d.includes(p)));
  if (board.show !== 'count' || did.includes(`counted ${board.count}`)) return [];
  const counted = Math.max(0, ...did.map(d => Number(d.match(/^counted (\d+)$/)?.[1] ?? 0)));
  return Array.from({ length: board.count - counted }, (_, i) => `${board.one} number ${spokenNumber(counted + i + 1)}`);
}

/** The count the child has begun and not finished: like an open question, it is left only when they have stopped. */
export const countOpen = (board: WaitingBoard, did: readonly string[]): string | undefined =>
  board.show === 'count' && did.some(d => d.startsWith('counted ')) && boardLeft(board, did).length ? `tap and count all ${spokenNumber(board.count)} ${board.many}` : undefined;
