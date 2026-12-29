/**
 * The comparison panel on the shared tutor/JEV teaching workspace (DESIGN_PRINCIPLES.md: the tutor runs the session,
 * the app does the wiring). One mode, `compare`: both things are on the board, and each item is one check the child
 * answers by tapping: "which one is that?" (a feature only one of them has, tap its picture), then the generator's
 * true/false statements (thumbs up or down). How it is wired to the tutor is its boss (`comparisonPanel.boss.ts`).
 *
 * Pure: the component, the boss and the tests read the same items, assignment, scene, check and miss. The answer is
 * checked by code and never reaches the tutor.
 */
import type { WorkspaceScene } from '../components/live-activity/runtime/useTeachingWorkspace';
import type { ComparisonData } from '../types';

/** The content words of a phrase, for telling whether two phrases are about the same thing. */
const contentWords = (text: string) =>
  new Set((text.toLowerCase().match(/[a-z]{3,}/g) ?? []).filter(w => !STOP.has(w)).map(w => w.replace(/(es|s)$/, '')));
const STOP = new Set(['the', 'and', 'its', 'has', 'have', 'with', 'for', 'one', 'can', 'are', 'was', 'that', 'this', 'from', 'into', 'out', 'very']);

/** A "which one?" check for a comparison: a feature of one item that the other item's features do not share. */
interface WhichOne { ask: string; feature: string; answer: 1 | 2 }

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

export type CompareItem =
  /** `ask`: the generator's own question (`ComparisonData.checks`); without it the feature is the clue. */
  | { id: string; kind: 'which'; feature: string; answer: 1 | 2; ask?: string }
  | { id: string; kind: 'statement'; statement: string; answer: boolean };
export type CompareChoice = 1 | 2 | boolean;

const sameName = (a?: string, b?: string) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * The generator's own questions (`checks`), kept when code can hold them to one right picture: the answer is one of the
 * two names, and the ask does not say that name (the screen and Pip add both names after it). At most three.
 */
export function writtenChecks(data: Pick<ComparisonData, 'item1' | 'item2' | 'checks'>): { ask: string; answer: 1 | 2 }[] {
  const n1 = data.item1?.name, n2 = data.item2?.name;
  return (data.checks ?? []).flatMap(c => {
    const ask = c?.ask?.replace(/["“”]/g, '').trim();
    const answer: 1 | 2 | null = sameName(c?.answer, n1) ? 1 : sameName(c?.answer, n2) ? 2 : null;
    if (!ask || !answer || ask.split(/\s+/).length > 16) return [];
    const said = answer === 1 ? n1! : n2!;
    if (ask.toLowerCase().includes(said.trim().toLowerCase())) return [];
    return [{ ask, answer }];
  }).slice(0, 3);
}

/**
 * Every check: the "which one?" checks first, then the statements. The generator's own questions when it wrote any
 * that hold; otherwise built from the points (older content).
 */
export function compareItems(data: Pick<ComparisonData, 'item1' | 'item2' | 'gates' | 'checks'>): CompareItem[] {
  const written = writtenChecks(data);
  const which = written.length
    ? written.map((c, i): CompareItem => ({ id: `which-${i + 1}`, kind: 'which', feature: c.ask, answer: c.answer, ask: c.ask }))
    : whichOneChecks(data.item1 ?? {}, data.item2 ?? {})
      .map((c, i): CompareItem => ({ id: `which-${i + 1}`, kind: 'which', feature: c.feature, answer: c.answer }));
  const statements = (data.gates ?? []).filter(g => g?.question?.trim() && typeof g.correctAnswer === 'boolean')
    .map((g, i): CompareItem => ({ id: `statement-${i + 1}`, kind: 'statement', statement: g.question.trim(), answer: g.correctAnswer }));
  return [...which, ...statements];
}

/** The panel without these checks. A dropped "which one?" takes every point nobody is asked about with it, so none becomes a new check. */
export function withoutChecks(data: ComparisonData, ids: readonly string[]): ComparisonData {
  const items = compareItems(data), left = items.filter(i => !ids.includes(i.id));
  const gone = items.filter(i => ids.includes(i.id));
  const asked = new Set(left.flatMap(i => (i.kind === 'which' ? [i.feature] : [])));
  const droppedAsks = new Set(gone.flatMap(i => (i.kind === 'which' && i.ask ? [i.ask] : [])));
  if (droppedAsks.size || writtenChecks(data).length) {
    // The generator's own questions: drop the gone ones; the points are not asked, so they stay.
    const statements = new Set(gone.flatMap(i => (i.kind === 'statement' ? [i.statement] : [])));
    return { ...data, checks: (data.checks ?? []).filter(c => !droppedAsks.has(c?.ask?.replace(/["“”]/g, '').trim())),
      ...(data.gates ? { gates: data.gates.filter(g => !statements.has(g?.question?.trim())) } : {}) };
  }
  const points = (thing: ComparisonData['item1']) => (gone.some(i => i.kind === 'which')
    ? { ...thing, points: (thing.points ?? []).filter(p => asked.has(p.trim().replace(/[.!?]+$/, ''))) } : thing);
  const statements = new Set(gone.flatMap(i => (i.kind === 'statement' ? [i.statement] : [])));
  return { ...data, item1: points(data.item1), item2: points(data.item2),
    ...(data.gates ? { gates: data.gates.filter(g => !statements.has(g?.question?.trim())) } : {}) };
}

const nameOf = (data: Pick<ComparisonData, 'item1' | 'item2'>, n: 1 | 2) => (n === 1 ? data.item1 : data.item2).name;

/** The ask. A "which" names the feature, never the thing that has it; a statement is said as it is written. */
export function compareAsk(item: CompareItem, data: Pick<ComparisonData, 'item1' | 'item2'>): string {
  // "Which one is this: Wide tracks." left a grown-up asking which one to tap (Chris's 12-28 run): the clue comes first, then the question.
  // No quote marks: Pip reads them aloud (Chris's 12-28 run).
  if (item.kind === 'which' && item.ask) return `${sentence(item.ask)} The ${nameOf(data, 1)} or the ${nameOf(data, 2)}? Tap its picture.`;
  return item.kind === 'which'
    ? `Listen: ${sentence(item.feature)} Is that the ${nameOf(data, 1)} or the ${nameOf(data, 2)}? Tap its picture.`
    : `Is this right? ${statementText(item.statement)} Tap thumbs up for yes, or thumbs down for no.`;
}

/** The ask as printed above the pictures (readers only). */
export const compareShown = (item: CompareItem, data: Pick<ComparisonData, 'item1' | 'item2'>) => item.kind === 'which'
  ? item.ask ? `${sentence(item.ask)} ${nameOf(data, 1)} or ${nameOf(data, 2)}?` : `${item.feature.replace(/["“”]/g, '').replace(/[.!?\s]+$/, '')}: ${nameOf(data, 1)} or ${nameOf(data, 2)}?`
  : `Is this right? ${statementText(item.statement)}`;

/** A line as one plain sentence: no quote marks, ending in a stop. */
const sentence = (text: string) => {
  const plain = text.replace(/["“”]/g, '').trim();
  return /[.!?]$/.test(plain) ? plain : `${plain}.`;
};

/** The statement as said and shown: the generator often ends it with its own "True or false?", which the ask already is. */
export const statementText = (statement: string) => sentence(statement.replace(/["“”]/g, '').replace(/\s*(true or false|is (this|that) (true|right))\??\s*$/i, ''));

/** The activity's own check. */
export const compareMatches = (item: CompareItem, choice: CompareChoice) => choice === item.answer;

/** The learner's work in words, never the key. */
export function describeCompare(item: CompareItem, data: Pick<ComparisonData, 'item1' | 'item2'>, choice: CompareChoice | null): string {
  if (choice === null) return 'Nothing tapped yet';
  return typeof choice === 'boolean' ? `Tapped thumbs ${choice ? 'up' : 'down'}` : `Tapped the ${nameOf(data, choice)}`;
}

/**
 * What a wrong tap shows (`TeachingAttempt.miss`):
 * - `other_thing`: the other picture of a "which one?" check;
 * - `said_true`: thumbs up on a statement that is not right;
 * - `said_false`: thumbs down on a statement that is right.
 */
export type CompareMiss = 'other_thing' | 'said_true' | 'said_false';

export function compareMiss(item: CompareItem, choice: CompareChoice): CompareMiss | undefined {
  if (compareMatches(item, choice)) return undefined;
  if (item.kind === 'which') return 'other_thing';
  return choice === true ? 'said_true' : 'said_false';
}

/** The tap targets on screen (`data-pip-object`). */
export const choiceTarget = (choice: CompareChoice) => (typeof choice === 'boolean' ? (choice ? 'yes' : 'no') : `item-${choice}`);

/** The harness's taps: the right target and a wrong one. */
export function compareHarnessTargets(item: CompareItem): { correct: string; wrong: string } {
  return item.kind === 'which'
    ? { correct: choiceTarget(item.answer), wrong: choiceTarget(item.answer === 1 ? 2 : 1) }
    : { correct: choiceTarget(item.answer), wrong: choiceTarget(!item.answer) };
}

/** What is drawn and asked: both things with what each card says, and how this item is answered. No item's answer. */
export function workspaceScene(data: Pick<ComparisonData, 'item1' | 'item2' | 'gradeLevel'>, item: CompareItem,
  choice: CompareChoice | null, preReader: boolean): WorkspaceScene {
  const about = (n: 1 | 2) => {
    const it = n === 1 ? data.item1 : data.item2;
    return [it.description, ...(it.points ?? [])].filter(Boolean).join('; ');
  };
  return {
    objects: [],
    facts: {
      kind: item.kind === 'which' ? 'which one' : 'true or false',
      ...(item.kind === 'which' && item.ask ? { question: item.ask } : {}),
      onScreen: `a picture of the ${nameOf(data, 1)} and a picture of the ${nameOf(data, 2)}, side by side`
        + (item.kind === 'statement' ? ', with a thumbs up and a thumbs down' : ''),
      [nameOf(data, 1)]: about(1),
      [nameOf(data, 2)]: about(2),
      constraints: item.kind === 'which' ? 'answered by tapping one of the two pictures' : 'answered by tapping thumbs up or thumbs down',
      learnerWork: describeCompare(item, data, choice),
      ...(preReader ? { reader: 'the learner may not read' } : {}),
    },
  };
}
