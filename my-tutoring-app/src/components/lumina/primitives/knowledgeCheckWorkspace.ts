/**
 * Knowledge check on the shared tutor/JEV teaching workspace; its wiring is `knowledgeCheck.card.ts` +
 * `knowledgeCheck.boss.ts`, and this module holds the items' keys, steps and scene. A set whose every problem yields a spoken or
 * touched item runs only here (the scripted runner was retired, LA-14, user ruling 09-23: one
 * path); a problem the build gates cannot ask aloud is an `on_screen` item, worked on its own surface.
 *
 * Pure: the component and the journey read the same assignment and scene. Seven item kinds are
 * spoken (true or false, a choice from a spoken menu, a match partner, a sort group, a missing
 * word, a production answer, a count); two are touched and checked in code (`choice_tap`, an
 * unsayable menu, and `point_to`, a sign in a printed number sentence), so their keys never reach
 * the tutor. The keys carry what the pack's judging contracts carried: the accepted short forms
 * and each kind's signature miss.
 */
import type { TeachingAssignment } from '../components/live-activity/runtime/useTeachingWorkspace';
import { bossAssignment } from '../components/live-activity/boss';
import type { SceneOf } from '../components/live-activity/bossLevers';
import type { SpokenKey } from '../components/live-activity/spokenKey';
import { textFacts } from '../components/live-activity/runtime/sceneFacts';
import { numberMisses, offByMisses, type KnownMiss } from '../components/live-activity/runtime/spokenMissContract';
import type { ProblemData } from '../types';
import {
  askFor,
  correctOptionText,
  evidenceDescription,
  itemsFromProblems,
  normalizeWord,
  knowledgeCheckHarnessAnswers,
  partPictureOf,
  stimulusDescription,
  type KnowledgeCheckItem,
} from './knowledgeCheckScript';

/** The items a set asks, built by the pack's gates: shared by the component, the adapter and the journey. */
export const knowledgeCheckItems = (data: { problems?: ProblemData[] }) => itemsFromProblems(data.problems ?? []);

/** The pack's own ask, without its "Your turn." and "Listen:" hand-over words. */
const ask = (item: KnowledgeCheckItem) =>
  askFor(item).replace(/^Your turn\.\s*/, '').replace(/^Listen:\s*/, '').replace(/\s+/g, ' ').trim();

const stripEnd = (text: string) => text.trim().replace(/[.!?]+$/, '');
const quoteList = (xs: readonly string[]) => xs.map(x => `"${x}"`).join(', ');
const wrongOthers = (others: readonly string[]) => (others.length
  ? `${quoteList(others)} ${others.length > 1 ? 'are' : 'is'} wrong, and so is naming two choices or hedging between them.`
  : 'Naming two choices or hedging between them is wrong.');

const verdictKey = (truth: boolean): SpokenKey => ({
  answer: truth ? 'true' : 'false',
  alsoAccept: truth ? ['yes', 'yeah', 'right', 'it is'] : ['no', 'nope', 'wrong', 'it is not'],
  acceptRule: `The statement is ${truth ? 'true' : 'false'}; any of these counts alone or in a short sentence.`,
  signatureError: 'The statement said back gives no verdict and is not it.',
});

/** The item's spoken key, or null when it is answered on screen and checked by the activity. */
export function knowledgeCheckKey(item: KnowledgeCheckItem): SpokenKey | null {
  const options = item.options ?? [];
  switch (item.kind) {
    case 'choice_tap':
    case 'point_to':
      return null; // checked by the activity
    case 'on_screen': {
      // A multiple-choice or true/false problem worked on screen takes its answer said aloud too (user ruling 10-12):
      // the work on screen is checked by the problem, the spoken answer from the tutor's feedback against this key.
      const k = item.spokenKey;
      if (!k) return null;
      if ('truth' in k) return verdictKey(k.truth);
      return { answer: k.answer, alsoAccept: [],
        acceptRule: 'Alone or in a short sentence, or the part of it that tells it apart from the other choices on the screen.',
        signatureError: wrongOthers(k.others) };
    }
    case 'true_false':
      return verdictKey(!!item.correctBool);
    case 'choice':
    case 'match':
    case 'sort': {
      const index = options.findIndex(o => o.id === item.correctOptionId);
      const others = options.filter(o => o.id !== item.correctOptionId).map(o => stripEnd(o.text));
      return { answer: stripEnd(correctOptionText(item)), alsoAccept: [],
        acceptRule: `It is choice ${index + 1} of ${options.length}. The whole choice, the part that tells it apart from the `
          + 'others, what its picture shows, or its place in the list ("the second one") all count.',
        signatureError: wrongOthers(others)
          + (item.kind === 'sort' ? ` "${item.focusText}" said back names no group and is not it.`
            : item.kind === 'match' ? ` "${item.focusText}" said back names no partner and is not it.` : '') };
    }
    case 'blank':
      return { answer: item.answerWord ?? '', alsoAccept: [],
        acceptRule: 'On its own, in a phrase, or in the whole sentence said back with it in place.',
        signatureError: 'Another word from the word bank that does not fit the sentence is wrong, and so is the sentence '
          + 'said back with "hmm" still in it.' };
    case 'say_it': {
      const letter = item.stimulus?.insetType === 'glyph-card' && item.stimulus.glyphKind === 'letter';
      return { answer: item.expectedAnswer ?? '', alsoAccept: [...(item.alternates ?? [])],
        acceptRule: `Alone or in a short sentence.${letter ? ' The letter\'s sound counts too.' : ''}`,
        signatureError: 'A different name, number or word is wrong, however confident.' };
    }
    case 'how_many': {
      const digits = (item.alternates ?? []).filter(a => /^\d+$/.test(a));
      const before = item.stimulus?.insetType === 'arrangement' && (item.stimulus.removed ?? 0) > 0 ? item.stimulus.count : undefined;
      return { answer: item.expectedAnswer ?? '', alsoAccept: digits,
        acceptRule: 'Alone or in a short sentence. Counting aloud is thinking: the number the learner stops on is the answer.',
        signatureError: `A different number is wrong${before !== undefined ? `, including ${before}, the count before any were taken away` : ''}.` };
    }
  }
}

/** What the ask says by design: the menu it reads (a choice's options, true or false), or the statement itself. */
export function knowledgeCheckGiven(item: KnowledgeCheckItem): string[] {
  if (item.kind === 'true_false' || (item.kind === 'on_screen' && item.spokenKey && 'truth' in item.spokenKey)) return [ask(item)];
  if (item.kind === 'choice' || item.kind === 'match' || item.kind === 'sort') return (item.options ?? []).map(o => stripEnd(o.text));
  return [];
}

/** The step an item is (the card's step names, published as the scene's `kind`). */
export type KnowledgeCheckStep = 'said' | 'touched' | 'said_or_touched' | 'said_or_worked' | 'worked';
/** A printed menu (a choice, a partner, a group) is answered aloud OR by touching it: a tap is never locked out
 *  (USER 2026-12-13, a pre-K child said "wheel", the judge never credited "big wheel" and the cards could not be pressed). */
export const tappableMenu = (item: KnowledgeCheckItem) => !!tapMenuOf(item);

/** A card on a printed menu the child may touch instead of saying it. */
export interface TapCard { id: string; text: string; emoji?: string }
/**
 * The printed menu of a spoken item, as cards the child can touch, and which card is right; null when the item
 * prints no menu. A choice, partner or group is its options; true or false is the two verdict cards; a missing
 * word is its word bank, when the bank holds the answer (USER 2026-12-27: "let me click true false, not just say
 * it" — every menu printed beside an out-loud answer takes a touch too).
 */
export function tapMenuOf(item: KnowledgeCheckItem): { cards: TapCard[]; correctId: string } | null {
  if (item.kind === 'choice' || item.kind === 'match' || item.kind === 'sort') {
    return item.correctOptionId && item.options?.length ? { cards: item.options, correctId: item.correctOptionId } : null;
  }
  if (item.kind === 'true_false' && typeof item.correctBool === 'boolean') {
    return { cards: [{ id: 'true', text: 'True' }, { id: 'false', text: 'False' }], correctId: item.correctBool ? 'true' : 'false' };
  }
  if (item.kind === 'blank' && item.wordBank?.length && item.answerWord) {
    const cards = item.wordBank.map((text, i) => ({ id: `bank-${i}`, text }));
    const answers = [item.answerWord, ...(item.alternates ?? [])].map(normalizeWord);
    const right = cards.find(c => answers.includes(normalizeWord(c.text)));
    return right ? { cards, correctId: right.id } : null;
  }
  return null;
}
export function knowledgeCheckStep(item: KnowledgeCheckItem): KnowledgeCheckStep {
  if (item.kind === 'choice_tap' || item.kind === 'point_to') return 'touched';
  if (tappableMenu(item)) return 'said_or_touched';
  if (item.kind === 'on_screen') return knowledgeCheckKey(item) ? 'said_or_worked' : 'worked';
  return 'said';
}

/** What the learner is asked: the pack's own ask, without its "Your turn." and "Listen:" hand-over words. */
export const knowledgeCheckAsk = ask;

/**
 * What a checked wrong tap shows (handoff 20). The generated options record no reason for being wrong, so a
 * pattern is named only where the tapped text itself shows one:
 *   - a tapped choice where the key and the choice are both numbers: `one_less`, `one_more`, `other_number`;
 *     any other tapped choice is `other_choice`;
 *   - point_to on a printed number sentence: `sign_token` (a +, − or = sign), `other_number_token`.
 * Every other item kind is spoken: `knowledgeCheckSpokenMisses` (Part B).
 */
export type KnowledgeCheckMiss = 'one_less' | 'one_more' | 'other_number' | 'other_choice' | 'sign_token' | 'other_number_token'
  | 'opposite_verdict' | 'other_bank_word';

const asNumber = (text?: string) => (text && /^\s*-?\d+(\.\d+)?\s*$/.test(text) ? Number(text) : NaN);

export function knowledgeCheckMiss(item: KnowledgeCheckItem, tappedId: string): KnowledgeCheckMiss | undefined {
  if (item.kind === 'point_to') {
    if (tappedId === item.targetTokenId || item.stimulus?.insetType !== 'number-sentence') return undefined;
    const token = item.stimulus.tokens.find(t => t.id === tappedId);
    return token?.kind === 'operator' ? 'sign_token' : token?.kind === 'number' ? 'other_number_token' : undefined;
  }
  if (item.kind === 'true_false' || item.kind === 'blank') {
    const menu = tapMenuOf(item);
    if (!menu || tappedId === menu.correctId || !menu.cards.some(c => c.id === tappedId)) return undefined;
    return item.kind === 'true_false' ? 'opposite_verdict' : 'other_bank_word';
  }
  if ((item.kind !== 'choice_tap' && !tappableMenu(item)) || tappedId === item.correctOptionId) return undefined;
  const text = (id?: string) => item.options?.find(o => o.id === id)?.text;
  const want = asNumber(text(item.correctOptionId)), got = asNumber(text(tappedId));
  if (Number.isNaN(want) || Number.isNaN(got)) return 'other_choice';
  return got === want - 1 ? 'one_less' : got === want + 1 ? 'one_more' : 'other_number';
}

/** An on_screen item with a spoken key is a spoken item whose problem surface also checks a gesture; so is a printed
 *  menu, whose cards are buttons the activity checks. */
export function knowledgeCheckAssignment(item: KnowledgeCheckItem): TeachingAssignment {
  const k = knowledgeCheckKey(item);
  return bossAssignment(item.id, ask(item), k, k ? knowledgeCheckSpokenMisses(item) : [], item.kind === 'on_screen' || tappableMenu(item));
}

/**
 * What a wrong spoken answer shows (handoff 20 Part B). A choice reuses the tap's ids (`one_less`, `one_more`,
 * `other_number`, `other_choice`); the rest are the spoken kinds' own.
 */
export type SpokenKnowledgeCheckMiss = 'opposite_verdict' | 'one_less' | 'one_more' | 'other_number' | 'other_choice'
  | 'two_choices' | 'said_card_back' | 'other_bank_word' | 'said_start' | 'one_short' | 'one_over' | 'short_by_more' | 'over_by_more';

/**
 * A spoken item's known wrong answers, in precedence order, for the `spoken_miss` observer. The generated options
 * record no reason for being wrong, so a choice names only what its text shows: a number next to the key, another
 * printed choice, or two choices at once.
 */
export function knowledgeCheckSpokenMisses(item: KnowledgeCheckItem): KnownMiss[] {
  const options = item.options ?? [];
  const quote = (xs: readonly string[]) => xs.map(x => `"${x}"`).join(' or ');
  switch (item.kind) {
    case 'true_false': {
      const truth = item.correctBool ? 'true' : 'false';
      return [{ id: 'opposite_verdict', pattern: `The statement is ${truth}. The learner's answer says it is ${item.correctBool ? 'false' : 'true'}.`,
        examples: item.correctBool ? ['false', 'no'] : ['true', 'yes'] }];
    }
    case 'choice':
    case 'match':
    case 'sort': {
      const right = stripEnd(correctOptionText(item)), want = asNumber(right);
      const others = options.filter(o => o.id !== item.correctOptionId).map(o => stripEnd(o.text));
      const fact = `The right choice is "${right}".`;
      const numeric = !Number.isNaN(want) && others.every(o => !Number.isNaN(asNumber(o)));
      const own: KnownMiss[] = numeric ? [
        ...others.filter(o => asNumber(o) === want - 1).map(o => ({ id: 'one_less', pattern: `${fact} The learner's answer is ${o}, one less.`, examples: [o] })),
        ...others.filter(o => asNumber(o) === want + 1).map(o => ({ id: 'one_more', pattern: `${fact} The learner's answer is ${o}, one more.`, examples: [o] })),
        ...(() => {
          const far = others.filter(o => Math.abs(asNumber(o) - want) > 1);
          return far.length ? [{ id: 'other_number', pattern: `${fact} The learner's answer is ${quote(far)}, another printed number.`, examples: far.slice(0, 2) }] : [];
        })(),
      ] : others.length ? [{ id: 'other_choice', pattern: `${fact} The learner's answer is ${quote(others)}, another printed choice.`, examples: others.slice(0, 2) }] : [];
      return [...own,
        ...(others.length ? [{ id: 'two_choices', pattern: `${fact} The learner names two of the choices, or hedges between them, without picking one.`,
          examples: [`${others[0]} or ${right}`] }] : []),
        ...(item.focusText && item.kind !== 'choice' ? [{ id: 'said_card_back',
          pattern: `The learner says the card "${stripEnd(item.focusText)}" back and names no ${item.kind === 'sort' ? 'group' : 'partner'}.`, examples: [stripEnd(item.focusText)] }] : []),
      ];
    }
    case 'blank': {
      const others = (item.wordBank ?? []).filter(w => w.toLowerCase() !== (item.answerWord ?? '').toLowerCase());
      return others.length ? [{ id: 'other_bank_word', pattern: `The missing word is "${item.answerWord}". The learner's answer is ${quote(others)}, another word from the word bank.`,
        examples: others.slice(0, 2) }] : [];
    }
    case 'how_many': {
      const n = Number((item.alternates ?? []).find(a => /^\d+$/.test(a)) ?? item.expectedAnswer);
      if (!Number.isInteger(n) || n < 1) return [];
      const s = item.stimulus;
      const before = s?.insetType === 'arrangement' && (s.removed ?? 0) > 0 ? s.count : undefined;
      return [...numberMisses(n, [{ id: 'said_start', value: before, pattern: v => `The learner's answer is ${v}, how many there were before any were taken away.` }]),
        ...offByMisses(n, `the ${n} shown`)];
    }
    default: return [];
  }
}

export function knowledgeCheckScene(item: KnowledgeCheckItem, preReader: boolean): SceneOf {
  // The step names how this item is answered (the card's steps).
  const facts: Record<string, string> = { kind: knowledgeCheckStep(item) };
  const shown = `${stimulusDescription(item)}${evidenceDescription(item)}`.trim();
  if (shown) Object.assign(facts, textFacts('shown', shown));
  const options = item.options ?? [];
  const picture = partPictureOf(item);
  if (picture) facts.choices = `Lettered parts: ${options.map(o => `${o.id} is the ${stripEnd(o.text).toLowerCase()}`).join('; ')}.`;
  else if (options.length) {
    facts[item.kind === 'sort' ? 'groups' : 'choices'] = `Printed ${item.kind === 'sort' ? 'groups' : 'choices'}, in order: `
      + options.map((o, i) => `${i + 1}. ${stripEnd(o.text)}`).join('; ') + '.';
  }
  if (item.focusText) facts.focus = `The card being ${item.kind === 'sort' ? 'sorted' : 'matched'}: ${item.focusText}.`;
  if (item.wordBank?.length) facts.wordBank = `Word bank: ${item.wordBank.join(', ')}.`;
  facts.constraints = (picture ? 'The learner answers by touching a part on the picture, or the letter beside it; the activity checks the touch. '
      + 'The names are not on the screen until the answer is credited, so do not say which letter or name goes with the question.'
    : item.kind === 'choice_tap' ? 'The learner answers by touching one choice; the activity checks the touch.'
    : item.kind === 'point_to' ? 'The learner answers by touching one sign in the number sentence; the activity checks the touch.'
    : item.kind === 'on_screen' ? item.spokenKey
      ? 'The learner may answer out loud or work this problem on the screen; either one answers it. The screen checks the work; an answer said aloud is not marked until it is credited.'
      : 'The learner works this problem on the screen with their hands; the problem checks the work. An answer said out loud is not recorded; only the work on the screen answers it.'
      : tappableMenu(item)
        ? 'The learner may say which one out loud or touch it on the screen; either one answers it. The screen checks a touch; '
          + 'an answer said aloud is not marked until it is credited.' + sharedWordNote(item)
      : 'The learner answers out loud; nothing marks the answer until it is credited.')
    + (preReader ? ' The learner does not read yet: read the question and every choice aloud.' : '');
  return { objects: [], facts };
}

const SHARED_STOP = new Set(['the', 'and', 'for', 'with', 'one', 'its', "it's", 'are', 'was', 'has', 'not']);
/** A word printed on more than one choice ("wheel" on "Big wheel" and "Steering wheel") picks none of them alone. */
function sharedWordNote(item: KnowledgeCheckItem): string {
  const words = (o: { text: string }) => new Set(stripEnd(o.text).toLowerCase().match(/[a-z']+/g) ?? []);
  const sets = (item.options ?? []).map(words);
  const shared = Array.from(new Set(sets.flatMap(s => Array.from(s)))).filter(w => w.length > 2 && !SHARED_STOP.has(w) && sets.filter(s => s.has(w)).length > 1);
  return shared.length ? ` "${shared[0]}" is on more than one choice: an answer of only "${shared[0]}" picks none of them. `
    + 'Ask which one, or invite the learner to touch it.' : '';
}

/** The journey's answers: the pack's right and plainly wrong answers; a touched kind is the label to press. */
export function knowledgeCheckJourneyAnswers(item: KnowledgeCheckItem): { correct: string; plainWrong: string; press?: { correct: string; wrong: string } } {
  const answers = knowledgeCheckHarnessAnswers(item);
  if (item.kind === 'choice_tap' && answers.placed) {
    const options = item.options ?? [];
    const label = (o: { id: string; text: string }) => (partPictureOf(item) ? `Part ${o.id}` : o.text);
    return { ...answers, press: { correct: label(options[answers.placed.correct]), wrong: label(options[answers.placed.wrong]) } };
  }
  if (item.kind === 'point_to' && answers.placed && item.stimulus?.insetType === 'number-sentence') {
    // The token buttons are labelled with the printed sign itself.
    const tokens = item.stimulus.tokens;
    return { ...answers, press: { correct: tokens[answers.placed.correct].text, wrong: tokens[answers.placed.wrong].text } };
  }
  return { correct: answers.correct, plainWrong: answers.plainWrong };
}

/**
 * What the child did on an `on_screen` problem's own surface, as one line for the attempt record. The problem
 * components send their work as `{ studentWork: {...} }`; ids are turned back into the text the child saw.
 * Empty when the work carries nothing recognisable.
 */
export function onScreenWorkText(work: unknown): string {
  const raw = (work && typeof work === 'object' && 'studentWork' in work ? (work as { studentWork: unknown }).studentWork : work) as
    Record<string, unknown> | null | undefined;
  if (!raw || typeof raw !== 'object') return '';
  const names = new Map<string, string>();
  for (const list of [raw.options, raw.leftItems, raw.rightItems]) {
    if (Array.isArray(list)) for (const o of list) if (o && typeof o === 'object' && 'id' in o)
      names.set(String((o as { id: unknown }).id), String((o as { text?: unknown }).text ?? (o as { id: unknown }).id));
  }
  const name = (v: unknown) => (Array.isArray(v) ? v.map(x => names.get(String(x)) ?? String(x)).join(' and ') : names.get(String(v)) ?? String(v));
  const pairs = (o: unknown) => (o && typeof o === 'object' ? Object.entries(o as Record<string, unknown>)
    .map(([k, v]) => `${names.get(k) ?? k} → ${name(v)}`).join('; ') : '');
  const text = raw.selectedOptionId !== undefined ? `picked "${name(raw.selectedOptionId)}"`
    : raw.selectedAnswer !== undefined && raw.selectedAnswer !== null ? `picked "${String(raw.selectedAnswer)}"`
    : Array.isArray(raw.orderedItems) ? `put them in this order: ${raw.orderedItems.map(String).join(', then ')}`
    : typeof raw.answer === 'string' ? `wrote "${raw.answer}"`
    : raw.itemCategories ? `sorted: ${pairs(raw.itemCategories)}`
    : raw.selectedWords ? `filled the blanks: ${pairs(raw.selectedWords)}`
    : raw.matches ? `matched: ${pairs(raw.matches)}`
    : '';
  return text.slice(0, 500);
}
