/**
 * The species profile's boss, on the tap preset (`components/live-activity/boss.ts`): one item, size it up, judged in
 * code. The card is `speciesProfile.card.ts`; the act is shared with machine-profile (`profile-acts/`).
 */
import type { SpeciesProfileData } from './SpeciesProfile';
import { hasText as text, tapBoss } from '../../components/live-activity/boss';
import { firstSize } from '../profile-acts/sizeItUpModel';
import { sizeAsk, sizeHarnessTargets, sizeItems, type SizeItem, type SizeMiss } from '../profile-acts/sizeItUpWorkspace';
import { speciesProfileCard } from './speciesProfile.card';

/** The profile's own height or length, as code reads it. */
export const speciesSize = (d: SpeciesProfileData) =>
  firstSize([[d.physicalStats?.height, 'height'], [d.physicalStats?.length, 'length'], [d.physicalStats?.heightComparison, 'height']]);

/** Reject a profile with no size code can read: it has no act to teach. */
export function validateSpeciesProfileData(value: unknown): SpeciesProfileData & { title: string } {
  const d = value as SpeciesProfileData;
  if (!d || !text(d.commonName)) throw new Error('Generated species profile has invalid lesson content.');
  if (!speciesSize(d)) throw new Error('A species profile needs a height or length to size up.');
  return { ...d, title: d.commonName };
}

export const speciesProfileBoss = tapBoss<SpeciesProfileData & { title: string }, SizeItem, SizeMiss>({
  card: speciesProfileCard,
  validate: validateSpeciesProfileData,
  items: d => sizeItems(d.commonName, speciesSize(d)),
  choice: { ask: sizeAsk, targets: sizeHarnessTargets },
  drive: {
    component: 'primitives/biology-primitives/SpeciesProfile.tsx',
    instanceId: 'species-profile',
    defaults: { grade: 'Kindergarten', mode: 'size_it_up', topic: 'Giraffes' },
    mounted: '[data-testid="size-track"]',
    leakTokens: ['SIZE_ASK', 'SIZE_REVEAL', 'SPECIES_READ_ALOUD', 'SPECIES_ORIENT'],
  },
});
