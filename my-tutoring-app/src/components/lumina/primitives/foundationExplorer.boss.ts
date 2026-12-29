/**
 * foundation-explorer's boss, on the spoken preset (`components/live-activity/boss.ts`): each concept's self-check
 * is one item, SAY_OR_SHOW. A check whose choices can all be said has a key; one that cannot is only tapped. The
 * concept's teaching section comes before its check and is the runtime's to say and move on (`teachLine`).
 */
import type { FoundationExplorerData } from '../types';
import { hasText as text, spokenBoss } from '../components/live-activity/boss';
import type { JourneyContext } from '../components/live-activity/liveJourneySpec';
import { foundationExplorerCard } from './foundationExplorer.card';
import {
  foundationAsk, foundationHarnessTargets, foundationItems, foundationKey, foundationSpokenMisses, type FoundationItem, type FoundationMiss,
} from './foundationExplorerWorkspace';

/** Reject an explorer the board cannot show or the check cannot judge. */
export function validateFoundationExplorerData(value: unknown): FoundationExplorerData & { title: string } {
  const d = value as FoundationExplorerData & { title?: string };
  if (!d || !Array.isArray(d.concepts) || d.concepts.length < 1 || !d.concepts.every(c => text(c?.name)))
    throw new Error('Generated foundation explorer has invalid lesson content.');
  if (foundationItems(d).length !== d.concepts.length) throw new Error('Every foundation-explorer concept needs a question with a right choice.');
  return { ...d, title: d.title ?? d.objectiveText ?? 'Foundation explorer' };
}

/** The taught sections still standing before the open check: the learner's Next through each. */
const throughSections = (ctx: JourneyContext) => (ctx.demand?.stage && String(ctx.demand.stage).startsWith('teaching')
  ? [{ type: 'choose' as const, label: 'Next' }] : []);

export const foundationExplorerBoss = spokenBoss<FoundationExplorerData & { title: string }, FoundationItem, FoundationMiss>({
  card: foundationExplorerCard,
  validate: validateFoundationExplorerData,
  items: foundationItems,
  speech: {
    ask: foundationAsk,
    key: foundationKey,
    misses: foundationSpokenMisses,
    say: item => {
      const { options, correctIndex } = item.concept.selfCheck;
      return { correct: options[correctIndex].trim(), plainWrong: options.find((_, i) => i !== correctIndex)!.trim() };
    },
    before: (_item, ctx) => throughSections(ctx),
    show: (right, item, ctx) => {
      const { correct, wrong } = foundationHarnessTargets(item);
      const target = right ? correct : wrong;
      if (!target) throw new Error('foundation-explorer: no wrong choice to tap');
      return [...throughSections(ctx), { type: 'touch', target }];
    },
  },
  drive: {
    component: 'primitives/FoundationExplorer.tsx',
    instanceId: 'foundation-explorer',
    defaults: { grade: 'Kindergarten', mode: 'self_check', topic: 'Letters G, O and B' },
    warmup: throughSections,
    mounted: '[data-foundation-surface]',
    leakTokens: ['CONCEPT_SELECTED', 'CONCEPT_COMPLETED', 'ALL_COMPLETE', 'HINT_REQUESTED', 'SELFCHECK_READ_ALOUD', 'SELFCHECK_RETRY', 'CONCEPT_READ_ALOUD'],
  },
});
