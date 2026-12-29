/**
 * The machine profile's boss, on the tap preset (`components/live-activity/boss.ts`): one item, size it up, judged in
 * code. The card is `machineProfile.card.ts`; the act is shared with species-profile (`profile-acts/`).
 */
import type { MachineProfileData } from './MachineProfile';
import { hasText as text, tapBoss } from '../../../components/live-activity/boss';
import { firstSize } from '../../profile-acts/sizeItUpModel';
import { sizeAsk, sizeHarnessTargets, sizeItems, type SizeItem, type SizeMiss } from '../../profile-acts/sizeItUpWorkspace';
import { machineProfileCard } from './machineProfile.card';

const sizeOf = (d: MachineProfileData) => firstSize([[d.quickStats?.size, 'length'], [d.quickStats?.sizeComparison, 'length']]);

/** Reject a profile with no size code can read: it has no act to teach. */
export function validateMachineProfileData(value: unknown): MachineProfileData & { title: string } {
  const d = value as MachineProfileData;
  if (!d || !text(d.machineName)) throw new Error('Generated machine profile has invalid lesson content.');
  if (!sizeOf(d)) throw new Error('A machine profile needs a size to size up.');
  return { ...d, title: d.machineName };
}

export const machineProfileBoss = tapBoss<MachineProfileData & { title: string }, SizeItem, SizeMiss>({
  card: machineProfileCard,
  validate: validateMachineProfileData,
  items: d => sizeItems(d.machineName, sizeOf(d)),
  choice: { ask: sizeAsk, targets: sizeHarnessTargets },
  drive: {
    component: 'primitives/visual-primitives/engineering/MachineProfile.tsx',
    instanceId: 'machine-profile',
    defaults: { grade: 'Kindergarten', mode: 'size_it_up', topic: 'Excavators' },
    mounted: '[data-testid="size-track"]',
    leakTokens: ['SIZE_ASK', 'SIZE_REVEAL'],
  },
});
