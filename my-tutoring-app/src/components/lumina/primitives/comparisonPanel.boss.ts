/**
 * The comparison panel's boss, on the tap preset (`components/live-activity/boss.ts`): the card is
 * `comparisonPanel.card.ts`; this file is what the preset cannot know: the content check, the items, the ask and the
 * harness's taps.
 */
import type { ComparisonData } from '../types';
import { hasText as text, tapBoss } from '../components/live-activity/boss';
import { comparisonPanelCard } from './comparisonPanel.card';
import { withoutChecks, compareAsk, compareHarnessTargets, compareItems, type CompareItem, type CompareMiss } from './comparisonPanelWorkspace';

/** Reject a comparison the board cannot show or the tap check cannot judge. */
export function validateComparisonPanelData(value: unknown): ComparisonData {
  const d = value as ComparisonData;
  if (!d || !text(d.title) || !text(d.item1?.name) || !text(d.item2?.name) || d.item1.name.trim() === d.item2.name.trim())
    throw new Error('Generated comparison has invalid lesson content.');
  if (!compareItems(d).length) throw new Error('A comparison needs a feature only one thing has, or a true/false sentence.');
  return d;
}

/** The ask carries the names; a boss item needs the data, so items carry it. */
export type CompareBossItem = CompareItem & { names: [string, string] };
export const compareBossItems = (data: ComparisonData): CompareBossItem[] =>
  compareItems(data).map(item => ({ ...item, names: [data.item1.name, data.item2.name] }));
const namesData = (item: CompareBossItem) => ({ item1: { name: item.names[0] }, item2: { name: item.names[1] } }) as Pick<ComparisonData, 'item1' | 'item2'>;

export const comparisonPanelBoss = tapBoss<ComparisonData, CompareBossItem, CompareMiss>({
  card: comparisonPanelCard,
  validate: validateComparisonPanelData,
  items: compareBossItems,
  without: withoutChecks,
  choice: { ask: item => compareAsk(item, namesData(item)), targets: item => compareHarnessTargets(item) },
  drive: {
    component: 'primitives/ComparisonPanel.tsx',
    instanceId: 'comparison-panel',
    defaults: { grade: 'Kindergarten', mode: 'compare', topic: 'Excavators and backhoes' },
    mounted: '[data-pip-object="item-1"]',
  },
});
