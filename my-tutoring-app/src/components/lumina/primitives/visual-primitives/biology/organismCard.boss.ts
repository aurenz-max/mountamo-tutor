/**
 * The organism card's boss, on the tap preset (`components/live-activity/boss.ts`): put it home, then feed it, each
 * judged in code from the card's own habitat and diet. The card is `organismCard.card.ts`; the act is
 * `profile-acts/PutItHome.tsx`.
 */
import type { OrganismCardData } from './OrganismCard';
import { hasText as text, tapBoss } from '../../../components/live-activity/boss';
import { homeQuestions } from '../../profile-acts/putItHomeModel';
import { homeAsk, homeHarnessTargets, homeItems, type HomeItem, type HomeMiss } from '../../profile-acts/putItHomeWorkspace';
import { organismCardCard } from './organismCard.card';

const shows = (d: OrganismCardData, field: string) => (d.visibleFields ?? []).includes(field);

/** The card's questions, as code keys them from the habitat and diet it shows. */
export const organismItems = (d: OrganismCardData): HomeItem[] => homeItems(homeQuestions({
  habitat: shows(d, 'habitat') ? d.attributes?.habitat : undefined,
  diet: shows(d, 'diet') ? d.attributes?.diet : undefined,
}, d.organism.commonName), d.organism.commonName);

/** Reject a card with no home or food code can key: it has no act to teach. */
export function validateOrganismCardData(value: unknown): OrganismCardData & { title: string } {
  const d = value as OrganismCardData;
  if (!d || !d.organism || !text(d.organism.commonName) || !d.attributes) throw new Error('Generated organism card has invalid lesson content.');
  if (!organismItems(d).length) throw new Error('An organism card needs a home or a food a child can picture.');
  return { ...d, title: d.organism.commonName };
}

export const organismCardBoss = tapBoss<OrganismCardData & { title: string }, HomeItem, HomeMiss>({
  card: organismCardCard,
  validate: validateOrganismCardData,
  items: organismItems,
  choice: { ask: homeAsk, targets: homeHarnessTargets },
  drive: {
    component: 'primitives/visual-primitives/biology/OrganismCard.tsx',
    instanceId: 'organism-card',
    defaults: { grade: 'Kindergarten', mode: 'put_it_home', topic: 'Frogs' },
    mounted: '[data-testid="put-it-home"]',
    leakTokens: ['HOME_ASK', 'FOOD_ASK', 'HOME_REVEAL', 'FOOD_REVEAL', 'ORGANISM_ORIENT', 'ORGANISM_READ_ALOUD', 'ORGANISM_FACT_OPENED'],
  },
});
