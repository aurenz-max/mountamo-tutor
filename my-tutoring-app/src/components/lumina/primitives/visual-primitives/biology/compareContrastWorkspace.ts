/**
 * Compare and contrast on the live tutor's runtime (bio-compare-contrast): one item per characteristic, and the child
 * says or taps whom it belongs to: the first thing, the second, or both. Judged in code from the answer key below. Pure.
 */
import type { WorkspaceScene } from '../../../components/live-activity/runtime/useTeachingWorkspace';
import type { KnownMiss } from '../../../components/live-activity/runtime/spokenMissContract';
import { sayableChoice } from '../../../components/live-activity/choiceKey';
import type { SpokenKey } from '../../../components/live-activity/spokenKey';
import type { CompareContrastData } from './CompareContrast';

export type ComparisonRegion = 'A-only' | 'shared' | 'B-only';

export interface ComparisonItem {
  key: string;
  category: string;
  value: string;
  correctRegion: ComparisonRegion;
}

const itemKey = (category: string, value: string) => `${category}: ${value}`;

/**
 * The answer key: every characteristic once, filed as A only, B only or both.
 *
 * Identical text cannot carry two answers: an attribute is 'shared' when its (category, value) matches a shared
 * attribute or both things state it the same way. Entity B keeps an attribute that reuses one of A's categories with a
 * different value ("bigger" against "smaller"): that is the contrast itself. `isShared` alone is not trusted, since
 * its value is often one thing's own prose.
 */
export const buildComparisonItems = (data: Pick<CompareContrastData, 'entityA' | 'entityB' | 'sharedAttributes'>): ComparisonItem[] => {
  const { entityA, entityB } = data;
  const sharedAttributes = data.sharedAttributes ?? [];
  const sharedKeys = new Set(sharedAttributes.map(s => itemKey(s.category, s.value)));
  const bByKey = new Set(entityB.attributes.map(b => itemKey(b.category, b.value)));
  const aByKey = new Set(entityA.attributes.map(a => itemKey(a.category, a.value)));
  const items: ComparisonItem[] = [];
  const seen = new Set<string>();
  const push = (category: string, value: string, correctRegion: ComparisonRegion) => {
    const key = itemKey(category, value);
    if (seen.has(key)) return;
    seen.add(key);
    items.push({ key, category, value, correctRegion });
  };
  sharedAttributes.forEach(s => push(s.category, s.value, 'shared'));
  entityA.attributes.forEach(a => push(a.category, a.value, sharedKeys.has(itemKey(a.category, a.value)) || bByKey.has(itemKey(a.category, a.value)) ? 'shared' : 'A-only'));
  entityB.attributes.forEach(b => push(b.category, b.value, sharedKeys.has(itemKey(b.category, b.value)) || aByKey.has(itemKey(b.category, b.value)) ? 'shared' : 'B-only'));
  return items;
};

/** One characteristic to place, with the two names the question needs. */
export interface CompareTrait extends ComparisonItem { id: string; names: [string, string] }

export const compareTraits = (data: Pick<CompareContrastData, 'entityA' | 'entityB' | 'sharedAttributes'>): CompareTrait[] =>
  buildComparisonItems(data).map((item, i) => ({ ...item, id: `trait-${i + 1}`, names: [data.entityA.name.trim(), data.entityB.name.trim()] }));

export type CompareMiss = 'other_one' | 'only_one' | 'said_both';
export const COMPARE_MISSES: readonly CompareMiss[] = ['other_one', 'only_one', 'said_both'];

/** The miss a pick shows: the other thing alone, one thing when both have it, or both when only one has it. */
export function compareMiss(item: CompareTrait, chosen: ComparisonRegion): CompareMiss | undefined {
  if (chosen === item.correctRegion) return undefined;
  if (item.correctRegion === 'shared') return 'only_one';
  return chosen === 'shared' ? 'said_both' : 'other_one';
}

/** The tap target of each answer (`data-pip-object`). */
export const REGION_TARGET: Record<ComparisonRegion, string> = { 'A-only': 'pick-a', shared: 'pick-both', 'B-only': 'pick-b' };

/** What each answer is called aloud and on its button. */
export const regionWord = (item: Pick<CompareTrait, 'names'>, region: ComparisonRegion) =>
  region === 'A-only' ? item.names[0] : region === 'B-only' ? item.names[1] : 'Both';

export const compareAsk = (item: CompareTrait) =>
  `${item.category}: ${item.value}. Is that the ${item.names[0]}, the ${item.names[1]}, or both?`;

/** The learner's pick in words, never the key. */
export function describeComparePick(item: CompareTrait, chosen: ComparisonRegion | null): string {
  if (!chosen) return 'nothing chosen yet';
  return chosen === 'shared' ? `Picked both, for "${item.value}"` : `Picked the ${regionWord(item, chosen)} only, for "${item.value}"`;
}

export function compareHarnessTargets(item: CompareTrait): { correct: string; wrong: string } {
  const wrong = (['A-only', 'shared', 'B-only'] as const).find(r => r !== item.correctRegion)!;
  return { correct: REGION_TARGET[item.correctRegion], wrong: REGION_TARGET[wrong] };
}

/** The menu key, when both names can be said (a long name is answered only by a tap). */
export function compareKey(item: CompareTrait): SpokenKey | null {
  if (!item.names.every(sayableChoice) || item.names[0].toLowerCase() === item.names[1].toLowerCase()) return null;
  const answer = regionWord(item, item.correctRegion);
  return { answer, alsoAccept: item.correctRegion === 'shared' ? ['both of them', 'they both do'] : [`only the ${answer}`],
    menu: [item.names[0], item.names[1], 'both'],
    signatureError: 'Naming two choices, or hedging between them, is not an answer.' };
}

/** The known wrong answers of the spoken question, the same misses a tap names. */
export function compareSpokenMisses(item: CompareTrait): KnownMiss[] {
  if (!compareKey(item)) return [];
  const right = regionWord(item, item.correctRegion);
  if (item.correctRegion === 'shared')
    return [{ id: 'only_one', pattern: `The learner names only one of them; both have it.`, examples: [item.names[0], item.names[1]] }];
  const other = regionWord(item, item.correctRegion === 'A-only' ? 'B-only' : 'A-only');
  return [
    { id: 'said_both', pattern: `The learner says both have it; only the ${right} does.`, examples: ['both'] },
    { id: 'other_one', pattern: `The learner names the ${other}.`, examples: [other] },
  ];
}

/** What is drawn and asked: the two pictures and one characteristic. Nothing says whom it belongs to. */
export function compareScene(item: CompareTrait, chosen: ComparisonRegion | null, preReader: boolean): WorkspaceScene {
  return {
    objects: [],
    facts: {
      kind: 'alike or different',
      onScreen: `pictures of the ${item.names[0]} and the ${item.names[1]}, a picture of both together, and one characteristic: "${item.category}: ${item.value}"`,
      constraints: `answered by saying or tapping the ${item.names[0]}, the ${item.names[1]}, or Both`,
      learnerWork: describeComparePick(item, chosen),
      ...(preReader ? { reader: 'the learner may not read' } : {}),
    },
  };
}
