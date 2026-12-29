/**
 * The scale spectrum's boss, on the tap preset (`components/live-activity/boss.ts`): the card is
 * `scaleSpectrum.card.ts`; this file is what the preset cannot know: the content check, the items, the ask and the
 * harness's taps on the bar.
 */
import type { ScaleSpectrumData, SpectrumItem } from '../types';
import { hasText as text, tapBoss } from '../components/live-activity/boss';
import { scaleSpectrumCard } from './scaleSpectrum.card';
import { spectrumAsk, spectrumHarnessTargets, trayOrder, type SpectrumMiss } from './scaleSpectrumScoring';

/** Reject a spectrum that cannot be placed on: two named ends and 2+ named items with a position 0-100. */
export function validateScaleSpectrumData(value: unknown): ScaleSpectrumData {
  const d = value as ScaleSpectrumData;
  if (!d || !text(d.title) || !text(d.spectrum?.leftLabel) || !text(d.spectrum?.rightLabel) || !Array.isArray(d.items) || d.items.length < 2
      || d.items.some(i => !text(i?.title) || typeof i.correctPosition !== 'number' || i.correctPosition < 0 || i.correctPosition > 100))
    throw new Error('Generated scale spectrum has invalid lesson content.');
  return d;
}

/** One item is one placement; the ask names the two ends, so items carry them. */
export interface SpectrumBossItem { id: string; item: SpectrumItem; ends: { leftLabel: string; rightLabel: string } }
export const spectrumItems = (data: ScaleSpectrumData): SpectrumBossItem[] =>
  trayOrder(data.items ?? []).map(item => ({ id: `item-${item.id}`, item, ends: { leftLabel: data.spectrum.leftLabel, rightLabel: data.spectrum.rightLabel } }));

export const scaleSpectrumBoss = tapBoss<ScaleSpectrumData, SpectrumBossItem, SpectrumMiss>({
  card: scaleSpectrumCard,
  validate: validateScaleSpectrumData,
  items: spectrumItems,
  choice: { ask: b => spectrumAsk(b.item, b.ends), targets: b => spectrumHarnessTargets(b.item) },
  drive: {
    component: 'primitives/ScaleSpectrum.tsx',
    instanceId: 'scale-spectrum',
    defaults: { grade: 'Grade 6', mode: 'place', topic: 'How risky is it?' },
    mounted: '[data-spectrum-surface]',
  },
});
