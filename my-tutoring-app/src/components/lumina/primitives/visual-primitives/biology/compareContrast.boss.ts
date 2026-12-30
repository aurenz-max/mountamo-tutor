/**
 * Compare and contrast's boss, on the spoken preset (say it or tap it) (`components/live-activity/boss.ts`): each
 * characteristic is one item, judged in code from the comparison's own answer key. The card is
 * `compareContrast.card.ts`.
 */
import type { CompareContrastData } from './CompareContrast';
import { hasText as text, spokenBoss } from '../../../components/live-activity/boss';
import { compareContrastCard } from './compareContrast.card';
import {
  compareAsk, compareHarnessTargets, compareKey, compareSpokenMisses, compareTraits, regionWord, type CompareMiss, type CompareTrait,
} from './compareContrastWorkspace';

/** Reject a comparison with no two things to tell apart, or no characteristic to place. */
export function validateCompareContrastData(value: unknown): CompareContrastData {
  const d = value as CompareContrastData;
  if (!d || !text(d.title) || !text(d.entityA?.name) || !text(d.entityB?.name) || !Array.isArray(d.entityA.attributes) || !Array.isArray(d.entityB.attributes)
    || d.entityA.name.trim().toLowerCase() === d.entityB.name.trim().toLowerCase())
    throw new Error('Generated comparison has invalid lesson content.');
  if (compareTraits(d).length < 2) throw new Error('A comparison needs at least two characteristics to place.');
  return d;
}

export const compareContrastBoss = spokenBoss<CompareContrastData, CompareTrait, CompareMiss>({
  card: compareContrastCard,
  validate: validateCompareContrastData,
  items: compareTraits,
  speech: {
    ask: compareAsk,
    key: compareKey,
    misses: compareSpokenMisses,
    say: item => ({
      correct: regionWord(item, item.correctRegion),
      plainWrong: regionWord(item, item.correctRegion === 'shared' ? 'A-only' : 'shared'),
    }),
    show: (right, item) => [{ type: 'touch', target: right ? compareHarnessTargets(item).correct : compareHarnessTargets(item).wrong }],
  },
  drive: {
    component: 'primitives/visual-primitives/biology/CompareContrast.tsx',
    instanceId: 'bio-compare-contrast',
    defaults: { grade: 'Kindergarten', mode: 'alike_or_different', topic: 'Dogs and cats' },
    mounted: '[data-compare-surface]',
    leakTokens: ['COMPARE_ORIENT', 'COMPARE_ATTRIBUTE_SHOWN', 'COMPARE_ANSWERED', 'COMPARE_FINISHED', 'COMPARE_READ_ALOUD'],
  },
});
